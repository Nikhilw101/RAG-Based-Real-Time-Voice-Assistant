import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  GraduationCap,
  Headphones,
  Languages,
  Mic,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import ConversationContext from '../context/ConversationContext';
import { BrandLogo, BrandLockup, BrandMark } from '../components/Brand';

// ============================================================================
// LANDING PAGE
// ============================================================================

const FEATURES = [
  {
    icon: Mic,
    title: 'Speak naturally',
    body: 'Hold the mic and ask in your own words. Groq Whisper transcribes English, Hindi and Marathi.',
  },
  {
    icon: GraduationCap,
    title: 'Answers from VIT',
    body: 'Every reply is retrieved from the college knowledge base — departments, faculty, courses, hostels and notices.',
  },
  {
    icon: Headphones,
    title: 'Listen on the go',
    body: 'ElevenLabs speaks the answer back in a natural voice, so you can keep your eyes free.',
  },
];

const HIGHLIGHTS = [
  { value: '3', label: 'Languages' },
  { value: '6', label: 'Departments' },
  { value: '35+', label: 'Knowledge chunks' },
];

const SAMPLE_QUESTIONS = [
  'Hostel facilities?',
  'Placement stats',
  'Computer department',
];

export default function LandingPage() {
  const { setCurrentPage } = React.useContext(ConversationContext);

  return (
    <div
      className="relative min-h-dvh overflow-hidden bg-vit-950 text-white aurora"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="absolute inset-0 bg-grid-dark opacity-70" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/5 to-transparent" />
      <div className="pointer-events-none absolute -left-32 top-1/3 h-72 w-72 rounded-full bg-vit-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative z-10">
        {/* Landing header */}
        <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
          <button
            onClick={() => setCurrentPage('landing')}
            className="flex items-center"
            aria-label="VIT Pune Voice Assistant"
          >
            <span className="sm:hidden">
              <BrandLockup white compact />
            </span>
            <BrandLogo
              variant="white"
              className="hidden h-12 w-auto sm:block lg:h-14"
            />
          </button>

          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setCurrentPage('history')}
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-sky-100/80 transition-colors hover:bg-white/10 hover:text-white sm:block"
            >
              History
            </button>
            <button
              onClick={() => setCurrentPage('admin')}
              className="hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-sky-100/80 transition-colors hover:bg-white/10 hover:text-white sm:flex"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
            <button
              onClick={() => setCurrentPage('conversation')}
              className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-vit-900 shadow-lg shadow-black/20 transition-transform hover:scale-[1.03] active:scale-95"
            >
              <Mic className="h-4 w-4" />
              Open assistant
            </button>
          </nav>
        </header>

        {/* Hero */}
        <main className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/25 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              RAG-powered · English · हिंदी · मराठी
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Campus answers,
              <br />
              <span className="bg-gradient-to-r from-sky-300 via-vit-300 to-white bg-clip-text text-transparent">
                out loud.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-sky-100/75 sm:text-lg">
              Ask VIT Pune anything — admissions, departments, faculty, hostels,
              placements or the latest notices. Speak or type, and get a clear
              spoken answer in seconds.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                onClick={() => setCurrentPage('conversation')}
                className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-400 to-vit-500 px-6 py-4 text-base font-bold text-vit-950 shadow-glow transition-transform hover:scale-[1.02] active:scale-95"
              >
                <Mic className="h-5 w-5" />
                Start talking
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                onClick={() => setCurrentPage('conversation')}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-4 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/10"
              >
                <Play className="h-4 w-4" />
                Try a typed question
              </button>
            </div>

            <div className="mt-10 grid max-w-md grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur">
              {HIGHLIGHTS.map((item) => (
                <div key={item.label} className="px-4 py-3 text-center sm:py-4">
                  <p className="text-xl font-extrabold text-white">{item.value}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-200/60">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Product preview */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: 'easeOut' }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-sky-400/20 via-vit-500/10 to-transparent blur-2xl" />

            <div className="animate-float overflow-hidden rounded-[2rem] border border-white/15 bg-white/95 text-ink shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <BrandMark className="h-8 w-8" />
                  <div>
                    <p className="text-sm font-bold leading-tight">VIT Assistant</p>
                    <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Online now
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-vit-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-vit-700">
                  RAG
                </span>
              </div>

              <div className="space-y-3.5 bg-gradient-to-b from-slate-50 to-vit-50/60 px-5 py-5">
                <div className="flex justify-end">
                  <p className="max-w-[80%] rounded-2xl rounded-tr-md bg-gradient-to-br from-vit-600 to-vit-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm">
                    What are the hostel facilities?
                  </p>
                </div>

                <div className="flex items-start gap-2.5">
                  <BrandMark className="mt-1 h-7 w-7 shrink-0" />
                  <div className="rounded-2xl rounded-tl-md border border-slate-200/80 bg-white px-4 py-3 text-sm shadow-sm">
                    <p className="font-semibold text-vit-900">
                      Hostels at VIT Pune
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600">
                      <li className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vit-500" />
                        Separate boys and girls hostels on campus
                      </li>
                      <li className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vit-500" />
                        Wi-Fi, mess, gym, laundry and 24/7 security
                      </li>
                      <li className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vit-500" />
                        Walking distance from academic buildings
                      </li>
                    </ul>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-vit-50 px-2.5 py-1 text-[11px] font-semibold text-vit-700">
                        <Volume2 className="h-3 w-3" />
                        Playing answer
                      </span>
                      <span className="flex items-end gap-0.5" aria-hidden="true">
                        {[3, 6, 4, 8, 5, 7, 3].map((h, i) => (
                          <span
                            key={i}
                            className="w-0.5 animate-blink rounded-full bg-vit-400"
                            style={{ height: `${h * 2}px`, animationDelay: `${i * 90}ms` }}
                          />
                        ))}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {SAMPLE_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => setCurrentPage('conversation')}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-vit-300 hover:text-vit-700"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 border-t border-slate-200/80 bg-white px-4 py-3.5">
                <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-vit-500 to-vit-700 text-white shadow-lg shadow-vit-600/30">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-vit-400/60" />
                  <Mic className="h-5 w-5" />
                </span>
                <div className="flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-xs text-slate-400">
                  Hold to speak, or type…
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-vit-600 text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-2xl border border-white/15 bg-vit-900/90 px-3.5 py-2.5 text-xs font-semibold text-sky-100 shadow-xl backdrop-blur sm:flex">
              <Languages className="h-4 w-4 text-sky-300" />
              Answers in your language
            </div>
          </motion.div>
        </main>

        {/* Features */}
        <section className="border-t border-white/10 bg-white/[0.03] backdrop-blur-sm">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-14 sm:grid-cols-3 sm:px-8">
            {FEATURES.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + index * 0.08 }}
                className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 transition-colors hover:border-sky-300/30 hover:bg-white/[0.08]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-sm font-bold text-white">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-sky-100/60">
                  {feature.body}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-sky-200/50 sm:flex-row sm:px-8">
          <p className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5" />
            Vishwakarma Institute of Technology, Pune
          </p>
          <p>Built with MongoDB RAG · Groq Whisper · ElevenLabs</p>
        </footer>
      </div>
    </div>
  );
}
