import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase';
import { LogOut } from 'lucide-react';

export default function Navbar() {
  const { profile, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="border-b border-gold/10 px-6 py-6 md:px-10 md:py-8 flex flex-col md:flex-row items-center md:items-end justify-between gap-8 md:gap-6">
      <Link to="/" className="logo-text">
        <span className="text-primary">C4</span> <span className="text-gold">Coaching</span>
      </Link>

      <div className="flex items-center gap-6 md:gap-10 overflow-x-auto pb-4 md:pb-0 scrollbar-hide w-full md:w-auto justify-center md:justify-start">
        <NavLink to="/" label="Home" active={isActive('/')} />
        <NavLink to="/booking" label="Book" active={isActive('/booking')} />
        <NavLink to="/performance" label="Stats" active={isActive('/performance')} />
        <NavLink to="/announcements" label="News" active={isActive('/announcements')} />
        {isAdmin && <NavLink to="/admin" label="Coach" active={isActive('/admin')} />}
        <button 
          onClick={handleLogout}
          className="text-primary/60 hover:text-primary transition-colors text-[11px] md:text-[13px] font-black uppercase tracking-widest pb-1 flex-shrink-0"
        >
          Logout
        </button>
      </div>

      <div className="hidden lg:flex items-center gap-3">
        <div className="text-right">
          <p className="text-[10px] text-gold/40 font-black uppercase tracking-widest leading-none">Logged In As</p>
          <p className="text-white font-bold text-sm tracking-tight">{profile?.name}</p>
        </div>
        <div className="w-10 h-10 bg-gold text-black flex items-center justify-center font-black text-sm uppercase">
          {profile?.name?.substring(0, 2) || '??'}
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, label, active }: { to: string, label: string, active: boolean }) {
  return (
    <Link 
      to={to} 
      className={`text-[13px] font-black uppercase tracking-widest transition-all duration-200 pb-1 ${
        active ? 'text-gold border-b-2 border-primary' : 'text-gold/40 hover:text-gold'
      }`}
    >
      {label}
    </Link>
  );
}
