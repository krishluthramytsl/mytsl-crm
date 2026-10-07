import crypto from 'crypto';
import { prisma } from '@bd-crm/database';

export interface BlogInput {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  contentHtml?: string;
  coverImageUrl?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  tags?: string[];
  authorName?: string | null;
  status?: 'draft' | 'published';
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

async function uniqueSlug(tenantId: string, base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || 'post';
  let slug = root;
  for (let i = 2; ; i++) {
    const clash = await prisma.blogPost.findFirst({
      where: { tenantId, slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { id: true },
    });
    if (!clash) return slug;
    slug = `${root}-${i}`;
  }
}

function pickFields(data: BlogInput) {
  const out: Record<string, unknown> = {};
  if (data.title !== undefined) out['title'] = data.title.trim();
  if (data.excerpt !== undefined) out['excerpt'] = data.excerpt || null;
  if (data.contentHtml !== undefined) out['contentHtml'] = data.contentHtml;
  if (data.coverImageUrl !== undefined) out['coverImageUrl'] = data.coverImageUrl || null;
  if (data.metaTitle !== undefined) out['metaTitle'] = data.metaTitle || null;
  if (data.metaDescription !== undefined) out['metaDescription'] = data.metaDescription || null;
  if (data.tags !== undefined) out['tags'] = data.tags.map((t) => t.trim()).filter(Boolean);
  if (data.authorName !== undefined) out['authorName'] = data.authorName || null;
  if (data.status !== undefined) out['status'] = data.status;
  return out;
}

// ─── Authenticated (CRM) ──────────────────────────────────────────────────────

export async function listPosts(tenantId: string, status?: 'draft' | 'published') {
  return prisma.blogPost.findMany({
    where: { tenantId, ...(status ? { status } : {}) },
    select: {
      id: true, title: true, slug: true, excerpt: true, coverImageUrl: true,
      status: true, publishedAt: true, updatedAt: true, createdAt: true, tags: true,
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getPost(tenantId: string, id: string) {
  return prisma.blogPost.findFirst({ where: { id, tenantId } });
}

export async function createPost(tenantId: string, data: BlogInput) {
  const title = data.title?.trim() || 'Untitled post';
  const slug = await uniqueSlug(tenantId, data.slug || title);
  const fields = pickFields({ ...data, title });
  return prisma.blogPost.create({
    data: {
      ...(fields as object),
      title,
      slug,
      tenantId,
      publishedAt: data.status === 'published' ? new Date() : null,
    },
  });
}

export async function updatePost(tenantId: string, id: string, data: BlogInput) {
  const existing = await prisma.blogPost.findFirst({ where: { id, tenantId } });
  if (!existing) return null;

  const fields = pickFields(data);
  if (data.slug !== undefined && slugify(data.slug) !== existing.slug) {
    fields['slug'] = await uniqueSlug(tenantId, data.slug || existing.title, id);
  }
  // First publish stamps the date; later edits keep the original date
  if (data.status === 'published' && !existing.publishedAt) fields['publishedAt'] = new Date();

  return prisma.blogPost.update({ where: { id }, data: fields });
}

export async function deletePost(tenantId: string, id: string) {
  const existing = await prisma.blogPost.findFirst({ where: { id, tenantId }, select: { id: true } });
  if (!existing) return false;
  await prisma.blogPost.delete({ where: { id } });
  return true;
}

export class BlogSiteError extends Error {}

// Images live on the website's own host, so the blog serves them from its own domain
export async function uploadImageToSite(
  tenantId: string,
  file: { buffer: Buffer; mimetype: string; originalname: string },
): Promise<string> {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { blogApiKey: true, blogSiteUrl: true } });
  if (!tenant?.blogSiteUrl || !tenant.blogApiKey) {
    throw new BlogSiteError('Set the website URL and generate a site key under "Website connection" before uploading images');
  }

  const body = new FormData();
  body.append('file', new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }), file.originalname);

  let response: Response;
  try {
    response = await fetch(`${tenant.blogSiteUrl}/blog-upload`, {
      method: 'POST',
      headers: { 'X-Site-Key': tenant.blogApiKey },
      body,
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new BlogSiteError('Could not reach the website to store the image');
  }

  const result = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!response.ok || !result?.url) {
    throw new BlogSiteError(result?.error ?? `Website rejected the image (HTTP ${response.status})`);
  }
  return result.url;
}

export async function getSiteConfig(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { blogApiKey: true, blogSiteUrl: true } });
  return { key: tenant?.blogApiKey ?? null, siteUrl: tenant?.blogSiteUrl ?? null };
}

export async function setSiteUrl(tenantId: string, siteUrl: string) {
  const trimmed = siteUrl.trim().replace(/\/+$/, '');
  if (trimmed && !/^https?:\/\/[^\s/]+/i.test(trimmed)) return null;
  await prisma.tenant.update({ where: { id: tenantId }, data: { blogSiteUrl: trimmed || null } });
  return trimmed || null;
}

export async function regenerateSiteKey(tenantId: string) {
  const key = `blog_${crypto.randomBytes(24).toString('hex')}`;
  await prisma.tenant.update({ where: { id: tenantId }, data: { blogApiKey: key } });
  return key;
}

// ─── Public (website) ─────────────────────────────────────────────────────────

export async function tenantIdForKey(key: string) {
  if (!key) return null;
  const tenant = await prisma.tenant.findUnique({ where: { blogApiKey: key }, select: { id: true, isActive: true } });
  return tenant?.isActive ? tenant.id : null;
}

export async function listPublished(tenantId: string, page: number, perPage: number, tag?: string) {
  const where = {
    tenantId,
    status: 'published' as const,
    ...(tag ? { tags: { has: tag } } : {}),
  };
  const [total, posts] = await Promise.all([
    prisma.blogPost.count({ where }),
    prisma.blogPost.findMany({
      where,
      select: {
        title: true, slug: true, excerpt: true, coverImageUrl: true, tags: true,
        authorName: true, publishedAt: true, updatedAt: true,
      },
      orderBy: { publishedAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);
  return { total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)), posts };
}

export async function getPublishedBySlug(tenantId: string, slug: string) {
  return prisma.blogPost.findFirst({
    where: { tenantId, slug, status: 'published' },
    select: {
      title: true, slug: true, excerpt: true, contentHtml: true, coverImageUrl: true,
      metaTitle: true, metaDescription: true, tags: true, authorName: true,
      publishedAt: true, updatedAt: true,
    },
  });
}
