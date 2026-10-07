'use client';

import { use, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { BlogEditor } from '@/components/blog/BlogEditor';
import { uploadBlogImage } from '@/components/blog/upload';
import api from '@/lib/api';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentHtml: string;
  coverImageUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  tags: string[];
  authorName: string | null;
  status: 'draft' | 'published';
  publishedAt: string | null;
}

const empty = {
  title: '', slug: '', excerpt: '', contentHtml: '', coverImageUrl: '',
  metaTitle: '', metaDescription: '', tags: '', authorName: '',
};

function slugify(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
}

export default function BlogEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const isNew = id === 'new';
  const router = useRouter();
  const qc = useQueryClient();
  const coverRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(empty);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [coverUploading, setCoverUploading] = useState(false);

  const { data: post, isLoading } = useQuery({
    queryKey: ['blog', id],
    queryFn: async () => { const { data } = await api.get(`/blogs/${id}`); return data as BlogPost; },
    enabled: !isNew,
  });

  useEffect(() => {
    if (!post) return;
    setForm({
      title: post.title, slug: post.slug, excerpt: post.excerpt ?? '', contentHtml: post.contentHtml,
      coverImageUrl: post.coverImageUrl ?? '', metaTitle: post.metaTitle ?? '',
      metaDescription: post.metaDescription ?? '', tags: post.tags.join(', '), authorName: post.authorName ?? '',
    });
  }, [post]);

  const save = useMutation({
    mutationFn: async (status: 'draft' | 'published') => {
      const body = {
        ...form,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        status,
      };
      const { data } = isNew ? await api.post('/blogs', body) : await api.put(`/blogs/${id}`, body);
      return data as BlogPost;
    },
    onSuccess: (data, status) => {
      qc.invalidateQueries({ queryKey: ['blogs'] });
      qc.setQueryData(['blog', data.id], data);
      toast.success(status === 'published' ? 'Published. Live on the website within 10 minutes.' : 'Draft saved');
      if (isNew) router.replace(`/blogs/${data.id}`);
      else setForm((f) => ({ ...f, slug: data.slug }));
    },
    onError: (err: any) => toast.error(err?.response?.data?.error ?? 'Save failed'),
  });

  function set<K extends keyof typeof empty>(key: K, value: string) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'title' && !slugTouched) next.slug = slugify(value);
      return next;
    });
  }

  async function onPickCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverUploading(true);
    try {
      set('coverImageUrl', await uploadBlogImage(file));
    } catch (err: any) {
      toast.error(err?.response?.data?.error ?? 'Image upload failed');
    } finally {
      setCoverUploading(false);
    }
  }

  if (!isNew && isLoading) return <p className="text-sm text-muted-foreground">Loading post...</p>;

  const status = post?.status ?? 'draft';
  const metaTitleLen = (form.metaTitle || form.title).length;
  const metaDescLen = (form.metaDescription || form.excerpt).length;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/blogs')} title="Back to posts">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">{isNew ? 'New post' : 'Edit post'}</h1>
          {!isNew && (
            <Badge variant="outline" className={status === 'published' ? 'text-green-700 border-green-300' : 'text-muted-foreground'}>
              {status === 'published' ? 'Published' : 'Draft'}
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          {status === 'published' ? (
            <>
              <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate('draft')}>Unpublish</Button>
              <Button disabled={save.isPending || !form.title.trim()} onClick={() => save.mutate('published')}>
                {save.isPending ? 'Saving...' : 'Update'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" disabled={save.isPending || !form.title.trim()} onClick={() => save.mutate('draft')}>Save draft</Button>
              <Button disabled={save.isPending || !form.title.trim()} onClick={() => save.mutate('published')}>
                {save.isPending ? 'Saving...' : 'Publish'}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4 min-w-0">
          <Input
            value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Post title"
            className="h-12 text-xl font-semibold"
          />
          <BlogEditor value={form.contentHtml} onChange={(html) => set('contentHtml', html)} />
        </div>

        <aside className="space-y-5">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <Label>Cover image</Label>
            {form.coverImageUrl ? (
              <div className="relative">
                <img src={form.coverImageUrl} alt="" className="w-full aspect-video object-cover rounded-md bg-muted" />
                <Button size="icon" variant="secondary" className="absolute top-2 right-2 h-7 w-7" onClick={() => set('coverImageUrl', '')} title="Remove">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <button
                type="button" onClick={() => coverRef.current?.click()} disabled={coverUploading}
                className="w-full aspect-video rounded-md border border-dashed border-border flex flex-col items-center justify-center gap-1 text-sm text-muted-foreground hover:bg-muted"
              >
                {coverUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                Upload image
              </button>
            )}
            <input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPickCover} />
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="space-y-1.5">
              <Label>URL slug</Label>
              <Input value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} placeholder="my-post" />
              <p className="text-xs text-muted-foreground break-all">/blog/{form.slug || '…'}</p>
            </div>
            <div className="space-y-1.5">
              <Label>Excerpt</Label>
              <Textarea value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} rows={3} placeholder="Short summary shown on the blog list" />
            </div>
            <div className="space-y-1.5">
              <Label>Tags</Label>
              <Input value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="AI, CRM, Automation" />
            </div>
            <div className="space-y-1.5">
              <Label>Author</Label>
              <Input value={form.authorName} onChange={(e) => set('authorName', e.target.value)} placeholder="My-TSL Team" />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <p className="text-sm font-semibold">SEO</p>
            <div className="space-y-1.5">
              <div className="flex justify-between"><Label>Meta title</Label><span className={`text-xs ${metaTitleLen > 60 ? 'text-destructive' : 'text-muted-foreground'}`}>{metaTitleLen}/60</span></div>
              <Input value={form.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} placeholder="Defaults to post title" />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between"><Label>Meta description</Label><span className={`text-xs ${metaDescLen > 160 ? 'text-destructive' : 'text-muted-foreground'}`}>{metaDescLen}/160</span></div>
              <Textarea value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} rows={3} placeholder="Defaults to excerpt" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
