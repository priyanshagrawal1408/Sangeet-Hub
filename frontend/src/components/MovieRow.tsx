import { useRef } from 'react';
import type { Movie } from '../types';
import MovieCard from './MovieCard';

export default function MovieRow({ title, movies, savedIds = [] }: { title: string; movies: Movie[]; savedIds?: string[] }) {
  const row = useRef<HTMLDivElement>(null);
  function scroll(direction: number) {
    row.current?.scrollBy({ left: direction * 700, behavior: 'smooth' });
  }
  if (!movies.length) return null;
  return (
    <section className="relative px-4 md:px-10 py-5">
      <h2 className="text-xl md:text-2xl font-bold mb-3">{title}</h2>
      <button onClick={() => scroll(-1)} className="absolute left-1 top-1/2 z-20 h-32 w-8 bg-black/70 rounded-r" aria-label="Previous">‹</button>
      <div ref={row} className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth pb-5">
        {movies.map((movie) => <MovieCard key={movie.id} movie={movie} saved={savedIds.includes(movie.id)} />)}
      </div>
      <button onClick={() => scroll(1)} className="absolute right-1 top-1/2 z-20 h-32 w-8 bg-black/70 rounded-l" aria-label="Next">›</button>
    </section>
  );
}
