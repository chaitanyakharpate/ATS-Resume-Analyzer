import { Link } from 'react-router-dom';

export default function Logo({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-3 group">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-brand-gold font-display text-sm font-extrabold leading-tight text-brand-dark transition group-hover:scale-105">
        <span className="text-center">
          Recruit
          <br />
          Roots
        </span>
      </div>
      {!compact && (
        <div className="hidden sm:block">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-brand-gold">
            Recruit Roots
          </p>
          <p className="text-[10px] text-brand-muted">AI Career Platform</p>
        </div>
      )}
    </Link>
  );
}
