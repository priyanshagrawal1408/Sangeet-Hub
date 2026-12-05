import bcrypt from 'bcryptjs';
import { Category, Movie, User } from './types';

export const users: User[] = [];
export const categories: Category[] = [
  { id: 'cat-action', name: 'Action', slug: 'action' },
  { id: 'cat-drama', name: 'Drama', slug: 'drama' },
  { id: 'cat-sci-fi', name: 'Sci-Fi', slug: 'sci-fi' },
  { id: 'cat-thriller', name: 'Thriller', slug: 'thriller' },
];

export const movies: Movie[] = [
  {
    id: 'movie-1', title: 'Eclipse Protocol', slug: 'eclipse-protocol',
    description: 'A lone pilot crosses a collapsing frontier to stop a silent signal that could erase every world beyond Earth.',
    releaseYear: 2026, duration: 118, primaryGenre: 'Sci-Fi', categories: ['Sci-Fi', 'Thriller'],
    language: 'English', contentRating: 'PG-13', cast: ['Mara Vey', 'Theo Kane', 'Inez Cole'],
    posterUrl: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800&auto=format&fit=crop',
    thumbnailUrl: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200&auto=format&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1600&auto=format&fit=crop',
    trailerUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    fullMovieUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    isFeatured: true, featuredOrder: 1, published: true, createdAt: '2026-11-20T10:00:00Z',
  },
  {
    id: 'movie-2', title: 'Crimson Harbor', slug: 'crimson-harbor',
    description: 'A detective returns to a rain-soaked port city where every witness has vanished.',
    releaseYear: 2025, duration: 104, primaryGenre: 'Thriller', categories: ['Thriller', 'Drama'],
    language: 'English', contentRating: 'R', cast: ['Lena Frost', 'Samir Vale'],
    posterUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=800&auto=format&fit=crop',
    thumbnailUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1200&auto=format&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1600&auto=format&fit=crop',
    trailerUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    fullMovieUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    isFeatured: true, featuredOrder: 2, published: true, createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'movie-3', title: 'Midnight Run', slug: 'midnight-run',
    description: 'Two former rivals race through the neon streets to deliver the one file that can change everything.',
    releaseYear: 2024, duration: 96, primaryGenre: 'Action', categories: ['Action', 'Thriller'],
    language: 'English', contentRating: 'PG-13', cast: ['Jax Arden', 'Nico Reed'],
    posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop',
    thumbnailUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1600&auto=format&fit=crop',
    trailerUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    fullMovieUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    isFeatured: false, featuredOrder: 0, published: true, createdAt: '2026-10-10T10:00:00Z',
  },
];

export const myList = new Map<string, Set<string>>();
export const watchHistory = new Map<string, Record<string, { position: number; duration: number }>>();
export const sessions = new Map<string, { userId: string; deviceId: string; expiresAt: number; revokedAt?: number }>();
export const loginAttempts = new Map<string, { count: number; until: number }>();

let seedPromise: Promise<void> | null = null;

export function seedDevUsers() {
  if (users.length) return Promise.resolve();
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const accounts = [
      {
        id: 'organizer-1',
        username: process.env.SEED_ORGANIZER_USERNAME,
        password: process.env.SEED_ORGANIZER_PASSWORD,
        role: 'ORGANIZER' as const,
        name: 'Organizer',
      },
      {
        id: 'guest-1',
        username: process.env.SEED_GUEST_USERNAME || 'Gue10067ts',
        password: process.env.SEED_GUEST_PASSWORD,
        role: 'GUEST' as const,
        name: 'Guest',
      },
    ];

    for (const account of accounts) {
      if (!account.username || !account.password) continue;
      users.push({
        id: account.id,
        username: account.username.trim(),
        passwordHash: await bcrypt.hash(account.password, 12),
        role: account.role,
        name: account.name,
        isActive: true,
        createdAt: new Date().toISOString(),
      });
    }
  })();
  return seedPromise;
}
