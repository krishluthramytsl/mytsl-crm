'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useContacts, type Contact } from '@/hooks/useContacts';
import { cn } from '@/lib/utils';
import { UserCircle2, Mail, Phone, Star, Search, ChevronLeft, ChevronRight, Building2 } from 'lucide-react';

function initials(first: string, last: string) {
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();
}

function ContactRow({ contact }: { contact: Contact }) {
  const router = useRouter();
  return (
    <div
      className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 transition-colors cursor-pointer"
      onClick={() => router.push(`/contacts/${contact.id}`)}
    >
      {/* Avatar */}
      <div className="w-9 h-9 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-semibold flex-shrink-0">
        {initials(contact.firstName, contact.lastName)}
      </div>

      {/* Name + title */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{contact.firstName} {contact.lastName}</p>
          {contact.isPrimary && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
              <Star className="h-2.5 w-2.5" /> Primary
            </span>
          )}
        </div>
        {contact.title && <p className="text-xs text-muted-foreground mt-0.5">{contact.title}</p>}
      </div>

      {/* Email */}
      <div className="w-52 hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
        {contact.email ? (
          <>
            <Mail className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{contact.email}</span>
          </>
        ) : <span className="text-xs">—</span>}
      </div>

      {/* Phone */}
      <div className="w-36 hidden md:flex items-center gap-1.5 text-sm text-muted-foreground">
        {contact.phone ? (
          <>
            <Phone className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="text-sm">{contact.phone}</span>
          </>
        ) : <span className="text-xs">—</span>}
      </div>

      {/* Lead link */}
      <div className="w-44 hidden lg:flex items-center gap-1.5 text-xs text-primary hover:underline flex-shrink-0">
        <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
        <span className="truncate">
          {contact.lead.firstName} {contact.lead.lastName}
          {contact.lead.company ? ` · ${contact.lead.company}` : ''}
        </span>
      </div>
    </div>
  );
}

export default function ContactsPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useContacts({ search: debouncedSearch || undefined, page, limit: 25 });
  const contacts = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  function handleSearch(v: string) {
    setSearch(v);
    clearTimeout((handleSearch as any)._t);
    (handleSearch as any)._t = setTimeout(() => { setDebouncedSearch(v); setPage(1); }, 300);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Contacts</h1>
          <p className="text-sm text-muted-foreground">{total} contact{total !== 1 ? 's' : ''} linked to leads</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search contacts…"
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-4 px-5 py-2.5 bg-muted/40 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wide">
          <div className="w-9 flex-shrink-0" />
          <div className="flex-1">Name</div>
          <div className="w-52 hidden sm:block">Email</div>
          <div className="w-36 hidden md:block">Phone</div>
          <div className="w-44 hidden lg:block">Lead</div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">Loading contacts…</div>
        ) : contacts.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <UserCircle2 className="h-10 w-10 text-muted-foreground mx-auto opacity-30" />
            <p className="text-sm text-muted-foreground">No contacts found. Add contacts from a lead profile page.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {contacts.map((c) => <ContactRow key={c.id} contact={c} />)}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {totalPages} · {total} total</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted/50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted/50 disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
