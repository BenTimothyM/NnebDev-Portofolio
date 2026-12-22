import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Briefcase,
  Code2,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  LogOut,
  Mail,
  Menu,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { ThemeToggle } from '../components/ThemeToggle';
import { FooterCredit } from '../components/FooterCredit';

const MENU_ITEMS = [
  { to: '/admin', label: 'overview', icon: BarChart3, end: true },
  { to: '/admin/profile', label: 'hero & profile', icon: User },
  { to: '/admin/education', label: 'education', icon: GraduationCap },
  { to: '/admin/experience', label: 'experience', icon: Briefcase },
  { to: '/admin/skills', label: 'skills', icon: Code2 },
  { to: '/admin/projects', label: 'projects', icon: FolderGit2 },
  { to: '/admin/certificates', label: 'certificates', icon: Award },
  { to: '/admin/contact', label: 'contact & inbox', icon: Mail },
];

export function AdminLayout() {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    toast.success('Logged out.');
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-hairline px-5">
        <Link to="/admin" className="font-mono text-[13px] font-bold text-ink">
          nneb.dev / admin
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xs border border-hairline text-ink lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Admin navigation">
        {MENU_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-xs px-3 py-2 text-[14px] font-medium transition-colors ${
                isActive
                  ? 'bg-accent text-accent-fg'
                  : 'text-ink hover:bg-surface-raised'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="lowercase">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-hairline p-3 text-[12px] text-muted">
        <p className="truncate font-mono">{user?.email || 'admin'}</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-hairline bg-surface lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <div
            className="fixed inset-0"
            style={{ backgroundColor: 'rgba(15, 15, 16, 0.7)' }}
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-hairline bg-surface">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xs border border-hairline text-ink lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="type-mono-sm text-muted hidden sm:inline">dashboard</span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">view site</span>
            </a>
            <ThemeToggle />
            <button type="button" onClick={handleLogout} className="btn-outline">
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>

        <FooterCredit />
      </div>
    </div>
  );
}
