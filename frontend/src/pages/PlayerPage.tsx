import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import type { Movie } from '../types';
import MovieRow from '../components/MovieRow';

export default function PlayerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const hls = useRef<Hls | null>(null);
  const [error, setError] = useState('');
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const { data: movie } = useQuery<Movie>({ queryKey: ['movie', id], queryFn: async () => (await api.get(`/api/movies/${id}`)).data });
  const { data: all = [] } = useQuery<Movie[]>({ queryKey: ['movies'], queryFn: async () => (await api.get('/api/movies')).data.items });

  useEffect(() => {
    if (!movie || !video.current) return;
    const element = video.current;
    element.load();
    if (movie.fullMovieUrl.includes('.m3u8') && Hls.isSupported()) {
      hls.current = new Hls();
      hls.current.loadSource(movie.fullMovieUrl);
      hls.current.attachMedia(element);
    } else element.src = movie.fullMovieUrl;
    api.get('/api/watch-history').then((response) => {
      const position = response.data.find((item: any) => item.movie?.id === movie.id)?.position;
      if (position) element.currentTime = position;
    }).catch(() => undefined);
    element.play().catch(() => undefined);
    return () => { hls.current?.destroy(); hls.current = null; element.pause(); element.removeAttribute('src'); element.load(); };
  }, [movie]);

  useEffect(() => {
    if (!movie) return;
    const save = () => api.put(`/api/watch-history/${movie.id}`, { position: video.current?.currentTime || time, duration: video.current?.duration || duration }).catch(() => undefined);
    const interval = window.setInterval(save, 5000);
    window.addEventListener('beforeunload', save);
    return () => { save(); window.clearInterval(interval); window.removeEventListener('beforeunload', save); };
  }, [movie, time, duration]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const element = video.current;
      if (!element) return;
      if (event.code === 'Space') { event.preventDefault(); element.paused ? element.play() : element.pause(); }
      if (event.key.toLowerCase() === 'm') element.muted = !element.muted;
      if (event.key.toLowerCase() === 'f') element.requestFullscreen?.();
      if (event.key === 'ArrowRight') element.currentTime += 10;
      if (event.key === 'ArrowLeft') element.currentTime -= 10;
      if (/^[1-9]$/.test(event.key) && element.duration) element.currentTime = element.duration * (Number(event.key) / 10);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  if (!movie) return <main className="min-h-screen grid place-items-center">Loading player...</main>;
  const index = all.findIndex((item) => item.id === movie.id);
  function changeSpeed(value: number) { setSpeed(value); if (video.current) video.current.playbackRate = value; }
  return (
    <main className="bg-[#08090b] min-h-screen pt-16 pb-16">
      <div className="relative max-h-[72vh] bg-black aspect-video mx-auto group">
        <video ref={video} muted={muted} onPlay={() => setPaused(false)} onPause={() => setPaused(true)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          onError={() => setError('Playback failed. Check the media source and retry.')}
          className="h-full w-full object-contain" playsInline>
          {movie.subtitleUrl && <track kind="subtitles" src={movie.subtitleUrl} srcLang="en" label="English" default />}
        </video>
        {error && <div className="absolute inset-0 grid place-items-center bg-black/80"><button onClick={() => video.current?.load()} className="rounded-md bg-[#d51f36] px-5 py-3">Retry Playback</button></div>}
        <div className="absolute left-0 right-0 bottom-0 p-4 bg-gradient-to-t from-black to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
          <input type="range" min="0" max={duration || 0} step="0.1" value={time} onChange={(event) => { if (video.current) video.current.currentTime = Number(event.target.value); }} className="w-full accent-[#d51f36]" />
          <div className="flex items-center gap-3 mt-2">
            <button onClick={() => video.current?.paused ? video.current.play() : video.current?.pause()}>{paused ? '▶' : 'Ⅱ'}</button>
            <button onClick={() => { if (video.current) video.current.currentTime -= 10; }}>−10</button>
            <button onClick={() => { if (video.current) video.current.currentTime += 10; }}>+10</button>
            <button onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>
            <span className="text-xs">{Math.floor(time/60)}:{String(Math.floor(time%60)).padStart(2,'0')} / {Math.floor(duration/60)}:{String(Math.floor(duration%60)).padStart(2,'0')}</span>
            <select value={speed} onChange={(event) => changeSpeed(Number(event.target.value))} className="ml-auto bg-black/60 border border-white/20 rounded px-2 py-1 text-xs">
              {[0.5,0.75,1,1.25,1.5,2].map((value) => <option key={value} value={value}>{value}x</option>)}
            </select>
            <button onClick={() => video.current?.parentElement?.requestFullscreen?.()}>⛶</button>
          </div>
        </div>
      </div>
      <section className="px-4 md:px-10 pt-6">
        <div className="flex items-start justify-between gap-4">
          <div><h1 className="text-3xl font-black">{movie.title}</h1><p className="mt-2 max-w-3xl text-white/65">{movie.description}</p></div>
          <div className="flex gap-2">
            {index > 0 && <button onClick={() => navigate(`/watch/${all[index-1].id}`)} className="border border-white/20 rounded px-3 py-2">Previous</button>}
            {index >= 0 && index < all.length-1 && <button onClick={() => navigate(`/watch/${all[index+1].id}`)} className="border border-white/20 rounded px-3 py-2">Next</button>}
          </div>
        </div>
      </section>
      <MovieRow title="Related Movies" movies={all.filter((item) => item.id !== movie.id && item.primaryGenre === movie.primaryGenre)} />
    </main>
  );
}
