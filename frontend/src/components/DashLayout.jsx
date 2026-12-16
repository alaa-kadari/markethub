import { NavLink, Outlet } from 'react-router-dom';

export default function DashLayout({ title, links, banner }) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row">
      <aside className="md:sticky md:top-24 md:h-fit md:w-60 md:shrink-0">
        <div className="card p-3">
          <p className="mb-2 px-3 pt-1 text-[11px] font-bold uppercase tracking-widest text-stone-400">{title}</p>
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-500/25' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'}`}>
                <span className="w-5 text-center text-base">{l.icon}</span>
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
      <main className="min-w-0 flex-1 animate-rise">
        {banner}
        <Outlet />
      </main>
    </div>
  );
}
