export default function PageHeader({ title, subtitle, actions, kicker }) {
  return (
    <div className="border-b border-slate-200 bg-white sticky top-0 z-30 backdrop-blur-sm bg-white/95">
      <div className="px-8 py-5 flex items-end justify-between gap-4">
        <div>
          {kicker && <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1">{kicker}</p>}
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
