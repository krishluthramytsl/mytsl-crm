'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, KeyRound, Copy, RefreshCw, Newspaper } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

interface BlogListItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  status: 'draft' | 'published';
  publishedAt: string | null;
  updatedAt: string;
  tags: string[];
}

type Filter = 'all' | 'draft' | 'published';

interface SiteConfig {
  key: string | null;
  siteUrl: string | null;
  apiBaseUrl: string;
}

export default function BlogsPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const [showKey, setShowKey] = useState(false);
  const [siteUrl, setSiteUrl] = useState('');

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['blogs', filter],
    queryFn: async () => {
      const { data } = await api.get('/blogs', { params: filter === 'all' ? {} : { status: filter } });
      return data as BlogListItem[];
    },
  });

  const { data: siteKey } = useQuery({
    queryKey: ['blog-site-key'],
    queryFn: async () => { const { data } = await api.get('/blogs/site-key'); return data as SiteConfig; },
    enabled: showKey,
  });

  useEffect(() => { setSiteUrl(siteKey?.siteUrl ?? ''); }, [siteKey?.siteUrl]);

  const saveSiteUrl = useMutation({
    mutationFn: async () => { const { data } = await api.put('/blogs/site-url', { siteUrl }); return data as SiteConfig; },
    onSuccess: (data) => { qc.setQueryData(['blog-site-key'], data); toast.success('Website URL saved'); },
    onError: (err: any) => toast.error(err?.response?.data?.error ?? 'Only admins can change the website URL'),
  });

  const regenerate = useMutation({
    mutationFn: async () => { const { data } = await api.post('/blogs/site-key'); return data; },
    onSuccess: (data) => { qc.setQueryData(['blog-site-key'], data); toast.success('New site key generated. Update it on the website.'); },
    onError: (err: any) => toast.error(err?.response?.data?.error ?? 'Only admins can generate a key'),
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/blogs/${id}`); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['blogs'] }); toast.success('Post deleted'); },
  });

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.success('Copied');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Blogs</h1>
          <p className="text-sm text-muted-foreground">Write posts here. Published posts appear on your website automatically.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowKey(true)}>
            <KeyRound className="h-4 w-4 mr-2" /> Website connection
          </Button>
          <Button onClick={() => router.push('/blogs/new')}>
            <Plus className="h-4 w-4 mr-2" /> New post
          </Button>
        </div>
      </div>

      <div className="flex gap-1">
        {(['all', 'published', 'draft'] as Filter[]).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)} className="capitalize">
            {f}
          </Button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading posts...</p>}

      {!isLoading && posts.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
          <Newspaper className="h-8 w-8 mx-auto text-muted-foreground" />
          <p className="text-muted-foreground">No posts yet</p>
          <Button onClick={() => router.push('/blogs/new')} variant="outline">
            <Plus className="h-4 w-4 mr-2" /> Write your first post
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <div key={post.id} className="rounded-xl border border-border bg-card overflow-hidden flex flex-col">
            {post.coverImageUrl ? (
              <img src={post.coverImageUrl} alt="" className="h-36 w-full object-cover bg-muted" />
            ) : (
              <div className="h-36 w-full bg-muted flex items-center justify-center">
                <Newspaper className="h-8 w-8 text-muted-foreground/50" />
              </div>
            )}
            <div className="p-4 space-y-2 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-foreground line-clamp-2">{post.title}</p>
                <Badge variant="outline" className={post.status === 'published' ? 'text-green-700 border-green-300 shrink-0' : 'text-muted-foreground shrink-0'}>
                  {post.status === 'published' ? 'Published' : 'Draft'}
                </Badge>
              </div>
              {post.excerpt && <p className="text-sm text-muted-foreground line-clamp-2">{post.excerpt}</p>}
              <p className="text-xs text-muted-foreground mt-auto pt-1">
                {post.publishedAt ? `Published ${formatDate(post.publishedAt)}` : `Edited ${formatDate(post.updatedAt)}`} · /blog/{post.slug}
              </p>
              <div className="flex gap-2 pt-1">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => router.push(`/blogs/${post.id}`)}>
                  <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
                </Button>
                <Button
                  size="sm" variant="outline" className="text-destructive hover:text-destructive" title="Delete"
                  onClick={() => { if (confirm(`Delete "${post.title}"? This cannot be undone.`)) deletePost.mutate(post.id); }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={showKey} onOpenChange={setShowKey}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Website connection</DialogTitle></DialogHeader>
          <div className="space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-medium">Website URL</p>
              <div className="flex gap-2">
                <Input value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} placeholder="https://www.example.com" className="h-8 text-sm" />
                <Button size="sm" variant="outline" disabled={saveSiteUrl.isPending || siteUrl === (siteKey?.siteUrl ?? '')} onClick={() => saveSiteUrl.mutate()}>Save</Button>
              </div>
              <p className="text-xs text-muted-foreground">Blog images are uploaded to this website and served from it.</p>
            </div>
            <p className="text-muted-foreground pt-1">
              Put the two values below in the website's <code className="text-xs bg-muted px-1 rounded">application/config/blog.php</code>.
            </p>
            <div className="space-y-1">
              <p className="font-medium">API base URL</p>
              <div className="flex gap-2">
                <code className="flex-1 bg-muted rounded px-2 py-1.5 text-xs break-all">{siteKey?.apiBaseUrl ?? '…'}</code>
                {siteKey && <Button size="sm" variant="outline" onClick={() => copy(siteKey.apiBaseUrl)}><Copy className="h-3.5 w-3.5" /></Button>}
              </div>
            </div>
            <div className="space-y-1">
              <p className="font-medium">Site key</p>
              <div className="flex gap-2">
                <code className="flex-1 bg-muted rounded px-2 py-1.5 text-xs break-all">{siteKey?.key ?? 'No key yet. Generate one.'}</code>
                {siteKey?.key && <Button size="sm" variant="outline" onClick={() => copy(siteKey.key!)}><Copy className="h-3.5 w-3.5" /></Button>}
              </div>
            </div>
            <Button
              variant={siteKey?.key ? 'outline' : 'default'} className="w-full" disabled={regenerate.isPending}
              onClick={() => { if (!siteKey?.key || confirm('Generating a new key disconnects the website until you update it there. Continue?')) regenerate.mutate(); }}
            >
              <RefreshCw className="h-4 w-4 mr-2" /> {siteKey?.key ? 'Regenerate key' : 'Generate key'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
