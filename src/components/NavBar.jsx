import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
  BarChart2,
  Wallet,
  GraduationCap,
  Trophy,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Home', icon: Home },
  { path: '/markets', label: 'Markets', icon: Search },
  { path: '/trade', label: 'Trade', icon: BarChart2 },
  { path: '/portfolio', label: 'Portfolio', icon: Wallet },
  { path: '/academy', label: 'Academy', icon: GraduationCap },
  { path: '/prop-lab', label: 'Prop Lab', icon: Trophy },
  { path: '/competitions', label: 'Competitions', icon: Trophy },
  { path: '/profile', label: 'Profile', icon: User },
];

export default function NavBar({ onLogout, user }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const activePath = location.pathname;

  return (
    <>
      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 transform transition-transform duration-300 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:hidden`}
      >
        <div className="flex flex-col h-full bg-[#0a0a0b] border-r border-[#27272a]">
          <div className="flex items-center justify-between px-4 py-4 border-b border-[#27272a]">
            <span className="text-sm font-semibold text-[#fafafa]">DEX Academy</span>
            <button
              onClick={() => setMenuOpen(false)}
              className="w-8 h-8 rounded hover:bg-[#1e1e22] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePath === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0ea5e9]/10 text-[#38bdf8] border border-[#0ea5e9]/20'
                      : 'text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[#141416]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
            <div className="px-4 py-4 border-t border-[#27272a] mt-4">
              <button
                onClick={onLogout}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-[#ef4444] hover:bg-[#ef4444]/10 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Sign Out
              </button>
            </div>
          </nav>
        </div>
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      </div>

      {/* Desktop top nav - hidden on mobile, shown as header on tablet+ */}
      <header className="hidden lg:flex items-center justify-between px-6 py-3 bg-[#0a0a0b] border-b border-[#27272a] sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#0ea5e9]/20 flex items-center justify-center text-[#38bdf8] font-bold">
            D
          </div>
          <span className="text-xl font-bold text-[#fafafa] tracking-tight">DEX<span className="text-[#0ea5e9]">Academy</span></span>
        </div>
        <nav className="flex items-center gap-1 px-4 py-1 rounded-2xl bg-[#141416] border border-[#27272a]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#0ea5e9] text-white'
                    : 'text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[#1e1e22]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden sm:block text-sm text-[#71717a]">{user?.email ?? 'Guest'}</span>
          <button
            onClick={onLogout}
            className="w-8 h-8 rounded-xl hover:bg-[#ef4444]/10 flex items-center justify-center text-[#ef4444] transition-colors"
            title="Sign out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-[#27272a] bg-[#0a0a0b]/80 backdrop-blur z-40">
        <div className="flex items-center justify-around h-full px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 w-full py-1 text-xs ${
                  isActive
                    ? 'text-[#38bdf8]'
                    : 'text-[#71717a] hover:text-[#fafafa]'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? '' : 'opacity-70'}`} />
                <span className={isActive ? 'font-medium' : ''}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile hamburger (shown on tablet+ header only if we want - kept minimal) */}
    </>
  );
}
