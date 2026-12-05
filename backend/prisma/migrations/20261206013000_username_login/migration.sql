ALTER TABLE "User" ADD COLUMN "username" TEXT;
UPDATE "User" SET "username" = 'user_' || substr(md5("id"), 1, 16);
ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
ALTER TABLE "User" DROP COLUMN "phoneNumber";
ALTER TABLE "User" DROP COLUMN "passwordHash";
