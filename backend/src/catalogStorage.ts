import { del, list, put } from '@vercel/blob';
import { Category, Movie } from './types';
import { categories, movies } from './store';

const catalogPath = 'wedflix/catalog.json';
const blobMediaHost = 'blob.vercel-storage.com';

interface CatalogSnapshot {
  movies: Movie[];
  categories: Category[];
}

function isBlobStorageEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function refreshCatalog(): Promise<string | undefined> {
  if (!isBlobStorageEnabled()) return undefined;

  const { blobs } = await list({ prefix: catalogPath, limit: 10 });
  const catalog = blobs.find((blob) => blob.pathname === catalogPath);
  if (!catalog) {
    return persistCatalog();
  }

  const response = await fetch(catalog.url);
  if (!response.ok) throw new Error(`Could not load catalog from Blob storage (${response.status})`);
  const snapshot = await response.json() as CatalogSnapshot;
  if (!Array.isArray(snapshot.movies) || !Array.isArray(snapshot.categories)) {
    throw new Error('Stored catalog has an invalid format');
  }

  movies.splice(0, movies.length, ...snapshot.movies);
  categories.splice(0, categories.length, ...snapshot.categories);
  return catalog.etag;
}

export async function persistCatalog(
  nextMovies: Movie[] = movies,
  nextCategories: Category[] = categories,
  expectedEtag?: string,
): Promise<string | undefined> {
  if (!isBlobStorageEnabled()) return expectedEtag;

  const blob = await put(catalogPath, JSON.stringify({ movies: nextMovies, categories: nextCategories }), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    ...(expectedEtag ? { ifMatch: expectedEtag } : { allowOverwrite: false }),
    cacheControlMaxAge: 60,
  });
  return blob.etag;
}

export async function deleteBlobMedia(urls: Array<string | undefined>) {
  const ownedUrls = urls.filter((url): url is string => {
    if (!url) return false;
    try {
      return new URL(url).hostname.endsWith(blobMediaHost);
    } catch {
      return false;
    }
  });
  if (ownedUrls.length) await del(ownedUrls);
}
