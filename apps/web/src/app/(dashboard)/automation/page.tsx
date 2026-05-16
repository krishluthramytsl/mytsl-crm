import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Automation' };

export default function AutomationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Automation</h1>
        <p className="text-muted-foreground">Visual workflow builder and triggers.</p>
      </div>
      <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
        Coming soon — Phase 4.
      </div>
    </div>
  );
}
