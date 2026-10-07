import api from '@/lib/api';

export async function uploadBlogImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const { data } = await api.post('/blogs/images', body, { headers: { 'Content-Type': 'multipart/form-data' } });
  return data.url as string;
}
