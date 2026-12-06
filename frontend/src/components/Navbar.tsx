import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandWordmark from './BrandWordmark';

export default function Navbar() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 30);
    window.addEventListener('scroll', onScroll);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/') { event.preventDefault(); navigate('/search'); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('keydown', onKey); };
  }, [navigate]);

  async function signOut() { await logout(); navigate('/login'); }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <header className={`fixed z-40 top-0 w-full transition-colors ${solid ? 'bg-[#08090b]/95 shadow-lg' : 'bg-gradient-to-b from-black/80 to-transparent'}`}>
      <nav className="h-16 px-4 md:px-10 flex items-center gap-5">
        <Link to="/" aria-label="WedFlix home" className="text-xl font-black tracking-tight shrink-0"><BrandWordmark /></Link>
        <button className="md:hidden ml-auto" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        <div className={`${open ? 'flex' : 'hidden'} md:flex absolute md:static top-16 left-0 right-0 md:ml-4 flex-col md:flex-row gap-4 p-5 md:p-0 bg-[#08090b] md:bg-transparent text-sm font-medium`}>
          <Link to="/" onClick={() => setOpen(false)}>Home</Link>
          <Link to="/movies" onClick={() => setOpen(false)}>Movies</Link>
          <Link to="/recent" onClick={() => setOpen(false)}>Recently Added</Link>
          <Link to="/my-list" onClick={() => setOpen(false)}>My List</Link>
          {user?.role === 'ORGANIZER' && <Link to="/dashboard" onClick={() => setOpen(false)}>Organizer Dashboard</Link>}
        </div>
        <form onSubmit={submit} className="hidden sm:flex ml-auto items-center border border-white/20 rounded-full px-3 h-9 bg-black/20">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search  /" className="w-24 md:w-44 bg-transparent outline-none text-sm" />
        </form>
        <button onClick={signOut} className="text-sm text-white/80 hover:text-white">Logout</button>
      </nav>
    </header>
  );
}
