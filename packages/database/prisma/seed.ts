import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysAgo(n: number) { return new Date(Date.now() - n * 86400000); }
function daysFromNow(n: number) { return new Date(Date.now() + n * 86400000); }
function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]!; }
function randInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }

async function main() {
  console.log('🌱 Seeding BD CRM with demo data...\n');

  // ─── Clean up existing demo data ────────────────────────────────────────────

  const existing = await prisma.tenant.findUnique({ where: { domain: 'demo.bdcrm.com' } });
  if (existing) {
    console.log('🧹 Cleaning up old demo data...');
    const T0 = existing.id;
    await prisma.workflowExecution.deleteMany({ where: { tenantId: T0 } });
    await prisma.workflow.deleteMany({ where: { tenantId: T0 } });
    await prisma.sequenceEnrollment.deleteMany({ where: { tenantId: T0 } });
    await prisma.sequence.deleteMany({ where: { tenantId: T0 } });
    await prisma.emailLog.deleteMany({ where: { tenantId: T0 } });
    await prisma.emailTemplate.deleteMany({ where: { tenantId: T0 } });
    await prisma.signature.deleteMany({ where: { tenantId: T0 } });
    await prisma.quote.deleteMany({ where: { tenantId: T0 } });
    await prisma.activity.deleteMany({ where: { tenantId: T0 } });
    await prisma.task.deleteMany({ where: { tenantId: T0 } });
    await prisma.deal.deleteMany({ where: { tenantId: T0 } });
    await prisma.customFieldValue.deleteMany({ where: { tenantId: T0 } });
    await prisma.customFieldDef.deleteMany({ where: { tenantId: T0 } });
    await prisma.contact.deleteMany({ where: { tenantId: T0 } });
    await prisma.scraperJob.deleteMany({ where: { tenantId: T0 } });
    await prisma.epcAccessGrant.deleteMany({ where: { tenantId: T0 } });
    await prisma.epcRecord.deleteMany({ where: { tenantId: T0 } });
    await prisma.lead.deleteMany({ where: { tenantId: T0 } });
    await prisma.company.deleteMany({ where: { tenantId: T0 } });
    await prisma.tag.deleteMany({ where: { tenantId: T0 } });
    await prisma.icpConfig.deleteMany({ where: { tenantId: T0 } });
    await prisma.refreshToken.deleteMany({ where: { user: { tenantId: T0 } } });
    await prisma.user.deleteMany({ where: { tenantId: T0 } });
    console.log('✅ Old data cleared\n');
  }

  // ─── Tenant ─────────────────────────────────────────────────────────────────

  const tenant = await prisma.tenant.upsert({
    where: { domain: 'demo.bdcrm.com' },
    update: { name: 'Acme Sales Co.', plan: 'growth' },
    create: { name: 'Acme Sales Co.', domain: 'demo.bdcrm.com', plan: 'growth' },
  });
  const T = tenant.id;
  console.log('✅ Tenant created:', tenant.name);

  // ─── Users ──────────────────────────────────────────────────────────────────

  const hash = (pw: string) => bcrypt.hash(pw, 12);

  const [admin, manager, rep1, rep2, rep3] = await Promise.all([
    prisma.user.upsert({
      where: { email_tenantId: { email: 'admin@demo.bdcrm.com', tenantId: T } },
      update: { name: 'Rahul Sharma', role: 'admin' },
      create: { email: 'admin@demo.bdcrm.com', password: await hash('Admin123!'), name: 'Rahul Sharma', role: 'admin', tenantId: T },
    }),
    prisma.user.upsert({
      where: { email_tenantId: { email: 'manager@demo.bdcrm.com', tenantId: T } },
      update: { name: 'Priya Patel', role: 'manager' },
      create: { email: 'manager@demo.bdcrm.com', password: await hash('Manager123!'), name: 'Priya Patel', role: 'manager', tenantId: T },
    }),
    prisma.user.upsert({
      where: { email_tenantId: { email: 'amit@demo.bdcrm.com', tenantId: T } },
      update: { name: 'Amit Kumar', role: 'sales_rep' },
      create: { email: 'amit@demo.bdcrm.com', password: await hash('Rep123!'), name: 'Amit Kumar', role: 'sales_rep', tenantId: T },
    }),
    prisma.user.upsert({
      where: { email_tenantId: { email: 'neha@demo.bdcrm.com', tenantId: T } },
      update: { name: 'Neha Singh', role: 'sales_rep' },
      create: { email: 'neha@demo.bdcrm.com', password: await hash('Rep123!'), name: 'Neha Singh', role: 'sales_rep', tenantId: T },
    }),
    prisma.user.upsert({
      where: { email_tenantId: { email: 'rep@demo.bdcrm.com', tenantId: T } },
      update: { name: 'Rohan Mehta', role: 'sales_rep' },
      create: { email: 'rep@demo.bdcrm.com', password: await hash('Rep123!'), name: 'Rohan Mehta', role: 'sales_rep', tenantId: T },
    }),
  ]);
  const users = [rep1, rep2, rep3, manager];
  console.log('✅ 5 users created');

  // ─── Tags ───────────────────────────────────────────────────────────────────

  const tagNames = ['hot', 'warm', 'cold', 'enterprise', 'startup', 'priority', 'fintech', 'healthcare', 'saas', 'ecommerce', 'manufacturing', 'follow-up', 'decision-maker', 'budget-confirmed', 'closed', 'trial', 're-engagement'];
  for (const name of tagNames) {
    await prisma.tag.upsert({ where: { tenantId_name: { tenantId: T, name } }, update: {}, create: { tenantId: T, name } });
  }
  console.log('✅ Tags created');

  // ─── ICP Config ─────────────────────────────────────────────────────────────

  await prisma.icpConfig.upsert({
    where: { tenantId: T },
    update: {},
    create: {
      tenantId: T,
      industries: ['saas', 'technology', 'fintech', 'ecommerce'],
      companySizes: ['11-50', '51-200', '201-500'],
      locations: ['india', 'mumbai', 'delhi', 'bangalore', 'hyderabad'],
      techKeywords: ['react', 'shopify', 'hubspot', 'stripe', 'aws'],
    },
  });
  console.log('✅ ICP Config set');

  // ─── Email Templates ─────────────────────────────────────────────────────────

  const templates = await Promise.all([
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Cold Intro — SaaS', subject: 'Quick question about {{company}}\'s sales process', body: `Hi {{firstName}},\n\nI noticed {{company}} is scaling fast — congrats on the growth!\n\nI'm reaching out because we help SaaS companies like yours close 30% more deals with less manual work. Our CRM automates follow-ups, scores leads automatically, and gives your team real-time pipeline visibility.\n\nWould you be open to a 15-minute call this week to see if it's a fit?\n\nBest,\nRahul`, tags: ['cold-outreach', 'saas'] } }),
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Follow-up After Demo', subject: 'Thoughts on the demo, {{firstName}}?', body: `Hi {{firstName}},\n\nThank you for taking the time to see our demo yesterday!\n\nI wanted to follow up and see if you had any questions or concerns. Based on what you shared about {{company}}'s challenges, I think our pipeline automation and AI enrichment features would save your team 5+ hours every week.\n\nI've put together a quick proposal — would you like me to send it over?\n\nBest,\nRahul`, tags: ['follow-up'] } }),
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Re-engagement (Cold)', subject: 'Still thinking about it, {{firstName}}?', body: `Hi {{firstName}},\n\nI know things get busy. I wanted to check in one last time about how we can help {{company}} streamline your sales process.\n\nSince we last spoke, we've added AI-powered cold email writing and a visual workflow builder that our customers love.\n\nIf the timing isn't right, no worries at all. But if you'd like to reconnect, I'm happy to set up a fresh demo.\n\nBest,\nRahul`, tags: ['re-engagement'] } }),
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Proposal Sent', subject: 'Your personalised proposal — {{company}}', body: `Hi {{firstName}},\n\nAs promised, I've attached our proposal tailored specifically for {{company}}.\n\nKey highlights:\n• Starter plan: ₹999/month (up to 500 leads)\n• Growth plan: ₹2,999/month (unlimited leads + AI features)\n• Free onboarding + data migration included\n\nI'm available for a call anytime this week to walk you through it. What time works best?\n\nBest,\nRahul`, tags: ['proposal'] } }),
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Win Confirmation', subject: 'Welcome to BD CRM, {{firstName}}!', body: `Hi {{firstName}},\n\nWelcome aboard! We're thrilled to have {{company}} as a customer.\n\nHere's what happens next:\n1. Our onboarding team will reach out within 24 hours\n2. You'll get access credentials via a separate email\n3. We'll schedule a 30-min setup call to get your team started\n\nIf you have any questions in the meantime, just reply to this email.\n\nLooking forward to helping {{company}} close more deals!\n\nBest,\nRahul`, tags: ['onboarding'] } }),
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Case Study Share', subject: 'How {{similar}} scaled with BD CRM — worth a look', body: `Hi {{firstName}},\n\nI thought you'd find this interesting — one of our customers in the {{industry}} space just shared how they grew pipeline by 40% in their first 3 months using BD CRM.\n\nKey results:\n• 40% more pipeline\n• 3 hrs/week saved per rep\n• 22% improvement in close rate\n\nHappy to share the full case study if you're interested.\n\nBest,\nRahul`, tags: ['case-study', 'nurture'] } }),
    prisma.emailTemplate.create({ data: { tenantId: T, name: 'Trial Activation', subject: 'Your BD CRM trial is ready, {{firstName}}', body: `Hi {{firstName}},\n\nGreat news — your 14-day free trial of BD CRM is now active!\n\nHere's how to make the most of it:\n• Import your leads (CSV or LinkedIn)\n• Set up your pipeline stages\n• Try the AI email composer for your first outreach\n\nI'll check in after a few days to see how it's going. In the meantime, feel free to reply if you have any questions.\n\nBest,\nRahul`, tags: ['trial', 'onboarding'] } }),
  ]);
  console.log('✅ 7 email templates created');

  // ─── Leads ──────────────────────────────────────────────────────────────────

  const leadsData = [
    // WON (8)
    { firstName: 'Arjun', lastName: 'Verma', email: 'arjun@cloudnova.in', phone: '+91-9876543210', company: 'CloudNova', title: 'CEO', industry: 'Technology', source: 'linkedin' as const, status: 'won' as const, score: 94, assignedTo: rep1.id, tags: ['closed', 'enterprise', 'saas'], website: 'https://cloudnova.in', location: 'Bangalore', country: 'India', notes: 'Closed after 3 demos. Annual contract ₹35,988.' },
    { firstName: 'Meera', lastName: 'Nair', email: 'meera@shopfast.io', phone: '+91-9876543211', company: 'ShopFast', title: 'Co-Founder', industry: 'E-Commerce', source: 'referral' as const, status: 'won' as const, score: 88, assignedTo: rep2.id, tags: ['closed', 'ecommerce'], location: 'Mumbai', country: 'India', notes: 'Referred by CloudNova.' },
    { firstName: 'Vikram', lastName: 'Rao', email: 'vikram@payswift.com', phone: '+91-9876543212', company: 'PaySwift', title: 'CTO', industry: 'Fintech', source: 'website' as const, status: 'won' as const, score: 91, assignedTo: rep1.id, tags: ['closed', 'fintech'], location: 'Hyderabad', country: 'India' },
    { firstName: 'Sunita', lastName: 'Rao', email: 'sunita@medplus.health', company: 'MedPlus Health', title: 'VP Operations', industry: 'Healthcare', source: 'cold_outreach' as const, status: 'won' as const, score: 82, assignedTo: rep3.id, tags: ['closed', 'healthcare'], location: 'Chennai', country: 'India' },
    { firstName: 'Ravi', lastName: 'Gupta', email: 'ravi@learnhub.edu', company: 'LearnHub', title: 'Founder', industry: 'Education', source: 'scraper' as const, status: 'won' as const, score: 79, assignedTo: rep2.id, tags: ['closed', 'startup'], location: 'Pune', country: 'India' },
    { firstName: 'Anjali', lastName: 'Shah', email: 'anjali@realtypro.in', company: 'RealtyPro', title: 'Director', industry: 'Real Estate', source: 'referral' as const, status: 'won' as const, score: 85, assignedTo: rep1.id, tags: ['closed', 'enterprise'], location: 'Delhi', country: 'India' },
    { firstName: 'Vinay', lastName: 'Kapoor', email: 'vinay@retailmax.in', company: 'RetailMax', title: 'CEO', industry: 'Retail', source: 'linkedin' as const, status: 'won' as const, score: 87, assignedTo: rep2.id, tags: ['closed', 'ecommerce'], location: 'Delhi', country: 'India', notes: 'Champion inside org. Easy close.' },
    { firstName: 'Nalini', lastName: 'Bhat', email: 'nalini@aiworks.io', company: 'AI Works', title: 'CTO', industry: 'Technology', source: 'website' as const, status: 'won' as const, score: 90, assignedTo: rep3.id, tags: ['closed', 'saas', 'enterprise'], location: 'Bangalore', country: 'India' },

    // PROPOSAL (8)
    { firstName: 'Karan', lastName: 'Mehta', email: 'karan@nexustech.io', phone: '+91-9876543220', company: 'NexusTech', title: 'Head of Sales', industry: 'Technology', source: 'linkedin' as const, status: 'proposal' as const, score: 88, assignedTo: rep1.id, tags: ['hot', 'enterprise', 'decision-maker', 'budget-confirmed'], location: 'Bangalore', country: 'India', notes: 'Budget approved ₹50k/yr. Final proposal sent.' },
    { firstName: 'Deepa', lastName: 'Krishnan', email: 'deepa@fintechone.com', phone: '+91-9876543221', company: 'FintechOne', title: 'CEO', industry: 'Fintech', source: 'website' as const, status: 'proposal' as const, score: 82, assignedTo: rep2.id, tags: ['hot', 'fintech', 'priority'], location: 'Mumbai', country: 'India' },
    { firstName: 'Sanjay', lastName: 'Bose', email: 'sanjay@retailking.in', company: 'RetailKing', title: 'GM Operations', industry: 'Retail', source: 'scraper' as const, status: 'proposal' as const, score: 76, assignedTo: rep3.id, tags: ['warm', 'ecommerce'], location: 'Delhi', country: 'India' },
    { firstName: 'Pooja', lastName: 'Desai', email: 'pooja@agritech.farm', company: 'AgriTech Farms', title: 'Founder', industry: 'Agriculture', source: 'cold_outreach' as const, status: 'proposal' as const, score: 71, assignedTo: rep1.id, tags: ['warm', 'startup'], location: 'Ahmedabad', country: 'India' },
    { firstName: 'Rahul', lastName: 'Joshi', email: 'rjoshi@insurepro.in', company: 'InsurePro', title: 'VP Business Dev', industry: 'Insurance', source: 'linkedin' as const, status: 'proposal' as const, score: 84, assignedTo: rep2.id, tags: ['hot', 'enterprise', 'decision-maker'], location: 'Pune', country: 'India' },
    { firstName: 'Nisha', lastName: 'Kapoor', email: 'nisha@logisticx.com', company: 'LogisticX', title: 'COO', industry: 'Logistics', source: 'referral' as const, status: 'proposal' as const, score: 79, assignedTo: rep3.id, tags: ['warm', 'priority'], location: 'Mumbai', country: 'India' },
    { firstName: 'Amit', lastName: 'Saxena', email: 'asaxena@buildtech.in', company: 'BuildTech India', title: 'Managing Director', industry: 'Construction', source: 'scraper' as const, status: 'proposal' as const, score: 68, assignedTo: rep1.id, tags: ['warm'], location: 'Hyderabad', country: 'India' },
    { firstName: 'Seema', lastName: 'Dubey', email: 'seema@cloudbridge.io', company: 'CloudBridge', title: 'VP Sales', industry: 'Technology', source: 'linkedin' as const, status: 'proposal' as const, score: 83, assignedTo: rep2.id, tags: ['hot', 'saas', 'budget-confirmed'], location: 'Bangalore', country: 'India', notes: 'Very responsive. Wants to onboard by month end.' },

    // QUALIFIED (10)
    { firstName: 'Tanya', lastName: 'Singh', email: 'tanya@saaspro.io', phone: '+91-9876543230', company: 'SaaSPro', title: 'CTO', industry: 'Technology', source: 'linkedin' as const, status: 'qualified' as const, score: 80, assignedTo: rep2.id, tags: ['hot', 'saas', 'decision-maker'], location: 'Bangalore', country: 'India' },
    { firstName: 'Manish', lastName: 'Trivedi', email: 'manish@healthtech.care', company: 'HealthTech Solutions', title: 'CEO', industry: 'Healthcare', source: 'website' as const, status: 'qualified' as const, score: 75, assignedTo: rep3.id, tags: ['warm', 'healthcare'], location: 'Delhi', country: 'India' },
    { firstName: 'Suresh', lastName: 'Pillai', email: 'suresh@mfgworld.in', company: 'MFG World', title: 'Director IT', industry: 'Manufacturing', source: 'scraper' as const, status: 'qualified' as const, score: 69, assignedTo: rep1.id, tags: ['warm', 'manufacturing'], location: 'Coimbatore', country: 'India' },
    { firstName: 'Kavya', lastName: 'Reddy', email: 'kavya@edufirst.com', company: 'EduFirst', title: 'Head of Growth', industry: 'Education', source: 'cold_outreach' as const, status: 'qualified' as const, score: 72, assignedTo: rep2.id, tags: ['warm', 'startup'], location: 'Hyderabad', country: 'India' },
    { firstName: 'Prakash', lastName: 'Nandakumar', email: 'prakash@travelease.in', company: 'TravelEase', title: 'CEO', industry: 'Travel', source: 'referral' as const, status: 'qualified' as const, score: 77, assignedTo: rep3.id, tags: ['hot', 'decision-maker'], location: 'Bangalore', country: 'India' },
    { firstName: 'Lakshmi', lastName: 'Venkat', email: 'lv@textilehub.in', company: 'TextileHub', title: 'MD', industry: 'Manufacturing', source: 'scraper' as const, status: 'qualified' as const, score: 65, assignedTo: rep1.id, tags: ['warm', 'manufacturing'], location: 'Surat', country: 'India' },
    { firstName: 'Dinesh', lastName: 'Kulkarni', email: 'dk@cloudprint.io', company: 'CloudPrint', title: 'Founder', industry: 'Technology', source: 'website' as const, status: 'qualified' as const, score: 81, assignedTo: rep2.id, tags: ['hot', 'saas'], location: 'Pune', country: 'India' },
    { firstName: 'Ananya', lastName: 'Iyer', email: 'ananya@growthco.in', company: 'GrowthCo', title: 'VP Marketing', industry: 'Marketing', source: 'linkedin' as const, status: 'qualified' as const, score: 73, assignedTo: rep3.id, tags: ['warm'], location: 'Chennai', country: 'India' },
    { firstName: 'Rajesh', lastName: 'Nambiar', email: 'rajesh@stafflink.hr', company: 'StaffLink', title: 'CEO', industry: 'HR Tech', source: 'linkedin' as const, status: 'qualified' as const, score: 78, assignedTo: rep1.id, tags: ['hot', 'saas'], location: 'Delhi', country: 'India' },
    { firstName: 'Aisha', lastName: 'Khan', email: 'aisha@legaledge.in', company: 'LegalEdge', title: 'Co-Founder', industry: 'Legal Tech', source: 'website' as const, status: 'qualified' as const, score: 70, assignedTo: rep2.id, tags: ['warm', 'startup'], location: 'Mumbai', country: 'India' },

    // CONTACTED (10)
    { firstName: 'Vivek', lastName: 'Agarwal', email: 'vivek@nexgen.tech', phone: '+91-9876543240', company: 'NexGen Tech', title: 'CTO', industry: 'Technology', source: 'linkedin' as const, status: 'contacted' as const, score: 60, assignedTo: rep1.id, tags: ['warm', 'saas'], location: 'Noida', country: 'India' },
    { firstName: 'Swati', lastName: 'Bansal', email: 'swati@fashionnova.in', company: 'FashionNova India', title: 'CEO', industry: 'Fashion', source: 'cold_outreach' as const, status: 'contacted' as const, score: 52, assignedTo: rep2.id, tags: ['cold', 'ecommerce'], location: 'Jaipur', country: 'India' },
    { firstName: 'Harish', lastName: 'Kumar', email: 'harish@foodtech.in', company: 'FoodTech India', title: 'Co-Founder', industry: 'Food Tech', source: 'website' as const, status: 'contacted' as const, score: 58, assignedTo: rep3.id, tags: ['warm', 'startup'], location: 'Bangalore', country: 'India' },
    { firstName: 'Rekha', lastName: 'Sharma', email: 'rekha@proptech.homes', company: 'PropTech Homes', title: 'Director', industry: 'Real Estate', source: 'scraper' as const, status: 'contacted' as const, score: 55, assignedTo: rep1.id, tags: ['cold'], location: 'Mumbai', country: 'India' },
    { firstName: 'Aditya', lastName: 'Malhotra', email: 'aditya@cybersec.io', company: 'CyberSec Pro', title: 'CISO', industry: 'Technology', source: 'referral' as const, status: 'contacted' as const, score: 67, assignedTo: rep2.id, tags: ['warm', 'enterprise'], location: 'Delhi', country: 'India' },
    { firstName: 'Pradeep', lastName: 'Venkatesh', email: 'pv@automate.ai', company: 'Automate.AI', title: 'CEO', industry: 'Technology', source: 'linkedin' as const, status: 'contacted' as const, score: 63, assignedTo: rep3.id, tags: ['warm', 'saas'], location: 'Hyderabad', country: 'India' },
    { firstName: 'Smita', lastName: 'Chandra', email: 'smita@wellness360.in', company: 'Wellness360', title: 'Founder', industry: 'Healthcare', source: 'cold_outreach' as const, status: 'contacted' as const, score: 49, assignedTo: rep1.id, tags: ['cold', 'startup', 'healthcare'], location: 'Pune', country: 'India' },
    { firstName: 'Gaurav', lastName: 'Tandon', email: 'gaurav@printworks.in', company: 'PrintWorks', title: 'MD', industry: 'Printing', source: 'scraper' as const, status: 'contacted' as const, score: 44, assignedTo: rep2.id, tags: ['cold'], location: 'Ludhiana', country: 'India' },
    { firstName: 'Sunil', lastName: 'Menon', email: 'sunil@smarthr.co', company: 'SmartHR', title: 'Head of Technology', industry: 'HR Tech', source: 'linkedin' as const, status: 'contacted' as const, score: 61, assignedTo: rep3.id, tags: ['warm', 'saas'], location: 'Kochi', country: 'India' },
    { firstName: 'Divya', lastName: 'Raghunathan', email: 'divya@mediabuzz.in', company: 'MediaBuzz', title: 'CEO', industry: 'Media', source: 'cold_outreach' as const, status: 'contacted' as const, score: 47, assignedTo: rep1.id, tags: ['cold'], location: 'Mumbai', country: 'India' },

    // NEW (10)
    { firstName: 'Isha', lastName: 'Pandey', email: 'isha@datastream.io', phone: '+91-9876543250', company: 'DataStream', title: 'CTO', industry: 'Technology', source: 'scraper' as const, status: 'new' as const, score: 72, assignedTo: rep3.id, tags: ['saas'], location: 'Bangalore', country: 'India' },
    { firstName: 'Mohammed', lastName: 'Ali', email: 'mali@tradeindia.biz', company: 'TradeIndia Biz', title: 'CEO', industry: 'B2B Trade', source: 'scraper' as const, status: 'new' as const, score: 55, tags: ['ecommerce'], location: 'Ahmedabad', country: 'India' },
    { firstName: 'Geeta', lastName: 'Mishra', email: 'geeta@schoolpro.edu', company: 'SchoolPro ERP', title: 'Founder', industry: 'Education', source: 'website' as const, status: 'new' as const, score: 61, tags: ['startup'], location: 'Indore', country: 'India' },
    { firstName: 'Kartik', lastName: 'Goyal', email: 'kartik@stafflink2.hr', company: 'HireWell', title: 'CEO', industry: 'HR Tech', source: 'linkedin' as const, status: 'new' as const, score: 68, tags: ['saas', 'hot'], location: 'Delhi', country: 'India' },
    { firstName: 'Farhan', lastName: 'Sheikh', email: 'farhan@quickbite.app', company: 'QuickBite', title: 'Co-Founder', industry: 'Food Tech', source: 'cold_outreach' as const, status: 'new' as const, score: 47, tags: ['startup', 'cold'], location: 'Mumbai', country: 'India' },
    { firstName: 'Bhavna', lastName: 'Jain', email: 'bhavna@beautybay.in', company: 'BeautyBay India', title: 'MD', industry: 'Beauty', source: 'referral' as const, status: 'new' as const, score: 59, tags: ['ecommerce'], location: 'Surat', country: 'India' },
    { firstName: 'Nikhil', lastName: 'Sinha', email: 'nsinha@infracore.in', company: 'InfraCore', title: 'Director', industry: 'Infrastructure', source: 'scraper' as const, status: 'new' as const, score: 53, tags: ['enterprise'], location: 'Patna', country: 'India' },
    { firstName: 'Prachi', lastName: 'More', email: 'prachi@greentech.earth', company: 'GreenTech', title: 'Founder', industry: 'CleanTech', source: 'website' as const, status: 'new' as const, score: 64, tags: ['startup', 'warm'], location: 'Bangalore', country: 'India' },
    { firstName: 'Tarun', lastName: 'Bajaj', email: 'tarun@securenet.io', company: 'SecureNet', title: 'CEO', industry: 'Cybersecurity', source: 'linkedin' as const, status: 'new' as const, score: 70, tags: ['saas', 'hot'], location: 'Hyderabad', country: 'India' },
    { firstName: 'Anita', lastName: 'Ghosh', email: 'anita@eventpro.in', company: 'EventPro India', title: 'Director', industry: 'Events', source: 'scraper' as const, status: 'new' as const, score: 44, tags: ['cold'], location: 'Kolkata', country: 'India' },

    // LOST (5)
    { firstName: 'Santosh', lastName: 'Patil', email: 'spatil@oldschool.in', company: 'OldSchool Biz', title: 'Owner', industry: 'Retail', source: 'cold_outreach' as const, status: 'lost' as const, score: 30, tags: ['cold'], location: 'Nagpur', country: 'India', notes: 'Not interested — already using a competitor.' },
    { firstName: 'Rajni', lastName: 'Choudhary', email: 'rajni@tinymart.in', company: 'TinyMart', title: 'CEO', industry: 'Retail', source: 'scraper' as const, status: 'lost' as const, score: 25, tags: ['cold'], location: 'Bhopal', country: 'India', notes: 'Budget constraint.' },
    { firstName: 'Dinesh', lastName: 'Sawant', email: 'dsawant@legacysys.com', company: 'LegacySystems', title: 'IT Head', industry: 'IT Services', source: 'website' as const, status: 'lost' as const, score: 35, tags: ['cold'], location: 'Nashik', country: 'India', notes: 'Went with a cheaper competitor.' },
    { firstName: 'Kavita', lastName: 'Pawar', email: 'kpawar@microworks.in', company: 'MicroWorks', title: 'Director', industry: 'Manufacturing', source: 'referral' as const, status: 'lost' as const, score: 28, tags: ['cold'], location: 'Kolhapur', country: 'India', notes: 'Project on hold for 6 months.' },
    { firstName: 'Uday', lastName: 'Bendre', email: 'uday@oldforge.in', company: 'OldForge', title: 'Owner', industry: 'Manufacturing', source: 'cold_outreach' as const, status: 'lost' as const, score: 22, tags: ['cold'], location: 'Aurangabad', country: 'India', notes: 'No budget — early-stage startup.' },
  ];

  const leads: any[] = [];
  for (const ld of leadsData) {
    const lead = await prisma.lead.create({ data: { ...ld, tenantId: T } });
    leads.push(lead);
  }
  console.log(`✅ ${leads.length} leads created`);

  // Spread lead createdAt across last 90 days for charts
  for (let i = 0; i < leads.length; i++) {
    const daysBack = Math.floor((i / leads.length) * 85) + 2;
    await prisma.$executeRaw`UPDATE leads SET "createdAt" = ${daysAgo(daysBack)} WHERE id = ${leads[i]!.id}`;
  }
  console.log('✅ Lead dates spread over 90 days');

  // ─── Deals ──────────────────────────────────────────────────────────────────

  const dealConfigs = [
    // closed_won
    { leadIdx: 0,  title: 'CloudNova — Annual Growth Plan', value: 35988, stage: 'closed_won', prob: 100, daysAgoN: 165 },
    { leadIdx: 1,  title: 'ShopFast — Starter Annual', value: 11988, stage: 'closed_won', prob: 100, daysAgoN: 130 },
    { leadIdx: 2,  title: 'PaySwift — Growth Plan', value: 35988, stage: 'closed_won', prob: 100, daysAgoN: 95 },
    { leadIdx: 3,  title: 'MedPlus — Enterprise Setup', value: 59988, stage: 'closed_won', prob: 100, daysAgoN: 72 },
    { leadIdx: 4,  title: 'LearnHub — Starter Plan', value: 11988, stage: 'closed_won', prob: 100, daysAgoN: 45 },
    { leadIdx: 5,  title: 'RealtyPro — Growth Plan', value: 35988, stage: 'closed_won', prob: 100, daysAgoN: 18 },
    { leadIdx: 6,  title: 'RetailMax — Growth Annual', value: 35988, stage: 'closed_won', prob: 100, daysAgoN: 60 },
    { leadIdx: 7,  title: 'AI Works — Enterprise Plan', value: 71988, stage: 'closed_won', prob: 100, daysAgoN: 30 },
    // proposal
    { leadIdx: 8,  title: 'NexusTech — Enterprise Annual', value: 71988, stage: 'proposal', prob: 80 },
    { leadIdx: 9,  title: 'FintechOne — Growth Plan', value: 35988, stage: 'proposal', prob: 75 },
    { leadIdx: 10, title: 'RetailKing — Starter Plan', value: 11988, stage: 'proposal', prob: 65 },
    { leadIdx: 11, title: 'AgriTech Farms — Basic', value: 11988, stage: 'proposal', prob: 60 },
    { leadIdx: 12, title: 'InsurePro — Growth Plan', value: 35988, stage: 'proposal', prob: 70 },
    { leadIdx: 13, title: 'LogisticX — Enterprise Plan', value: 59988, stage: 'proposal', prob: 72 },
    { leadIdx: 15, title: 'CloudBridge — Growth Plan', value: 35988, stage: 'proposal', prob: 82 },
    // negotiation
    { leadIdx: 14, title: 'BuildTech — Custom Plan', value: 47988, stage: 'negotiation', prob: 55 },
    // discovery
    { leadIdx: 16, title: 'SaaSPro — Initial Scoping', value: 23988, stage: 'discovery', prob: 40 },
    { leadIdx: 17, title: 'HealthTech — Discovery Call', value: 35988, stage: 'discovery', prob: 35 },
    { leadIdx: 19, title: 'EduFirst — Exploration', value: 11988, stage: 'discovery', prob: 30 },
    { leadIdx: 24, title: 'StaffLink — HR CRM Fit', value: 23988, stage: 'discovery', prob: 38 },
    // closed_lost
    { leadIdx: 46, title: 'OldSchool Biz — Basic', value: 11988, stage: 'closed_lost', prob: 0, daysAgoN: 40 },
    { leadIdx: 47, title: 'TinyMart — Starter', value: 11988, stage: 'closed_lost', prob: 0, daysAgoN: 25 },
    { leadIdx: 49, title: 'MicroWorks — Basic', value: 11988, stage: 'closed_lost', prob: 0, daysAgoN: 55 },
  ];

  const deals: any[] = [];
  for (const dc of dealConfigs) {
    const lead = leads[dc.leadIdx];
    if (!lead) continue;
    const deal = await prisma.deal.create({
      data: {
        tenantId: T,
        leadId: lead.id,
        title: dc.title,
        value: dc.value,
        currency: 'INR',
        stage: dc.stage as any,
        probability: dc.prob,
        assignedTo: lead.assignedTo ?? rep1.id,
        ...(dc.stage === 'proposal' || dc.stage === 'negotiation' ? { expectedCloseDate: daysFromNow(randInt(10, 45)) } : {}),
      },
    });
    deals.push({ ...deal, daysAgoN: dc.daysAgoN });
  }

  for (const deal of deals) {
    if (deal.stage === 'closed_won' || deal.stage === 'closed_lost') {
      const d = daysAgo(deal.daysAgoN ?? 30);
      await prisma.$executeRaw`UPDATE deals SET "updatedAt" = ${d}, "createdAt" = ${d} WHERE id = ${deal.id}`;
    }
  }
  console.log(`✅ ${deals.length} deals created`);

  // ─── Activities ──────────────────────────────────────────────────────────────

  const activityTemplates = [
    { type: 'email_sent', subjects: ['Sent intro email', 'Followed up on proposal', 'Sent case study', 'Checking in after demo', 'Shared pricing deck', 'Sent trial activation link', 'Forwarded customer testimonial'] },
    { type: 'call_made', subjects: ['Discovery call — 30 min', 'Qualification call', 'Demo call completed', 'Follow-up call', 'Negotiation call', 'Pricing discussion — 20 min', 'Technical deep-dive call'] },
    { type: 'note', subjects: ['Lead is very interested', 'Budget confirmed for Q2', 'Decision in 2 weeks', 'Needs approval from board', 'Competitive situation — also evaluating HubSpot', 'Champion identified inside org', 'Requested custom integration quote', 'Team of 8 reps to onboard', 'Wants enterprise SLA'] },
    { type: 'meeting', subjects: ['Product demo — 45 min', 'Executive business review', 'Technical deep-dive', 'Contract review meeting', 'Stakeholder alignment meeting', 'Pilot kick-off call'] },
    { type: 'email_received', subjects: ['Replied — wants pricing', 'Sent questions about integration', 'Positive reply — wants to proceed', 'Asked for references', 'Requested custom proposal', 'Confirmed demo time'] },
  ];

  let activityCount = 0;
  for (const lead of leads) {
    const numActivities = lead.status === 'new' ? 1 : lead.status === 'contacted' ? 2 : lead.status === 'lost' ? 2 : 4 + randInt(0, 4);
    for (let i = 0; i < numActivities; i++) {
      const tmpl = rand(activityTemplates);
      const daysBack = randInt(1, 80);
      const activity = await prisma.activity.create({
        data: {
          tenantId: T,
          leadId: lead.id,
          userId: lead.assignedTo ?? rand(users).id,
          type: tmpl.type as any,
          subject: rand(tmpl.subjects),
          body: tmpl.type === 'note' ? `Noted on day ${daysBack} — follow-up scheduled.` : null,
          duration: tmpl.type.includes('call') || tmpl.type === 'meeting' ? randInt(15, 60) : null,
        },
      });
      await prisma.$executeRaw`UPDATE activities SET "createdAt" = ${daysAgo(daysBack)} WHERE id = ${activity.id}`;
      activityCount++;
    }
  }
  console.log(`✅ ${activityCount} activities created`);

  // ─── Tasks ───────────────────────────────────────────────────────────────────

  const taskTemplates = [
    'Send proposal document',
    'Follow up on demo',
    'Schedule technical call',
    'Send case study',
    'Check in on decision timeline',
    'Prepare custom pricing',
    'Set up trial account',
    'Send integration guide',
    'Request intro to decision maker',
    'Send contract for signature',
    'Review onboarding checklist',
    'Confirm budget approval',
    'Share competitor comparison doc',
    'Schedule executive call',
  ];

  const taskLeads = leads.filter(l => !['new', 'lost'].includes(l.status));
  let taskCount = 0;
  for (const lead of taskLeads) {
    const numTasks = randInt(1, 4);
    for (let i = 0; i < numTasks; i++) {
      const isCompleted = Math.random() > 0.55;
      const isOverdue = !isCompleted && Math.random() > 0.65;
      const dueDate = isOverdue ? daysAgo(randInt(1, 10)) : daysFromNow(randInt(1, 14));
      await prisma.task.create({
        data: {
          tenantId: T,
          leadId: lead.id,
          userId: lead.assignedTo ?? rand(users).id,
          title: rand(taskTemplates),
          priority: rand(['low', 'medium', 'medium', 'high'] as const),
          dueDate,
          isCompleted,
          completedAt: isCompleted ? daysAgo(randInt(1, 5)) : null,
        },
      });
      taskCount++;
    }
  }
  // Tasks due today
  for (let i = 0; i < 5; i++) {
    const lead = rand(taskLeads);
    const today = new Date(); today.setHours(23, 59, 59, 0);
    await prisma.task.create({
      data: {
        tenantId: T, leadId: lead.id, userId: rand(users).id,
        title: rand(['Call to confirm proposal', 'Send final pricing', 'Demo follow-up today', 'Contract review today', 'Urgent: respond to RFP']),
        priority: 'high', dueDate: today, isCompleted: false,
      },
    });
    taskCount++;
  }
  console.log(`✅ ${taskCount} tasks created`);

  // ─── Email Logs ──────────────────────────────────────────────────────────────

  const engagedLeads = leads.filter(l => ['proposal', 'qualified', 'won', 'contacted', 'negotiation'].includes(l.status));
  let emailCount = 0;

  for (const lead of engagedLeads) {
    const numEmails = randInt(3, 8);
    for (let i = 0; i < numEmails; i++) {
      const daysBack = randInt(2, 75);
      const openHour = rand([9, 9, 10, 10, 11, 14, 14, 15, 16]);
      const opened = Math.random() > 0.3;
      const clicked = opened && Math.random() > 0.5;
      const openedAt = opened ? (() => { const d = daysAgo(daysBack); d.setHours(openHour, randInt(0, 59), 0); return d; })() : undefined;
      const clickedAt = clicked && openedAt ? (() => { const d = new Date(openedAt); d.setMinutes(d.getMinutes() + randInt(1, 10)); return d; })() : undefined;

      const log = await prisma.emailLog.create({
        data: {
          tenantId: T,
          leadId: lead.id,
          userId: lead.assignedTo ?? rep1.id,
          templateId: templates[randInt(0, 5)]!.id,
          subject: rand(['Quick question about {{company}}', 'Following up on our demo', 'Your proposal is ready', 'Checking in, {{firstName}}', 'Case study you might like', 'Your trial is live!']).replace('{{company}}', lead.company ?? '').replace('{{firstName}}', lead.firstName),
          toEmail: lead.email ?? `${lead.firstName.toLowerCase()}@example.com`,
          status: 'sent',
          sentAt: daysAgo(daysBack),
          openedAt: openedAt ?? null,
          clickedAt: clickedAt ?? null,
        },
      });
      await prisma.$executeRaw`UPDATE email_logs SET "createdAt" = ${daysAgo(daysBack)}, "sentAt" = ${daysAgo(daysBack)} WHERE id = ${log.id}`;
      emailCount++;
    }
  }
  console.log(`✅ ${emailCount} email logs created`);

  // ─── Sequences ───────────────────────────────────────────────────────────────

  const seq1 = await prisma.sequence.create({
    data: {
      tenantId: T,
      name: '5-Day SaaS Outreach',
      isActive: true,
      steps: [
        { id: 's1', type: 'email', subject: 'Quick question about {{company}}', body: 'Hi {{firstName}},\n\nI noticed {{company}} is scaling rapidly — congrats!\n\nI help SaaS companies close more deals with less manual effort. Worth a 15-min chat?\n\nBest,\nRahul', templateId: templates[0]!.id },
        { id: 's2', type: 'wait', days: 2 },
        { id: 's3', type: 'email', subject: 'Re: Quick question about {{company}}', body: 'Hi {{firstName}},\n\nJust bumping this in case it got buried. Would love to show you what we\'ve built.\n\nBest,\nRahul' },
        { id: 's4', type: 'wait', days: 3 },
        { id: 's5', type: 'email', subject: 'Last touch — {{company}}', body: 'Hi {{firstName}},\n\nI\'ll keep this brief — if there\'s any interest, I\'m here.\n\nBest,\nRahul' },
      ] as any,
    },
  });

  const seq2 = await prisma.sequence.create({
    data: {
      tenantId: T,
      name: 'Post-Demo Follow-up',
      isActive: true,
      steps: [
        { id: 'p1', type: 'email', subject: 'Thoughts on the demo, {{firstName}}?', body: 'Hi {{firstName}},\n\nThank you for your time today! Hope the demo was useful.\n\nBest,\nRahul', templateId: templates[1]!.id },
        { id: 'p2', type: 'wait', days: 2 },
        { id: 'p3', type: 'email', subject: 'Proposal ready for {{company}}', body: 'Hi {{firstName}},\n\nI\'ve put together a proposal tailored for {{company}}. Mind if I share it?\n\nBest,\nRahul' },
        { id: 'p4', type: 'wait', days: 4 },
        { id: 'p5', type: 'email', subject: 'Quick check-in — {{company}}', body: 'Hi {{firstName}},\n\nJust checking in on the proposal. Any questions I can answer?\n\nBest,\nRahul' },
      ] as any,
    },
  });

  const seq3 = await prisma.sequence.create({
    data: {
      tenantId: T,
      name: 'Re-engagement — 30-Day Dormant',
      isActive: true,
      steps: [
        { id: 'r1', type: 'email', subject: 'Still thinking about it, {{firstName}}?', body: 'Hi {{firstName}},\n\nIt\'s been a while — things get busy, I know.\n\nWe\'ve shipped a bunch of new features since we last spoke. Would a fresh 15-min demo be worth your time?\n\nBest,\nRahul', templateId: templates[2]!.id },
        { id: 'r2', type: 'wait', days: 5 },
        { id: 'r3', type: 'email', subject: 'One more thing, {{firstName}}', body: 'Hi {{firstName}},\n\nSharing a quick case study from a company similar to {{company}} — they closed 40% more deals in Q1.\n\nHappy to share the full story if useful.\n\nBest,\nRahul', templateId: templates[5]!.id },
      ] as any,
    },
  });

  // Enroll leads in sequences
  const newLeads = leads.filter(l => l.status === 'new' || l.status === 'contacted');
  for (const lead of newLeads.slice(0, 7)) {
    await prisma.sequenceEnrollment.create({
      data: {
        tenantId: T,
        sequenceId: seq1.id,
        leadId: lead.id,
        userId: lead.assignedTo ?? rep1.id,
        currentStep: randInt(0, 2),
        status: 'active',
        nextRunAt: daysFromNow(randInt(1, 4)),
      },
    });
  }
  const qualLeads = leads.filter(l => l.status === 'qualified');
  for (const lead of qualLeads.slice(0, 4)) {
    await prisma.sequenceEnrollment.create({
      data: {
        tenantId: T,
        sequenceId: seq2.id,
        leadId: lead.id,
        userId: lead.assignedTo ?? rep1.id,
        currentStep: randInt(0, 3),
        status: 'active',
        nextRunAt: daysFromNow(randInt(1, 3)),
      },
    });
  }
  console.log('✅ 3 sequences created with enrollments');

  // ─── Workflows ────────────────────────────────────────────────────────────────

  const wf1 = await prisma.workflow.create({
    data: {
      tenantId: T,
      name: 'New Lead → Auto Task + Email',
      isActive: true,
      nodes: [
        { id: 'n1', type: 'trigger', data: { label: 'Lead Created', nodeType: 'lead.created', config: {} }, position: { x: 250, y: 50 } },
        { id: 'n2', type: 'action', data: { label: 'Create Task', nodeType: 'create_task', config: { title: 'Initial outreach call', daysFromNow: 1, priority: 'high' } }, position: { x: 250, y: 180 } },
        { id: 'n3', type: 'action', data: { label: 'Send Email', nodeType: 'send_email', config: { templateId: templates[0]!.id } }, position: { x: 250, y: 310 } },
      ] as any,
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }, { id: 'e2', source: 'n2', target: 'n3' }] as any,
    },
  });

  const wf2 = await prisma.workflow.create({
    data: {
      tenantId: T,
      name: 'Email Opened → Tag Hot + Task',
      isActive: true,
      nodes: [
        { id: 'w1', type: 'trigger', data: { label: 'Email Opened', nodeType: 'email.opened', config: {} }, position: { x: 250, y: 50 } },
        { id: 'w2', type: 'action', data: { label: 'Add Tag', nodeType: 'add_tag', config: { tag: 'hot' } }, position: { x: 250, y: 180 } },
        { id: 'w3', type: 'action', data: { label: 'Create Task', nodeType: 'create_task', config: { title: 'Hot lead — follow up now!', daysFromNow: 0, priority: 'high' } }, position: { x: 250, y: 310 } },
      ] as any,
      edges: [{ id: 'f1', source: 'w1', target: 'w2' }, { id: 'f2', source: 'w2', target: 'w3' }] as any,
    },
  });

  const wf3 = await prisma.workflow.create({
    data: {
      tenantId: T,
      name: 'Deal Won → Welcome Email',
      isActive: true,
      nodes: [
        { id: 'x1', type: 'trigger', data: { label: 'Deal Won', nodeType: 'deal.won', config: {} }, position: { x: 250, y: 50 } },
        { id: 'x2', type: 'action', data: { label: 'Send Welcome Email', nodeType: 'send_email', config: { templateId: templates[4]!.id } }, position: { x: 250, y: 180 } },
        { id: 'x3', type: 'action', data: { label: 'Create Onboarding Task', nodeType: 'create_task', config: { title: 'Schedule onboarding call', daysFromNow: 1, priority: 'high' } }, position: { x: 250, y: 310 } },
      ] as any,
      edges: [{ id: 'g1', source: 'x1', target: 'x2' }, { id: 'g2', source: 'x2', target: 'x3' }] as any,
    },
  });
  console.log('✅ 3 workflows created');

  // ─── Workflow Executions ──────────────────────────────────────────────────────

  const allWorkflows = [wf1, wf2, wf3];
  let execCount = 0;
  for (const wf of allWorkflows) {
    const numExecs = randInt(6, 14);
    for (let i = 0; i < numExecs; i++) {
      const daysBack = randInt(1, 60);
      const triggerLead = rand(leads);
      const completed = Math.random() > 0.1;
      const startedAt = daysAgo(daysBack);
      const completedAt = completed ? new Date(startedAt.getTime() + randInt(500, 5000)) : null;
      await prisma.workflowExecution.create({
        data: {
          workflowId: wf.id,
          tenantId: T,
          leadId: triggerLead.id,
          trigger: wf.name.includes('Lead') ? 'lead.created' : wf.name.includes('Email') ? 'email.opened' : 'deal.won',
          status: completed ? 'completed' : 'failed',
          log: (completed
            ? [{ step: 'trigger', status: 'ok', ts: startedAt.toISOString() }, { step: 'action_1', status: 'ok', ts: completedAt?.toISOString() }]
            : [{ step: 'trigger', status: 'ok' }, { step: 'action_1', status: 'error', message: 'Transient timeout — will retry.' }]
          ) as any,
          startedAt,
          completedAt,
        },
      });
      execCount++;
    }
  }
  console.log(`✅ ${execCount} workflow executions created`);

  // ─── Contacts ─────────────────────────────────────────────────────────────────

  const contactableLeads = leads.filter(l => ['won', 'proposal', 'negotiation', 'qualified'].includes(l.status));
  const contactFirstNames = ['Arun', 'Divya', 'Rohit', 'Sneha', 'Vijay', 'Pallavi', 'Sanjay', 'Meghna', 'Aryan', 'Shivangi', 'Tarun', 'Keerthi'];
  const contactLastNames = ['Kumar', 'Sharma', 'Patel', 'Singh', 'Verma', 'Gupta', 'Mehta', 'Joshi', 'Shah', 'Nair', 'Menon', 'Pillai'];
  const contactTitles = ['VP Finance', 'Head of IT', 'Product Manager', 'Operations Lead', 'CFO', 'Technical Lead', 'Business Analyst', 'VP Engineering', 'Head of Sales', 'Finance Controller'];
  let contactCount = 0;

  for (const lead of contactableLeads) {
    const numContacts = lead.status === 'won' ? randInt(1, 3) : randInt(1, 2);
    for (let i = 0; i < numContacts; i++) {
      const fn = rand(contactFirstNames);
      const ln = rand(contactLastNames);
      const domain = lead.company?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? 'company';
      await prisma.contact.create({
        data: {
          tenantId: T,
          leadId: lead.id,
          firstName: fn,
          lastName: ln,
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}@${domain}.com`,
          title: rand(contactTitles),
          isPrimary: i === 0,
          phone: `+91-98765${randInt(10000, 99999)}`,
        },
      });
      contactCount++;
    }
  }
  console.log(`✅ ${contactCount} contacts created`);

  // ─── Companies ────────────────────────────────────────────────────────────────

  const companyData = [
    { name: 'CloudNova', domain: 'cloudnova.in', industry: 'Technology', size: '51-200', revenue: '₹2-5 Cr', location: 'Bangalore', techStack: ['React', 'AWS', 'Node.js', 'PostgreSQL'] },
    { name: 'ShopFast', domain: 'shopfast.io', industry: 'E-Commerce', size: '11-50', revenue: '₹1-2 Cr', location: 'Mumbai', techStack: ['Shopify', 'React', 'Redis'] },
    { name: 'PaySwift', domain: 'payswift.com', industry: 'Fintech', size: '51-200', revenue: '₹10-20 Cr', location: 'Hyderabad', techStack: ['Node.js', 'Stripe', 'AWS', 'Kubernetes'] },
    { name: 'NexusTech', domain: 'nexustech.io', industry: 'Technology', size: '201-500', revenue: '₹20-50 Cr', location: 'Bangalore', techStack: ['React', 'Python', 'GCP', 'Docker'] },
    { name: 'FintechOne', domain: 'fintechone.com', industry: 'Fintech', size: '51-200', revenue: '₹5-10 Cr', location: 'Mumbai', techStack: ['Angular', 'Java', 'AWS', 'Stripe'] },
    { name: 'SaaSPro', domain: 'saaspro.io', industry: 'Technology', size: '11-50', revenue: '₹50L-1 Cr', location: 'Bangalore', techStack: ['React', 'Node.js', 'Vercel'] },
    { name: 'MedPlus Health', domain: 'medplus.health', industry: 'Healthcare', size: '201-500', revenue: '₹50-100 Cr', location: 'Chennai', techStack: ['React Native', 'Django', 'AWS'] },
    { name: 'LearnHub', domain: 'learnhub.edu', industry: 'Education', size: '11-50', revenue: '₹1-2 Cr', location: 'Pune', techStack: ['React', 'Node.js', 'Zoom SDK'] },
    { name: 'InsurePro', domain: 'insurepro.in', industry: 'Insurance', size: '201-500', revenue: '₹20-50 Cr', location: 'Pune', techStack: ['Java', 'Oracle', 'AWS'] },
    { name: 'LogisticX', domain: 'logisticx.com', industry: 'Logistics', size: '51-200', revenue: '₹5-10 Cr', location: 'Mumbai', techStack: ['React', 'Python', 'GCP', 'Maps API'] },
    { name: 'HealthTech Solutions', domain: 'healthtech.care', industry: 'Healthcare', size: '51-200', revenue: '₹2-5 Cr', location: 'Delhi', techStack: ['React', 'Node.js', 'MongoDB'] },
    { name: 'DataStream', domain: 'datastream.io', industry: 'Technology', size: '11-50', revenue: '₹50L-1 Cr', location: 'Bangalore', techStack: ['Python', 'Apache Kafka', 'Spark', 'AWS'] },
    { name: 'GrowthCo', domain: 'growthco.in', industry: 'Marketing', size: '11-50', revenue: '₹50L-1 Cr', location: 'Chennai', techStack: ['HubSpot', 'React', 'Python'] },
    { name: 'RealtyPro', domain: 'realtypro.in', industry: 'Real Estate', size: '51-200', revenue: '₹10-20 Cr', location: 'Delhi', techStack: ['React', 'Node.js', 'MongoDB', 'AWS'] },
    { name: 'RetailMax', domain: 'retailmax.in', industry: 'Retail', size: '51-200', revenue: '₹5-10 Cr', location: 'Delhi', techStack: ['Shopify', 'React', 'AWS'] },
    { name: 'AI Works', domain: 'aiworks.io', industry: 'Technology', size: '51-200', revenue: '₹5-10 Cr', location: 'Bangalore', techStack: ['Python', 'PyTorch', 'AWS', 'React'] },
    { name: 'CloudBridge', domain: 'cloudbridge.io', industry: 'Technology', size: '51-200', revenue: '₹2-5 Cr', location: 'Bangalore', techStack: ['React', 'Node.js', 'AWS', 'Terraform'] },
    { name: 'StaffLink', domain: 'stafflink.hr', industry: 'HR Tech', size: '11-50', revenue: '₹1-2 Cr', location: 'Delhi', techStack: ['React', 'Ruby on Rails', 'PostgreSQL'] },
  ];

  for (const co of companyData) {
    await prisma.company.create({ data: { ...co, tenantId: T, website: `https://${co.domain}` } });
  }
  console.log(`✅ ${companyData.length} companies created`);

  // ─── Quotes ────────────────────────────────────────────────────────────────────

  const quoteLeads = leads.filter(l => ['won', 'proposal', 'negotiation'].includes(l.status));
  let quoteCount = 0;

  const planItems = {
    starter: [
      { name: 'BD CRM Starter Plan (Annual)', qty: 1, unitPrice: 11988, total: 11988 },
      { name: 'Onboarding & Setup', qty: 1, unitPrice: 0, total: 0 },
    ],
    growth: [
      { name: 'BD CRM Growth Plan (Annual)', qty: 1, unitPrice: 35988, total: 35988 },
      { name: 'Onboarding & Data Migration', qty: 1, unitPrice: 0, total: 0 },
      { name: 'Priority Email Support (12 months)', qty: 12, unitPrice: 0, total: 0 },
    ],
    enterprise: [
      { name: 'BD CRM Enterprise Plan (Annual)', qty: 1, unitPrice: 59988, total: 59988 },
      { name: 'Dedicated Onboarding Manager', qty: 1, unitPrice: 4999, total: 4999 },
      { name: 'Custom Integrations', qty: 2, unitPrice: 9999, total: 19998 },
      { name: 'SLA Support (12 months)', qty: 12, unitPrice: 0, total: 0 },
    ],
  };

  for (const lead of quoteLeads) {
    const planType = (lead.score ?? 0) > 85 ? 'enterprise' : (lead.score ?? 0) > 70 ? 'growth' : 'starter';
    const items = planItems[planType as keyof typeof planItems];
    const subtotal = items.reduce((s, i) => s + i.total, 0);
    const taxRate = 18;
    const total = subtotal * 1.18;
    const quoteStatus = lead.status === 'won' ? 'signed' : lead.status === 'negotiation' ? 'viewed' : Math.random() > 0.35 ? 'sent' : 'draft';
    const sentAt = quoteStatus !== 'draft' ? daysAgo(randInt(2, 25)) : null;

    await prisma.quote.create({
      data: {
        tenantId: T,
        leadId: lead.id,
        title: `${lead.company ?? lead.firstName} — ${planType.charAt(0).toUpperCase() + planType.slice(1)} Plan`,
        items: items as any,
        subtotal,
        taxRate,
        total,
        currency: 'INR',
        status: quoteStatus,
        notes: quoteStatus === 'signed' ? 'Signed and confirmed. Onboarding scheduled.' : quoteStatus === 'viewed' ? 'Client has opened the quote — awaiting decision.' : 'Proposal under internal review.',
        sentAt,
      },
    });
    quoteCount++;
  }
  console.log(`✅ ${quoteCount} quotes created`);

  // ─── Signatures ────────────────────────────────────────────────────────────────

  const wonLeadsForSig = leads.filter(l => l.status === 'won');
  let sigCount = 0;

  for (const lead of wonLeadsForSig) {
    const signedAt = daysAgo(randInt(5, 80));
    const sentAt = new Date(signedAt.getTime() - randInt(2, 7) * 86400000);
    const viewedAt = new Date(sentAt.getTime() + randInt(2, 24) * 3600000);
    await prisma.signature.create({
      data: {
        tenantId: T,
        leadId: lead.id,
        title: `Service Agreement — ${lead.company ?? lead.firstName}`,
        signerName: `${lead.firstName} ${lead.lastName}`,
        signerEmail: lead.email ?? `${lead.firstName.toLowerCase()}@example.com`,
        status: 'signed',
        signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        sentAt,
        viewedAt,
        signedAt,
        ipAddress: `103.${randInt(1, 254)}.${randInt(1, 254)}.${randInt(1, 254)}`,
      },
    });
    sigCount++;
  }

  // Pending signatures for proposal leads
  const proposalLeadsForSig = leads.filter(l => l.status === 'proposal').slice(0, 4);
  for (const lead of proposalLeadsForSig) {
    const sentAt = daysAgo(randInt(2, 12));
    const viewed = Math.random() > 0.4;
    await prisma.signature.create({
      data: {
        tenantId: T,
        leadId: lead.id,
        title: `Service Agreement — ${lead.company ?? lead.firstName}`,
        signerName: `${lead.firstName} ${lead.lastName}`,
        signerEmail: lead.email ?? `${lead.firstName.toLowerCase()}@example.com`,
        status: viewed ? 'viewed' : 'sent',
        sentAt,
        viewedAt: viewed ? new Date(sentAt.getTime() + randInt(1, 48) * 3600000) : null,
      },
    });
    sigCount++;
  }
  console.log(`✅ ${sigCount} signatures created`);

  // ─── Scraper Jobs ─────────────────────────────────────────────────────────────

  const scraperJobData = [
    { type: 'linkedin_search', params: { query: 'SaaS CEO India', location: 'Bangalore', count: 50 }, status: 'completed', totalFound: 48, imported: 42, daysBack: 12 },
    { type: 'website_scrape', params: { url: 'https://www.indiamart.com/impcat/software.html', pages: 3 }, status: 'completed', totalFound: 35, imported: 29, daysBack: 22 },
    { type: 'linkedin_search', params: { query: 'CTO Fintech Mumbai', location: 'Mumbai', count: 30 }, status: 'completed', totalFound: 27, imported: 24, daysBack: 35 },
    { type: 'linkedin_search', params: { query: 'Founder Healthcare Bangalore', location: 'Hyderabad', count: 25 }, status: 'failed', totalFound: 0, imported: 0, error: 'Rate limit exceeded — retry after 24h', daysBack: 8 },
    { type: 'website_scrape', params: { url: 'https://clutch.co/agencies/digital-marketing/india', pages: 2 }, status: 'completed', totalFound: 22, imported: 18, daysBack: 45 },
    { type: 'linkedin_search', params: { query: 'VP Sales Technology Delhi', location: 'Delhi', count: 40 }, status: 'completed', totalFound: 38, imported: 35, daysBack: 5 },
  ];

  for (const job of scraperJobData) {
    const completedAt = job.status === 'completed' ? daysAgo(job.daysBack - 1) : null;
    const sj = await prisma.scraperJob.create({
      data: {
        tenantId: T,
        type: job.type,
        params: job.params as any,
        status: job.status,
        totalFound: job.totalFound,
        imported: job.imported,
        error: (job as any).error ?? null,
        completedAt,
      },
    });
    await prisma.$executeRaw`UPDATE scraper_jobs SET "createdAt" = ${daysAgo(job.daysBack)} WHERE id = ${sj.id}`;
  }
  console.log(`✅ ${scraperJobData.length} scraper jobs created`);

  // ─── Custom Fields ────────────────────────────────────────────────────────────

  const fieldDefs = await Promise.all([
    prisma.customFieldDef.create({ data: { tenantId: T, name: 'annual_revenue', label: 'Annual Revenue (₹)', type: 'select', options: ['< 50L', '50L - 1 Cr', '1-5 Cr', '5-20 Cr', '20-100 Cr', '100 Cr+'], order: 1 } }),
    prisma.customFieldDef.create({ data: { tenantId: T, name: 'decision_timeline', label: 'Decision Timeline', type: 'select', options: ['This month', 'Next month', 'Next quarter', 'No timeline'], order: 2 } }),
    prisma.customFieldDef.create({ data: { tenantId: T, name: 'competitor', label: 'Current CRM / Competitor', type: 'text', order: 3 } }),
    prisma.customFieldDef.create({ data: { tenantId: T, name: 'sales_team_size', label: 'Sales Team Size', type: 'select', options: ['1-3', '4-10', '11-25', '25+'], order: 4 } }),
  ]);

  const revenues = ['< 50L', '50L - 1 Cr', '1-5 Cr', '5-20 Cr', '20-100 Cr', '100 Cr+'];
  const timelines = ['This month', 'Next month', 'Next quarter', 'No timeline'];
  const competitors = ['HubSpot', 'Salesforce', 'Pipedrive', 'Zoho CRM', 'Freshsales', 'Excel/Sheets', 'None'];
  const teamSizes = ['1-3', '4-10', '11-25', '25+'];

  const cfLeads = leads.filter(l => ['won', 'proposal', 'qualified', 'negotiation'].includes(l.status));
  let cfCount = 0;
  for (const lead of cfLeads) {
    for (const field of fieldDefs) {
      if (Math.random() > 0.15) {
        let value: string;
        if (field.name === 'annual_revenue') value = rand(revenues);
        else if (field.name === 'decision_timeline') value = lead.status === 'won' ? 'This month' : rand(timelines);
        else if (field.name === 'competitor') value = rand(competitors);
        else value = rand(teamSizes);
        await prisma.customFieldValue.create({ data: { tenantId: T, leadId: lead.id, fieldId: field.id, value } });
        cfCount++;
      }
    }
  }
  console.log(`✅ ${cfCount} custom field values created`);

  // ─── EPC Records ─────────────────────────────────────────────────────────────

  const epcData = [
    { postcode: 'SW1A 1AA', address: '10 Downing Street', town: 'London', county: 'Greater London', currentEnergyRating: 'D', currentEnergyScore: 62, potentialEnergyRating: 'B', potentialEnergyScore: 82, propertyType: 'Semi-Detached', builtForm: 'End-Terrace', totalFloorArea: 145.5, renewalStatus: 'PENDING' },
    { postcode: 'EC1A 1BB', address: '1 Tech Hub Lane', town: 'London', county: 'Greater London', currentEnergyRating: 'E', currentEnergyScore: 45, potentialEnergyRating: 'C', potentialEnergyScore: 74, propertyType: 'Flat', builtForm: 'Mid-Floor Flat', totalFloorArea: 68.2, renewalStatus: 'IN_PROGRESS' },
    { postcode: 'M1 1AE', address: '5 Northern Quarter', town: 'Manchester', county: 'Greater Manchester', currentEnergyRating: 'C', currentEnergyScore: 71, potentialEnergyRating: 'B', potentialEnergyScore: 85, propertyType: 'Terraced', builtForm: 'Mid-Terrace', totalFloorArea: 92.0, renewalStatus: 'NOT_STARTED' },
    { postcode: 'B1 1BB', address: '12 Bull Ring Road', town: 'Birmingham', county: 'West Midlands', currentEnergyRating: 'F', currentEnergyScore: 33, potentialEnergyRating: 'C', potentialEnergyScore: 70, propertyType: 'Detached', builtForm: 'Detached', totalFloorArea: 210.0, renewalStatus: 'PENDING' },
    { postcode: 'LS1 1BA', address: '7 City Centre Way', town: 'Leeds', county: 'West Yorkshire', currentEnergyRating: 'D', currentEnergyScore: 58, potentialEnergyRating: 'C', potentialEnergyScore: 77, propertyType: 'Semi-Detached', builtForm: 'Semi-Detached', totalFloorArea: 115.5, renewalStatus: 'NOT_STARTED' },
    { postcode: 'E1 6RF', address: '34 Whitechapel High St', town: 'London', county: 'Greater London', currentEnergyRating: 'G', currentEnergyScore: 21, potentialEnergyRating: 'D', potentialEnergyScore: 62, propertyType: 'Flat', builtForm: 'Ground Floor Flat', totalFloorArea: 55.0, renewalStatus: 'PENDING' },
    { postcode: 'BS1 4DJ', address: '23 Harbourside', town: 'Bristol', county: 'Avon', currentEnergyRating: 'B', currentEnergyScore: 80, potentialEnergyRating: 'A', potentialEnergyScore: 92, propertyType: 'Flat', builtForm: 'Top Floor Flat', totalFloorArea: 72.5, renewalStatus: 'COMPLETED' },
    { postcode: 'EH1 1YZ', address: '5 Royal Mile', town: 'Edinburgh', county: 'Midlothian', currentEnergyRating: 'E', currentEnergyScore: 41, potentialEnergyRating: 'C', potentialEnergyScore: 73, propertyType: 'Terraced', builtForm: 'End-Terrace', totalFloorArea: 88.0, renewalStatus: 'IN_PROGRESS' },
    { postcode: 'CF10 1EP', address: '8 Cardiff Bay Road', town: 'Cardiff', county: 'South Glamorgan', currentEnergyRating: 'D', currentEnergyScore: 60, potentialEnergyRating: 'B', potentialEnergyScore: 84, propertyType: 'Semi-Detached', builtForm: 'Semi-Detached', totalFloorArea: 128.0, renewalStatus: 'NOT_STARTED' },
    { postcode: 'NE1 1EE', address: '18 Quayside', town: 'Newcastle', county: 'Tyne and Wear', currentEnergyRating: 'C', currentEnergyScore: 69, potentialEnergyRating: 'B', potentialEnergyScore: 86, propertyType: 'Detached', builtForm: 'Detached', totalFloorArea: 175.0, renewalStatus: 'PENDING' },
    { postcode: 'OX1 1BP', address: '12 High Street', town: 'Oxford', county: 'Oxfordshire', currentEnergyRating: 'D', currentEnergyScore: 55, potentialEnergyRating: 'C', potentialEnergyScore: 76, propertyType: 'Terraced', builtForm: 'Mid-Terrace', totalFloorArea: 98.0, renewalStatus: 'NOT_STARTED' },
    { postcode: 'CB1 1PT', address: '3 Market Square', town: 'Cambridge', county: 'Cambridgeshire', currentEnergyRating: 'C', currentEnergyScore: 74, potentialEnergyRating: 'B', potentialEnergyScore: 88, propertyType: 'Semi-Detached', builtForm: 'Semi-Detached', totalFloorArea: 105.0, renewalStatus: 'NOT_STARTED' },
  ];

  const assessors = ['J. Smith & Partners', 'EPC Assessors Ltd', 'Green Survey Co', 'BuildCheck UK', 'HomeCert Ltd'];
  let epcCount = 0;
  for (const epc of epcData) {
    const certDate = daysAgo(randInt(100, 900));
    const validUntil = new Date(certDate.getTime() + 10 * 365 * 86400000);
    await prisma.epcRecord.create({
      data: {
        tenantId: T,
        createdById: admin.id,
        ...epc,
        status: 'FOUND',
        assessorName: rand(assessors),
        assessorEmail: 'assessor@epcassessors.co.uk',
        assessorTelephone: '0800-123-4567',
        accreditationScheme: rand(['Stroma', 'NHER', 'BRE', 'Elmhurst']),
        assessmentType: 'RdSAP',
        assessmentDate: certDate,
        certificateDate: certDate,
        lodgementDate: certDate,
        inspectionDate: new Date(certDate.getTime() - 2 * 86400000),
        validUntil,
        lmkKey: `LMK${randInt(100000000, 999999999)}`,
        source: 'EPC_API',
      },
    });
    epcCount++;
  }

  await prisma.epcAccessGrant.upsert({
    where: { userId_scope: { userId: admin.id, scope: 'full' } },
    update: {},
    create: { tenantId: T, userId: admin.id, scope: 'full' },
  });
  console.log(`✅ ${epcCount} EPC records + access grant created`);

  // ─── Summary ──────────────────────────────────────────────────────────────────

  console.log('\n🎉 Demo seed complete!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Login credentials:');
  console.log('  Admin:   admin@demo.bdcrm.com   / Admin123!');
  console.log('  Manager: manager@demo.bdcrm.com / Manager123!');
  console.log('  Rep 1:   amit@demo.bdcrm.com    / Rep123!');
  console.log('  Rep 2:   neha@demo.bdcrm.com    / Rep123!');
  console.log('  Rep 3:   rep@demo.bdcrm.com     / Rep123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`\n  Leads: ${leads.length} | Deals: ${deals.length} | Tasks: ${taskCount}`);
  console.log(`  Activities: ${activityCount} | Emails: ${emailCount} | Templates: 7`);
  console.log(`  Contacts: ${contactCount} | Companies: ${companyData.length} | Quotes: ${quoteCount}`);
  console.log(`  Signatures: ${sigCount} | Sequences: 3 | Workflows: 3`);
  console.log(`  Workflow Executions: ${execCount} | EPC Records: ${epcCount}`);
  console.log(`  Scraper Jobs: ${scraperJobData.length} | Custom Fields: 4 defs, ${cfCount} values\n`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
