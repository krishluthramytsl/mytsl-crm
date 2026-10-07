-- Blog posts authored in the CRM and published to the public website

CREATE TYPE "BlogStatus" AS ENUM ('draft', 'published');

ALTER TABLE "tenants" ADD COLUMN "blogApiKey" TEXT;
ALTER TABLE "tenants" ADD COLUMN "blogSiteUrl" TEXT;
CREATE UNIQUE INDEX "tenants_blogApiKey_key" ON "tenants"("blogApiKey");

CREATE TABLE "blog_posts" (
    "id"              TEXT NOT NULL,
    "tenantId"        TEXT NOT NULL,
    "title"           TEXT NOT NULL,
    "slug"            TEXT NOT NULL,
    "excerpt"         TEXT,
    "contentHtml"     TEXT NOT NULL DEFAULT '',
    "coverImageUrl"   TEXT,
    "metaTitle"       TEXT,
    "metaDescription" TEXT,
    "tags"            TEXT[] DEFAULT ARRAY[]::TEXT[],
    "authorName"      TEXT,
    "status"          "BlogStatus" NOT NULL DEFAULT 'draft',
    "publishedAt"     TIMESTAMP(3),
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "blog_posts_tenantId_slug_key" ON "blog_posts"("tenantId", "slug");
CREATE INDEX "blog_posts_tenantId_status_publishedAt_idx" ON "blog_posts"("tenantId", "status", "publishedAt");

ALTER TABLE "blog_posts"
  ADD CONSTRAINT "blog_posts_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
