import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import type { Movie } from '../types';
import MovieRow from '../components/MovieRow';

export default function DetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: movie } = useQuery<Movie>({ queryKey: ['movie', id], queryFn: async () => (await api.get(`/api/movies/${id}`)).data });
  const { data: all = [] } = useQuery<Movie[]>({ queryKey: ['movies'], queryFn: async () => (await api.get('/api/movies')).data.items });
  if (!movie) return <main className="pt-32 px-10 animate-pulse">Loading title...</main>;
  async function toggleList() { await api.post(`/api/my-list/${movie!.id}`).catch(async () => api.delete(`/api/my-list/${movie!.id}`)); }
  return (
    <main className="pb-16">
      <section className="relative min-h-[650px] flex items-end">
        <img src={movie.bannerUrl} className="absolute inset-0 h-full w-full object-cover" alt="" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090b_5%,rgba(8,9,11,.88)_35%,rgba(8,9,11,.15)_75%),linear-gradient(0deg,#08090b_0%,transparent_60%)]" />
        <div className="relative z-10 px-4 md:px-10 pb-16 max-w-3xl">
          <h1 className="text-5xl md:text-7xl font-black">{movie.title}</h1>
          <div className="mt-4 text-sm text-white/70">{movie.releaseYear} · {movie.duration} min · {movie.contentRating} · {movie.language}</div>
          <p className="mt-5 text-white/85 max-w-xl">{movie.description}</p>
          <div className="mt-4 text-sm text-white/60"><span className="text-white/40">Cast:</span> {movie.cast.join(', ')}</div>
          <div className="flex flex-wrap gap-3 mt-7">
            <button onClick={() => navigate(`/watch/${movie.id}`)} className="h-12 px-6 rounded-md bg-white text-black font-bold">▶ Play Movie</button>
            <button onClick={() => {
              const video = document.createElement('video');
              video.src = movie.trailerUrl; video.controls = true; video.autoplay = true;
              const win = window.open('', '_blank'); win?.document.write(`<title>${movie.title} Trailer</title><style>body{margin:0;background:#000}video{width:100vw;height:100vh}</style><video controls autoplay src="${movie.trailerUrl}"></video>`);
            }} className="h-12 px-6 rounded-md bg-white/20 font-bold">Watch Trailer</button>
            <button onClick={toggleList} className="h-12 px-5 rounded-md border border-white/30 font-bold">+ My List</button>
          </div>
        </div>
      </section>
      <MovieRow title="Similar Movies" movies={all.filter((item) => item.id !== movie.id && (item.primaryGenre === movie.primaryGenre || item.categories.some((category) => movie.categories.includes(category))))} />
    </main>
  );
}
