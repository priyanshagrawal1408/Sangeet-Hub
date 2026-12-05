import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import type { Movie } from '../types';
import MovieCard from '../components/MovieCard';

export default function MoviesPage({ recent = false, myList = false }: { recent?: boolean; myList?: boolean }) {
  const [genre, setGenre] = useState('');
  const [year, setYear] = useState('');
  const { data = [], isLoading } = useQuery<Movie[]>({
    queryKey: ['browse', recent, myList],
    queryFn: async () => myList
      ? (await api.get('/api/my-list')).data
      : (await api.get('/api/movies', { params: recent ? { page: 1, limit: 50 } : undefined })).data.items,
  });
  let movies = data.filter((movie) => (!genre || movie.primaryGenre === genre) && (!year || String(movie.releaseYear) === year));
  if (recent) movies = [...movies].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const years = [...new Set(data.map((movie) => String(movie.releaseYear)))].sort().reverse();
  return (
    <main className="pt-24 px-4 md:px-10 pb-16 min-h-screen">
      <h1 className="text-4xl font-black">{myList ? 'My List' : recent ? 'Recently Added' : 'Movies'}</h1>
      <div className="flex gap-3 mt-6">
        <select value={genre} onChange={(event) => setGenre(event.target.value)} className="h-10 rounded-md bg-[#15171b] border border-white/15 px-3">
          <option value="">All genres</option>{['Action','Drama','Sci-Fi','Thriller'].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={year} onChange={(event) => setYear(event.target.value)} className="h-10 rounded-md bg-[#15171b] border border-white/15 px-3">
          <option value="">Any year</option>{years.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      {isLoading ? <div className="mt-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">{[1,2,3,4,5,6].map((n) => <div key={n} className="h-72 bg-white/5 animate-pulse rounded-md" />)}</div>
        : <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">{movies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}</div>}
      {!isLoading && !movies.length && <div className="mt-16 text-center text-white/50">No titles match this view.</div>}
    </main>
  );
}
