jest.mock('@vercel/blob', () => ({
  del: jest.fn(),
  list: jest.fn(),
  put: jest.fn(),
}));

import { list, put } from '@vercel/blob';
import { categories, movies } from './store';
import { persistCatalog, refreshCatalog } from './catalogStorage';

describe('persistent catalog storage', () => {
  const originalMovies = [...movies];
  const originalCategories = [...categories];
  const originalBlobToken = process.env.BLOB_READ_WRITE_TOKEN;
  const fetchSpy = jest.spyOn(globalThis, 'fetch');

  beforeEach(() => {
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token';
    jest.clearAllMocks();
    jest.mocked(put).mockResolvedValue({
      url: 'https://storage.example/catalog.json',
      downloadUrl: 'https://storage.example/catalog.json?download=1',
      pathname: 'wedflix/catalog.json',
      contentType: 'application/json',
      contentDisposition: 'inline',
      etag: 'saved-etag',
    });
  });

  afterEach(() => {
    movies.splice(0, movies.length, ...originalMovies);
    categories.splice(0, categories.length, ...originalCategories);
    if (originalBlobToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = originalBlobToken;
  });

  afterAll(() => fetchSpy.mockRestore());

  it('reloads the latest persisted movies and categories', async () => {
    const snapshot = {
      movies: [{ ...originalMovies[0], id: 'persisted-movie', title: 'Persisted movie' }],
      categories: [{ id: 'persisted-category', name: 'Weddings', slug: 'weddings' }],
    };
    jest.mocked(list).mockResolvedValue({
      blobs: [{
        pathname: 'wedflix/catalog.json',
        url: 'https://storage.example/catalog.json',
        downloadUrl: 'https://storage.example/catalog.json?download=1',
        size: 10,
        uploadedAt: new Date(),
        etag: 'etag',
      }],
      hasMore: false,
    });
    fetchSpy.mockResolvedValue(new Response(JSON.stringify(snapshot), { status: 200 }));

    await refreshCatalog();

    expect(movies).toEqual(snapshot.movies);
    expect(categories).toEqual(snapshot.categories);
  });

  it('writes a supplied catalog snapshot to persistent storage', async () => {
    const nextMovies = [{ ...originalMovies[0], id: 'new-movie' }];
    const nextCategories = [{ id: 'new-category', name: 'Weddings', slug: 'weddings' }];

    await persistCatalog(nextMovies, nextCategories, 'etag');

    expect(put).toHaveBeenCalledWith(
      'wedflix/catalog.json',
      JSON.stringify({ movies: nextMovies, categories: nextCategories }),
      expect.objectContaining({ access: 'public', ifMatch: 'etag' }),
    );
  });
});
