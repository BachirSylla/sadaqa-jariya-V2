import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  HandCoins,
  Droplets,
  CalendarCheck,
  Menu,
  X,
  Moon,
  Sun,
  Download,
  Heart,
} from 'lucide-react';
import clsx from 'clsx';
import { Logo } from './Logo';
import { useTheme } from '../context/ThemeContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

const nav = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/membres', label: 'Membres', icon: Users },
  { to: '/cotisations', label: 'Cotisations', icon: HandCoins },
  { to: '/suivi', label: 'Suivi mensuel', icon: CalendarCheck },
  { to: '/dons', label: 'Dons & projets', icon: Droplets },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-6 pb-6 pt-7">
        <Logo size={38} />
        <div className="leading-tight">
          <p className="font-display text-lg font-extrabold text-white">Sadaqa Jariya</p>
          <p className="text-[11px] font-medium uppercase tracking-wider text-gold-300/90">Aumône continue</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-white/12 text-white shadow-inner'
                  : 'text-primary-100/80 hover:bg-white/8 hover:text-white'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className={clsx('h-[18px] w-[18px] transition', isActive ? 'text-gold-300' : 'text-primary-200/70 group-hover:text-gold-200')} />
                <span>{item.label}</span>
                {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold-400" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-5 pb-6 pt-4">
        <div className="rounded-2xl bg-white/8 p-4">
          <Heart className="h-5 w-5 text-gold-300" />
          <p className="mt-2 text-sm font-semibold text-white">Notre mission</p>
          <p className="mt-1 text-xs leading-relaxed text-primary-100/70">
            Faciliter l'accès à l'eau potable et soutenir des projets durables au Sénégal.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { canInstall, promptInstall } = usePWAInstall();
  const location = useLocation();
  const current = nav.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));

  return (
    <div className="flex h-full">
      {/* Sidebar desktop */}
      <aside className="pattern-islamic hidden w-64 shrink-0 bg-gradient-to-b from-primary-700 to-primary-900 lg:block">
        <SidebarContent />
      </aside>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-primary-950/60 backdrop-blur-sm animate-fade-in" onClick={() => setOpen(false)} />
          <aside className="pattern-islamic absolute inset-y-0 left-0 w-72 max-w-[82%] bg-gradient-to-b from-primary-700 to-primary-900 shadow-2xl animate-scale-in">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      {/* Contenu */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-[#f6f8f6]/80 px-4 backdrop-blur-md dark:border-white/5 dark:bg-[#0a1410]/80 sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 lg:hidden dark:border-white/10 dark:text-slate-300"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h2 className="font-display text-lg font-bold text-slate-800 dark:text-white">{current?.label ?? 'Sadaqa Jariya'}</h2>

          <div className="ml-auto flex items-center gap-2">
            {canInstall && (
              <button
                onClick={promptInstall}
                className="hidden items-center gap-1.5 rounded-xl border border-gold-300 bg-gold-50 px-3 py-2 text-sm font-semibold text-gold-700 transition hover:bg-gold-100 sm:inline-flex dark:border-gold-500/30 dark:bg-gold-500/10 dark:text-gold-300"
              >
                <Download className="h-4 w-4" />
                Installer l'app
              </button>
            )}
            <button
              onClick={toggleTheme}
              aria-label="Changer de thème"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
