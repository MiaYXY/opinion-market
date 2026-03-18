-- CreateEnum
CREATE TYPE "OAuthProvider" AS ENUM ('GOOGLE', 'WECHAT');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "oauthId" TEXT,
ADD COLUMN     "oauthProvider" "OAuthProvider";

-- CreateIndex
CREATE UNIQUE INDEX "User_oauthId_key" ON "User"("oauthId");
