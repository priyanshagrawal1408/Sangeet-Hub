import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { Movie } from '../types';

export default function MovieCard({ movie, saved = false }: { movie: Movie; saved?: boolean }) {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [isSaved, setIsSaved] = useState(saved);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const timer = useRef<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (event: Event) => {
      if ((event as CustomEvent).detail !== movie.id) setOpen(false);
    };
    window.addEventListener('cinenova-preview', close);
    return () => window.removeEventListener('cinenova-preview', close);
  }, [movie.id]);

  function show() {
    if (window.matchMedia('(hover: hover)').matches === false) return;
    timer.current = window.setTimeout(() => {
      const rect = card.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(rect.width * 1.5, 420);
      setPosition({
        left: Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2)),
        top: Math.max(72, rect.top - 30),
      });
      setOpen(true);
      window.dispatchEvent(new CustomEvent('cinenova-preview', { detail: movie.id }));
    }, 1200);
  }
  function hide() {
    if (timer.current) window.clearTimeout(timer.current);
    setOpen(false);
    if (video.current) { video.current.pause(); video.current.removeAttribute('src'); video.current.load(); }
  }
  async function toggleList() {
    const previous = isSaved;
    setIsSaved(!previous);
    try { await api[previous ? 'delete' : 'post'](`/api/my-list/${movie.id}`); }
    catch { setIsSaved(previous); }
  }
  return (
    <>
      <div ref={card} tabIndex={0} role="button"
        onMouseEnter={show} onMouseLeave={hide}
        onFocus={show} onBlur={hide}
        onKeyDown={(event) => { if (event.key === 'Enter') navigate(`/watch/${movie.id}`); if (event.key === 'Escape') hide(); }}
        onClick={() => { if (window.matchMedia('(hover: none)').matches) setOpen(true); else navigate(`/watch/${movie.id}`); }}
        className="w-[180px] sm:w-[220px] shrink-0 rounded-md overflow-hidden bg-[#16181c] shadow-xl focus:outline-2 outline-[#d51f36]">
        <img src={movie.posterUrl || movie.thumbnailUrl} alt={movie.title} loading="lazy"
          className="h-[250px] sm:h-[310px] w-full object-cover" />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.18 }} onMouseLeave={hide}
            className="fixed z-50 w-[min(420px,calc(100vw-16px))] overflow-hidden rounded-lg bg-[#15171b] shadow-2xl"
            style={{ left: position.left, top: position.top }}>
            <video ref={video} src={movie.trailerUrl} muted={muted} autoPlay playsInline className="w-full h-52 object-cover"
              onError={(event) => event.currentTarget.removeAttribute('src')} />
            <div className="p-4">
              <h3 className="font-bold text-lg">{movie.title}</h3>
              <p className="text-sm text-white/65 mt-1 line-clamp-2">{movie.description}</p>
              <div className="text-xs text-white/55 mt-2">{movie.releaseYear} · {movie.primaryGenre} · {movie.duration} min · {movie.contentRating}</div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => navigate(`/watch/${movie.id}`)} className="rounded-md bg-white text-black px-3 py-2 text-sm font-bold">▶ Play</button>
                <button onClick={toggleList} className="rounded-full border border-white/40 w-9 h-9" aria-label="Toggle list">{isSaved ? '✓' : '+'}</button>
                <button onClick={() => navigate(`/movie/${movie.id}`)} className="rounded-full border border-white/40 w-9 h-9" aria-label="More information">ⓘ</button>
                <button onClick={() => setMuted(!muted)} className="ml-auto rounded-full border border-white/40 w-9 h-9" aria-label="Mute">🔊</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
