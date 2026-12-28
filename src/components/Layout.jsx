import { Outlet } from 'react-router-dom';
import NavBar from './NavBar';

export default function Layout({ user, onLogout }) {
  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#fafafa]">
      <NavBar user={user} onLogout={onLogout} />
      <main className="px-4 py-3 lg:px-6 lg:py-4 pb-20 lg:pb-0">
        <Outlet />
      </main>
    </div>
  );
}
