'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle2 } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000';

export default function PublicFormPage() {
  const { formId } = useParams<{ formId: string }>();
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const { data: form, isLoading, error } = useQuery({
    queryKey: ['public-form', formId],
    queryFn: async () => {
      const { data } = await axios.get(`${API_URL}/api/v1/forms/${formId}`);
      return data;
    },
  });

  const submit = useMutation({
    mutationFn: async (body: Record<string, string>) => {
      await axios.post(`${API_URL}/api/v1/forms/${formId}/submit`, body);
    },
    onSuccess: () => setSubmitted(true),
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>;
  if (error || !form) return <div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Form not found.</p></div>;

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-sm w-full text-center space-y-4 p-8">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
          <h2 className="text-xl font-bold text-foreground">Thank you!</h2>
          <p className="text-muted-foreground">We've received your information and will be in touch soon.</p>
        </div>
      </div>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submit.mutate(values);
  }

  const fields = (form.fields ?? []) as any[];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-xl p-8 space-y-6 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">{form.name}</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field: any) => (
            <div key={field.id} className="space-y-1.5">
              <Label htmlFor={field.id}>
                {field.label}
                {field.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              {field.type === 'textarea' ? (
                <Textarea
                  id={field.id}
                  placeholder={field.placeholder}
                  required={field.required}
                  value={values[field.name] ?? ''}
                  onChange={(e) => setValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                  rows={3}
                />
              ) : (
                <Input
                  id={field.id}
                  type={field.type}
                  placeholder={field.placeholder}
                  required={field.required}
                  value={values[field.name] ?? ''}
                  onChange={(e) => setValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                />
              )}
            </div>
          ))}

          {submit.error && (
            <p className="text-sm text-destructive">
              {(submit.error as any)?.response?.data?.error ?? 'Something went wrong. Please try again.'}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={submit.isPending}>
            {submit.isPending ? 'Submitting...' : 'Submit'}
          </Button>
        </form>

        <p className="text-xs text-center text-muted-foreground">Powered by My-TSL CRM</p>
      </div>
    </div>
  );
}
