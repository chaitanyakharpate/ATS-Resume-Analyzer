import { Link } from 'react-router-dom';
import { ArrowRight, FileSearch, Briefcase, MessageSquare, Sparkles } from 'lucide-react';
import Logo from '../components/Logo';

const navItems = ['Platform', 'Features', 'Analytics', 'Careers', 'Contact'];

const ctas = [
  { label: 'Analyze Resume', to: '/register', icon: FileSearch },
  { label: 'Track Applications', to: '/register', icon: Briefcase },
  { label: 'AI Career Chat', to: '/register', icon: MessageSquare },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-brand-dark">
      <header className="fixed top-0 z-50 w-full border-b border-white/10 bg-brand-dark/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            {navItems.map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-sm font-medium text-white/90 transition hover:text-brand-gold"
              >
                {item}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="hidden text-sm font-medium text-white hover:text-brand-gold sm:block">
              Sign in
            </Link>
            <Link to="/register" className="btn-gold text-sm py-2 px-4">
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative min-h-screen flex items-end pb-16 pt-24">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1497366216548-37526070297c?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-hero-gradient" />
        <div className="absolute inset-0 bg-brand-dark/40" />
        <div className="relative z-10 mx-auto max-w-7xl px-6 w-full animate-slide-up">
          <p className="mb-4 flex items-center gap-2 text-brand-gold text-sm font-semibold uppercase tracking-widest">
            <Sparkles size={16} /> AI-Powered Career Excellence
          </p>
          <h1 className="font-display max-w-4xl text-4xl font-extrabold leading-tight text-white md:text-5xl lg:text-6xl">
            A Recruit Roots career journey is transformative — for you and the opportunities ahead.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/85 md:text-xl">
            Master your job search with ATS resume analysis, application tracking, and personalized AI
            career guidance — all in one professional platform.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            {ctas.map(({ label, to, icon: Icon }) => (
              <Link key={label} to={to} className="btn-gold group">
                {label}
                <ArrowRight size={18} className="transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-brand-border py-24 px-6">
        <div className="mx-auto max-w-7xl">
          <h2 className="font-display text-3xl font-bold text-white md:text-4xl">
            Advanced tools for serious candidates
          </h2>
          <p className="mt-3 max-w-2xl text-brand-muted">
            Built for professionals who demand precision, analytics, and AI-driven insights.
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Resume Analyzer',
                desc: 'PDF upload, keyword matching, ATS scoring, and job description comparison.',
                icon: FileSearch,
              },
              {
                title: 'Job Tracker',
                desc: 'Track applications, interview calendar, email reminders, and success analytics.',
                icon: Briefcase,
              },
              {
                title: 'AI Career Coach',
                desc: 'Skill roadmaps, learning resources, and tailored career suggestions.',
                icon: MessageSquare,
              },
            ].map(({ title, desc, icon: Icon }) => (
              <div
                key={title}
                className="card-glass group p-8 transition hover:border-brand-gold/50 hover:shadow-xl hover:shadow-brand-gold/5"
              >
                <div className="mb-4 inline-flex rounded-sm bg-brand-gold/10 p-3 text-brand-gold group-hover:bg-brand-gold group-hover:text-brand-dark transition">
                  <Icon size={28} />
                </div>
                <h3 className="font-display text-xl font-bold text-white">{title}</h3>
                <p className="mt-2 text-brand-muted">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-brand-border py-8 text-center text-sm text-brand-muted">
        © {new Date().getFullYear()} Recruit Roots AI Career Platform. All rights reserved.
      </footer>
    </div>
  );
}
