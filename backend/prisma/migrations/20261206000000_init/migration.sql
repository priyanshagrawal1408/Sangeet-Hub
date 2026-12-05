-- PostgreSQL migration generated for CineNova
CREATE TYPE "Role" AS ENUM ('ORGANIZER', 'GUEST');
CREATE TABLE "User" ("id" TEXT PRIMARY KEY,"phoneNumber" TEXT NOT NULL UNIQUE,"passwordHash" TEXT NOT NULL,"role" "Role" NOT NULL,"name" TEXT,"isActive" BOOLEAN NOT NULL DEFAULT true,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE "Session" ("id" TEXT PRIMARY KEY,"userId" TEXT NOT NULL,"refreshTokenHash" TEXT NOT NULL UNIQUE,"deviceId" TEXT NOT NULL,"userAgent" TEXT,"ipAddress" TEXT,"expiresAt" TIMESTAMP(3) NOT NULL,"revokedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE);
CREATE TABLE "Category" ("id" TEXT PRIMARY KEY,"name" TEXT NOT NULL UNIQUE,"slug" TEXT NOT NULL UNIQUE);
CREATE TABLE "Movie" ("id" TEXT PRIMARY KEY,"title" TEXT NOT NULL,"slug" TEXT NOT NULL UNIQUE,"description" TEXT NOT NULL,"releaseYear" INTEGER NOT NULL,"duration" INTEGER NOT NULL,"primaryGenre" TEXT NOT NULL,"language" TEXT NOT NULL,"contentRating" TEXT NOT NULL,"posterUrl" TEXT,"thumbnailUrl" TEXT,"bannerUrl" TEXT,"trailerUrl" TEXT,"fullMovieUrl" TEXT,"subtitleUrl" TEXT,"isFeatured" BOOLEAN NOT NULL DEFAULT false,"featuredOrder" INTEGER NOT NULL DEFAULT 0,"published" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL);
CREATE TABLE "MovieCategory" ("movieId" TEXT NOT NULL,"categoryId" TEXT NOT NULL,PRIMARY KEY ("movieId","categoryId"),CONSTRAINT "MovieCategory_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE,CONSTRAINT "MovieCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE);
CREATE TABLE "CastMember" ("id" TEXT PRIMARY KEY,"name" TEXT NOT NULL,"movieId" TEXT NOT NULL,CONSTRAINT "CastMember_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE);
CREATE TABLE "WatchHistory" ("userId" TEXT NOT NOT NULL,"movieId" TEXT NOT NULL,"playbackPosition" DOUBLE PRECISION NOT NULL,"duration" DOUBLE PRECISION NOT NULL,"updatedAt" TIMESTAMP(3) NOT NULL,PRIMARY KEY ("userId","movieId"),CONSTRAINT "WatchHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,CONSTRAINT "WatchHistory_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE);
CREATE TABLE "MyList" ("userId" TEXT NOT NULL,"movieId" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY ("userId","movieId"),CONSTRAINT "MyList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,CONSTRAINT "MyList_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE);
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Movie_title_idx" ON "Movie"("title");
CREATE INDEX "Movie_primaryGenre_idx" ON "Movie"("primaryGenre");
CREATE INDEX "Movie_releaseYear_idx" ON "Movie"("releaseYear");
CREATE INDEX "Movie_published_idx" ON "Movie"("published");
CREATE INDEX "CastMember_name_idx" ON "CastMember"("name");
