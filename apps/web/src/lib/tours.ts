import type { DriveStep } from 'driver.js';

export type TourPage =
  | 'dashboard' | 'leads' | 'pipeline' | 'tasks'
  | 'outreach' | 'scraper' | 'forms' | 'automation'
  | 'analytics' | 'settings';

export const TOURS: Record<TourPage, DriveStep[]> = {
  dashboard: [
    {
      element: '#tour-stats',
      popover: {
        title: '📊 Live metrics',
        description: 'These 4 cards update in real-time — total leads, pipeline value, tasks due today, and new leads this week. Click "Tasks Due Today" to jump straight to your task list.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-revenue-chart',
      popover: {
        title: '📈 Leads over time',
        description: 'See how many leads you\'re adding each day over the last 30 days. A rising trend means your top-of-funnel is healthy.',
        side: 'top',
      },
    },
    {
      element: '#tour-pipeline-chart',
      popover: {
        title: '💰 Pipeline by stage',
        description: 'Total deal value sitting in each pipeline stage. The bigger the bar, the more revenue waiting to be closed.',
        side: 'top',
      },
    },
    {
      element: '#tour-activity-feed',
      popover: {
        title: '⚡ Recent activity',
        description: 'Every email sent, call made, note logged, and task completed shows up here — across your whole team in real time.',
        side: 'top',
      },
    },
    {
      element: '#tour-top-sources',
      popover: {
        title: '🎯 Top lead sources',
        description: 'See which channels are bringing in the most leads. Use this to double down on what\'s working.',
        side: 'top',
      },
    },
    {
      element: '#tour-sidebar-leads',
      popover: {
        title: 'Next: Leads →',
        description: 'Click Leads in the sidebar to manage your contacts, or continue the tour here.',
        side: 'right',
      },
    },
  ],

  leads: [
    {
      element: '#tour-add-lead',
      popover: {
        title: '➕ Add a lead',
        description: 'Create leads manually — fill in name, email, company, source, and more. Or use the Import button to upload a CSV file with hundreds at once.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-import-leads',
      popover: {
        title: '📥 Bulk import',
        description: 'Upload a CSV or Excel file. My-TSL CRM auto-detects your columns and maps them to the right fields. You can import thousands of leads in seconds.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-export-leads',
      popover: {
        title: '📤 Export to Excel',
        description: 'Download your entire lead list as an Excel file with one click — all fields, filters applied.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-leads-search',
      popover: {
        title: '🔍 Search & filter',
        description: 'Search by name, email, or company. Filter by status (New / Contacted / Qualified / Won / Lost) and source. Results update as you type.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-leads-table',
      popover: {
        title: '📋 Lead list',
        description: 'Click any row to open the full lead profile. Each lead shows their status badge and AI-calculated score (0–100). Use the ⋮ menu to edit or delete.',
        side: 'top',
      },
    },
  ],

  pipeline: [
    {
      element: '#tour-pipeline-summary',
      popover: {
        title: '💼 Pipeline overview',
        description: 'Total deal count, combined pipeline value, and revenue already won — all calculated live from your deals.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-add-deal',
      popover: {
        title: '➕ Add a deal',
        description: 'Create a deal linked to a lead. Set the value, probability, and expected close date. Then drag it across stages as it progresses.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-export-deals',
      popover: {
        title: '📤 Export pipeline',
        description: 'Download all your deals as Excel — useful for reporting to management or importing into other tools.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-kanban',
      popover: {
        title: '🗂️ Drag-and-drop pipeline',
        description: 'Drag deal cards between columns to move them through stages. Each move is saved instantly. Discovery → Proposal → Negotiation → Closed Won.',
        side: 'top',
      },
    },
  ],

  tasks: [
    {
      element: '#tour-task-filters',
      popover: {
        title: '📅 Smart task filters',
        description: '"Today" shows what needs attention right now. "Overdue" shows missed deadlines highlighted in red. "Upcoming" shows the next 7 days.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-add-task',
      popover: {
        title: '➕ Add a task',
        description: 'Create a task linked to a lead — set a due date and priority (Low / Medium / High). You\'ll get email reminders 24 hours and 1 hour before it\'s due.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-task-list',
      popover: {
        title: '✅ Complete tasks',
        description: 'Click the circle on any task to mark it done. Completed tasks are automatically logged as activity on the lead\'s profile.',
        side: 'top',
      },
    },
  ],

  outreach: [
    {
      element: '#tour-templates-tab',
      popover: {
        title: '📝 Email templates',
        description: 'Save your best-performing emails as reusable templates. Use {{firstName}}, {{company}}, {{title}} as personalisation variables — they\'re replaced automatically when sending.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-sequences-tab',
      popover: {
        title: '🔄 Drip sequences',
        description: 'Build multi-step email campaigns. Add "Email" steps and "Wait N days" steps. Enroll leads and the system sends emails automatically on schedule.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-ai-writer-tab',
      popover: {
        title: '🤖 AI cold email writer',
        description: 'Select a lead, pick a tone (formal/casual/direct) and goal (book demo/schedule call/get reply). Gemini AI writes a personalised subject and email body in seconds.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-bulk-send-tab',
      popover: {
        title: '📨 Bulk send',
        description: 'Select multiple leads, pick a template or write a custom email, and send to all of them at once. Rate-limited to 100/day. Open and click rates are tracked automatically.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-history-tab',
      popover: {
        title: '📊 Send history',
        description: 'Every email sent through My-TSL CRM appears here with its status. Green "Opened" and "Clicked" badges appear when a lead interacts with your email.',
        side: 'bottom',
      },
    },
  ],

  scraper: [
    {
      element: '#tour-maps-tab',
      popover: {
        title: '🗺️ Google Maps scraper',
        description: 'Find any type of business in any city. Enter "restaurants" + "Mumbai" and get 20-60 business leads imported automatically. Requires a Google Places API key.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-ai-writer-tab',
      popover: {
        title: '📧 Email finder',
        description: 'Enter a person\'s first name, last name, and company domain. My-TSL CRM tries 6 email patterns and SMTP-verifies the result before returning it.',
        side: 'bottom',
      },
    },
  ],

  forms: [
    {
      element: '#tour-create-form',
      popover: {
        title: '📋 Lead capture forms',
        description: 'Build embeddable forms for your website. Drag in the fields you want, map each to a lead field, and get an embed code to paste into any website.',
        side: 'bottom',
      },
    },
  ],

  automation: [
    {
      element: '#tour-new-workflow',
      popover: {
        title: '⚡ Create a workflow',
        description: 'Workflows automate actions when something happens in the CRM. Click to build your first one — no code required.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-workflow-list',
      popover: {
        title: '🗂️ Your workflows',
        description: 'Each card shows the workflow name, how many nodes it has, and how many times it has run. Click "Edit" to open the visual canvas.',
        side: 'top',
      },
    },
  ],

  analytics: [
    {
      element: '#tour-analytics-overview',
      popover: {
        title: '📈 Revenue overview',
        description: 'KPI cards + 6-month revenue bar chart. The AI Forecast card uses Gemini to predict this month\'s likely revenue based on your current pipeline.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-analytics-tabs',
      popover: {
        title: '🔍 Deep-dive tabs',
        description: 'Funnel shows where leads drop off. Sources shows which channels bring the best ROI. Activity shows your team\'s logged work. Team shows a revenue leaderboard.',
        side: 'bottom',
      },
    },
  ],

  settings: [
    {
      element: '#tour-settings-profile',
      popover: {
        title: '👤 Profile',
        description: 'Update your display name and change your password here.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-settings-team',
      popover: {
        title: '👥 Invite your team',
        description: 'Admins can invite team members, set their role (Admin / Manager / Sales Rep), and deactivate accounts.',
        side: 'bottom',
      },
    },
    {
      element: '#tour-settings-icp',
      popover: {
        title: '🎯 ICP Config',
        description: 'Define your Ideal Customer Profile — target industries, company sizes, locations, and tech stack. Leads are scored 0–100 based on how closely they match.',
        side: 'bottom',
      },
    },
  ],
};
