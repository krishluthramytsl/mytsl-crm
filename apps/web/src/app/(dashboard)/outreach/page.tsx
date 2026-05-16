import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Outreach' };

export default function OutreachPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Outreach</h1>
        <p className="text-muted-foreground">Email sequences, templates and bulk sending.</p>
      </div>
      <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
        Coming soon — Phase 3.
      </div>
    </div>
  );
}
