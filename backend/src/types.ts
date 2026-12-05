export type Role = 'ORGANIZER' | 'GUEST';

export interface User {
  id: string;
  phoneNumber: string;
  passwordHash: string;
  role: Role;
  name: string;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Movie {
  id: string;
  title: string;
  slug: string;
  description: string;
  releaseYear: number;
  duration: number;
  primaryGenre: string;
  categories: string[];
  language: string;
  contentRating: string;
  cast: string[];
  posterUrl: string;
  thumbnailUrl: string;
  bannerUrl: string;
  trailerUrl: string;
  fullMovieUrl: string;
  subtitleUrl?: string;
  isFeatured: boolean;
  featuredOrder: number;
  published: boolean;
  createdAt: string;
}
