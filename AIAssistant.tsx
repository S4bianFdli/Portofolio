import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp, X } from 'lucide-react';
import { usePortfolio } from './PortfolioContext';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

export const AIAssistant: React.FC = () => {
  const { data } = usePortfolio();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const ownerName = data.profile.name || data.about.personalDetails.name || 'pemilik portofolio';
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'ai',
      text: `Halo! Ada yang bisa saya bantu terkait portofolio, proyek, atau keahlian${data.profile.name ? ` ${data.profile.name}` : ''}?`,
      time: '13:41'
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const formatCurrentTime = () => {
    const d = new Date();
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || isTyping) return;

    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      sender: 'user',
      text: textToSend,
      time: formatCurrentTime()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const portfolioContext = `
Nama: ${data.about.personalDetails.name || data.profile.name || 'Belum diisi'}
Role / Keahlian: ${data.profile.titles.join(', ') || 'Belum diisi'}
Bio: ${data.profile.bio || 'Belum diisi'}
Who Am I: ${data.about.whoAmI || 'Belum diisi'}
My Approach: ${data.about.myApproach || 'Belum diisi'}
Pendidikan: ${data.about.personalDetails.education || 'Belum diisi'} (GPA: ${data.about.personalDetails.gpa || '—'})
Lokasi: ${data.about.personalDetails.placeOfBirth || 'Belum diisi'}
Kontak: Email ${data.about.personalDetails.email || '—'}, Telp/WA ${data.about.personalDetails.phone || '—'}
Pengalaman:
${data.experiences.length > 0 ? data.experiences.map((e) => `- ${e.year}: ${e.role} di ${e.company}. ${e.description} (Skills: ${e.skills.join(', ')})`).join('\n') : 'Belum ada data pengalaman'}
Tech Stack:
${data.techStack.length > 0 ? data.techStack.map((c) => `- ${c.category}: ${c.items.map((i) => i.name).join(', ')}`).join('\n') : 'Belum ada data tech stack'}
Projects:
${data.projects.length > 0 ? data.projects.map((p) => `- ${p.title} (${p.category}): ${p.shortDescription} [Tags: ${p.tags.join(', ')}]`).join('\n') : 'Belum ada proyek'}
      `.trim();

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          portfolioContext,
          history: messages.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            text: m.text
          }))
        })
      });

      if (res.ok) {
        const json = await res.json();
        const reply = json.reply || json.fallback;
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: 'ai-' + Date.now(),
              sender: 'ai',
              text: reply,
              time: formatCurrentTime()
            }
          ]);
          setIsTyping(false);
        }, 500);
      } else {
        throw new Error('Server returned error');
      }
    } catch {
      setTimeout(() => {
        let fallbackText = '';
        const q = textToSend.toLowerCase();
        const projectTitles = data.projects.map((p) => p.title).filter(Boolean);
        const techNames = data.techStack.flatMap((c) => c.items.map((i) => i.name)).filter(Boolean);

        if (q.includes('kamu siapa') || q.includes('siapa kamu') || q.includes('siapa')) {
          fallbackText = data.profile.name || data.about.personalDetails.name
            ? `Saya asisten virtual untuk portofolio ${ownerName}. Saya siap membantu menjelaskan proyek, pengalaman, dan kontak yang tersedia di website ini.`
            : 'Saat ini profil portofolio masih kosong di Firestore. Silakan isi data profil melalui Admin Dashboard.';
        } else if (q.includes('project') || q.includes('proyek') || q.includes('karya')) {
          fallbackText = projectTitles.length > 0
            ? `Proyek yang saat ini terdaftar: ${projectTitles.join(', ')}. Klik kartu proyek di bagian Selected Works untuk melihat detail dan dokumen PDF.`
            : 'Belum ada proyek yang diunggah ke database Firestore.';
        } else if (q.includes('tech') || q.includes('stack') || q.includes('skill')) {
          fallbackText = techNames.length > 0
            ? `Teknologi yang terdaftar di portofolio ini antara lain: ${techNames.join(', ')}.`
            : 'Belum ada data tech stack yang ditambahkan di database Firestore.';
        } else if (q.includes('kontak') || q.includes('hubungi') || q.includes('email') || q.includes('wa')) {
          fallbackText = data.about.personalDetails.email || data.about.personalDetails.phone
            ? `Anda dapat menghubungi melalui email ${data.about.personalDetails.email || '—'} atau WhatsApp ${data.about.personalDetails.phone || '—'}, maupun formulir Contact Me.`
            : 'Informasi kontak langsung belum diisi. Anda tetap dapat mengirim pesan lewat formulir Contact Me di bawah.';
        } else {
          fallbackText = data.profile.bio
            ? `${ownerName}: ${data.profile.bio}`
            : 'Database portofolio masih kosong. Silakan login ke panel Admin untuk mulai mengisi konten.';
        }

        setMessages((prev) => [
          ...prev,
          {
            id: 'ai-' + Date.now(),
            sender: 'ai',
            text: fallbackText,
            time: formatCurrentTime()
          }
        ]);
        setIsTyping(false);
      }, 600);
    }
  };

  const promptSuggestions = [
    'siapa pemilik portofolio ini?',
    'project apa saja?',
    'apa tech stacknya?',
    'info kontak'
  ];

  return (
    <>
      {/* Floating Circular Liquid Glass Trigger Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle AI Assistant"
          className="relative w-14 h-14 rounded-full liquid-glass text-slate-900 dark:text-white flex items-center justify-center cursor-pointer"
        >
          {isOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <div className="relative flex items-center justify-center">
              <span className="font-extrabold text-xs tracking-wider text-sky-600 dark:text-sky-400">
                AI
              </span>
              <span className="absolute -top-1.5 -right-2 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-950" />
            </div>
          )}
        </motion.button>
      </div>

      {/* Liquid Glass Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="ai-assistant-modal"
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 15 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-24 right-4 sm:right-6 z-40 w-[92vw] sm:w-[380px] max-h-[560px] h-[520px] rounded-3xl liquid-glass flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/25 dark:border-white/10 flex items-center justify-between bg-white/30 dark:bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl liquid-glass-pill flex items-center justify-center font-bold text-xs text-sky-600 dark:text-sky-400">
                  AI
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {data.profile.name ? `${data.profile.name} Assistant` : 'Portfolio Assistant'}
                  </h4>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Online
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full liquid-glass-pill text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick suggestions pills */}
            <div className="px-4 py-2.5 border-b border-white/20 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {promptSuggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s)}
                  className="whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-semibold liquid-glass-pill text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {messages.map((msg) => {
                const isAi = msg.sender === 'ai';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[85%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        isAi
                          ? 'liquid-glass-card text-slate-800 dark:text-slate-100 rounded-tl-sm'
                          : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white font-medium rounded-tr-sm shadow-md shadow-sky-500/20'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                      {msg.time}
                    </span>
                  </motion.div>
                );
              })}

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-1.5 p-3 rounded-2xl liquid-glass-card w-fit"
                >
                  <span className="w-2 h-2 rounded-full bg-sky-500 animate-bounce" />
                  <span
                    className="w-2 h-2 rounded-full bg-sky-500 animate-bounce"
                    style={{ animationDelay: '0.2s' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-sky-500 animate-bounce"
                    style={{ animationDelay: '0.4s' }}
                  />
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 border-t border-white/25 dark:border-white/10 bg-white/30 dark:bg-white/[0.03]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-2xl liquid-input"
              >
                <input
                  type="text"
                  placeholder="Ask me anything..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1 bg-transparent py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="p-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
                  aria-label="Send message"
                >
                  <ArrowUp className="w-4 h-4" />
                </motion.button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
