import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type { Movie } from '../types';
import MovieRow from '../components/MovieRow';

export default function HomePage() {
  const navigate = useNavigate();
  const { data: all = [] } = useQuery<Movie[]>({ queryKey: ['movies'], queryFn: async () => (await api.get('/api/movies')).data.items });
  const { data: featured = [] } = useQuery<Movie[]>({ queryKey: ['featured'], queryFn: async () => (await api.get('/api/featured')).data });
  const { data: saved = [] } = useQuery<Movie[]>({ queryKey: ['my-list'], queryFn: async () => (await api.get('/api/my-list')).data });
  const { data: history = [] } = useQuery<any[]>({ queryKey: ['history'], queryFn: async () => (await api.get('/api/watch-history')).data });
  const hero = featured[0] || all[0];
  if (!hero) return <main className="pt-32 px-10">Loading featured cinema...</main>;

  return (
    <main className="pb-16">
      <section className="relative h-[72vh] min-h-[560px] flex items-end overflow-hidden">
        <img src={hero.bannerUrl} className="absolute inset-0 h-full w-full object-cover" alt="" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090b_0%,rgba(8,9,11,.85)_28%,rgba(8,9,11,.15)_70%),linear-gradient(0deg,#08090b_0%,transparent_45%)]" />
        <div className="relative z-10 px-4 md:px-10 pb-14 max-w-2xl">
          <div className="text-[#d51f36] font-bold tracking-[.3em] text-xs mb-3">SANGEET HUB ORIGINAL</div>
          <h1 className="text-5xl md:text-7xl leading-none font-black">{hero.title}</h1>
          <p className="mt-5 text-sm md:text-base text-white/80 line-clamp-3">{hero.description}</p>
          <div className="mt-3 text-sm text-white/60">{hero.releaseYear} · {hero.primaryGenre} · {hero.duration} min · {hero.contentRating}</div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => navigate(`/watch/${hero.id}`)} className="h-12 px-6 rounded-md bg-white text-black font-bold">▶ Play</button>
            <button onClick={() => navigate(`/movie/${hero.id}`)} className="h-12 px-6 rounded-md bg-white/20 backdrop-blur font-bold">ⓘ More Information</button>
          </div>
        </div>
      </section>
      <div className="-mt-10 relative z-10">
        <MovieRow title="Trending Now" movies={all} savedIds={saved.map((movie) => movie.id)} />
        <MovieRow title="Recently Added" movies={[...all].reverse()} savedIds={saved.map((movie) => movie.id)} />
        {hero.categories.map((category) => <MovieRow key={category} title={category} movies={all.filter((movie) => movie.categories.includes(category) || movie.primaryGenre === category)} savedIds={saved.map((movie) => movie.id)} />)}
        {history.length > 0 && <MovieRow title="Continue Watching" movies={history.map((item) => item.movie).filter(Boolean)} savedIds={saved.map((movie) => movie.id)} />}
        {saved.length > 0 && <MovieRow title="My List" movies={saved} savedIds={saved.map((movie) => movie.id)} />}
      </div>
    </main>
  );
}
