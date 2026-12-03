import React from 'react';
import { motion } from 'motion/react';
import { usePortfolio } from './PortfolioContext';

export const AboutSection: React.FC = () => {
  const { data } = usePortfolio();
  const { about, profile } = data;

  return (
    <section id="about" className="py-20 sm:py-28 px-4 sm:px-6 relative overflow-hidden">
      <div className="max-w-6xl w-full mx-auto">
        {/* Centered Header */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-16"
        >
          <span className="text-xs font-bold tracking-[0.25em] text-sky-600 dark:text-sky-400 uppercase block mb-2">
            DISCOVER
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            About Me
          </h2>
        </motion.div>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left: Liquid Glass Portrait Card */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="w-full max-w-md h-[460px] rounded-3xl p-2 liquid-glass relative group">
              <div className="w-full h-full rounded-[20px] overflow-hidden bg-slate-950 relative">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={about.personalDetails.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover contrast-110 brightness-95 group-hover:scale-105 transition-transform duration-700"
                  />
                ) : null}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 p-4 rounded-2xl bg-white/15 dark:bg-slate-950/50 backdrop-blur-xl border border-white/25 text-white">
                  <span className="text-xs tracking-wider text-sky-200 uppercase block font-semibold mb-0.5">
                    {profile.titles[0] || 'Portfolio Profile'}
                  </span>
                  <span className="text-lg font-bold">
                    {about.personalDetails.name || profile.name || 'Belum Diisi'}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: Who Am I, My Approach & Personal Details */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 flex flex-col justify-between gap-6"
          >
            {/* Top Row: Who Am I & My Approach */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl liquid-glass-card flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                    Who Am I
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {about.whoAmI || 'Belum diisi. Tambahkan deskripsi Who Am I melalui Admin Dashboard.'}
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-3xl liquid-glass-card flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                    My Approach
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {about.myApproach || 'Belum diisi. Tambahkan pendekatan kerja melalui Admin Dashboard.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Personal Details Liquid Glass Card */}
            <div className="p-6 sm:p-8 rounded-3xl liquid-glass">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-6 tracking-wide border-b border-slate-200/70 dark:border-white/10 pb-3">
                Personal Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-400 uppercase block mb-1">
                    NAME
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {about.personalDetails.name || '—'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-400 uppercase block mb-1">
                    PLACE OF BIRTH
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {about.personalDetails.placeOfBirth || '—'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-400 uppercase block mb-1">
                    PHONE
                  </span>
                  {about.personalDetails.phone ? (
                    <a
                      href={`tel:${about.personalDetails.phone.replace(/[^0-9+]/g, '')}`}
                      className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 hover:underline tabular-nums"
                    >
                      {about.personalDetails.phone}
                    </a>
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">—</span>
                  )}
                </div>

                <div>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-400 uppercase block mb-1">
                    GPA
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                    {about.personalDetails.gpa || '—'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-400 uppercase block mb-1">
                    EMAIL
                  </span>
                  {about.personalDetails.email ? (
                    <a
                      href={`mailto:${about.personalDetails.email}`}
                      className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 hover:underline break-all"
                    >
                      {about.personalDetails.email}
                    </a>
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">—</span>
                  )}
                </div>

                <div>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-400 uppercase block mb-1">
                    EDUCATION
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {about.personalDetails.education || '—'}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
