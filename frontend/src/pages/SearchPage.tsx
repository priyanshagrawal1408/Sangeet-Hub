import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import type { Movie } from '../types';
import MovieCard from '../components/MovieCard';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [debounced, setDebounced] = useState(q);
  useEffect(() => { const timer = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(timer); }, [q]);
  useEffect(() => { setParams(debounced ? { q: debounced } : {}); }, [debounced, setParams]);
  const { data = [] } = useQuery<Movie[]>({
    queryKey: ['search', debounced],
    queryFn: async () => debounced ? (await api.get('/api/movies', { params: { query: debounced } })).data.items : (await api.get('/api/movies')).data.items,
  });
  return (
    <main className="pt-24 px-4 md:px-10 pb-16 min-h-screen">
      <input autoFocus value={q} onChange={(event) => setQ(event.target.value)} placeholder="Titles, people, genres..."
        className="w-full max-w-2xl h-14 rounded-md border-b-2 border-white/30 bg-transparent text-3xl outline-none focus:border-[#d51f36]" />
      <h1 className="mt-8 mb-5 text-lg text-white/70">{debounced ? `Results for "${debounced}"` : 'Explore the library'}</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {data.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
      </div>
      {!data.length && <div className="text-center text-white/50 mt-20">No titles found.</div>}
    </main>
  );
}
