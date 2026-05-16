import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const tenant = await prisma.tenant.upsert({
    where: { domain: 'demo.bdcrm.com' },
    update: {},
    create: {
      name: 'Demo Company',
      domain: 'demo.bdcrm.com',
      plan: 'starter',
    },
  });

  const adminPassword = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email_tenantId: { email: 'admin@demo.bdcrm.com', tenantId: tenant.id } },
    update: {},
    create: {
      email: 'admin@demo.bdcrm.com',
      password: adminPassword,
      name: 'Admin User',
      role: 'admin',
      tenantId: tenant.id,
    },
  });

  const managerPassword = await bcrypt.hash('Manager123!', 12);
  const manager = await prisma.user.upsert({
    where: { email_tenantId: { email: 'manager@demo.bdcrm.com', tenantId: tenant.id } },
    update: {},
    create: {
      email: 'manager@demo.bdcrm.com',
      password: managerPassword,
      name: 'Sales Manager',
      role: 'manager',
      tenantId: tenant.id,
    },
  });

  const repPassword = await bcrypt.hash('Rep123!', 12);
  const salesRep = await prisma.user.upsert({
    where: { email_tenantId: { email: 'rep@demo.bdcrm.com', tenantId: tenant.id } },
    update: {},
    create: {
      email: 'rep@demo.bdcrm.com',
      password: repPassword,
      name: 'Sales Rep',
      role: 'sales_rep',
      tenantId: tenant.id,
    },
  });

  const sampleLeads = [
    {
      firstName: 'Alice',
      lastName: 'Johnson',
      email: 'alice@techcorp.com',
      phone: '+1-555-0101',
      company: 'TechCorp',
      title: 'CTO',
      industry: 'Technology',
      source: 'linkedin' as const,
      status: 'qualified' as const,
      score: 85,
      assignedTo: salesRep.id,
      tags: ['hot', 'enterprise'],
      notes: 'Very interested in the enterprise plan. Follow up next week.',
      website: 'https://techcorp.com',
      country: 'US',
    },
    {
      firstName: 'Bob',
      lastName: 'Martinez',
      email: 'bob@retailco.com',
      company: 'RetailCo',
      title: 'CEO',
      industry: 'Retail',
      source: 'referral' as const,
      status: 'contacted' as const,
      score: 62,
      assignedTo: salesRep.id,
      tags: ['warm'],
      country: 'US',
    },
    {
      firstName: 'Carol',
      lastName: 'Chen',
      email: 'carol@fintech.io',
      phone: '+1-555-0103',
      company: 'FinTech IO',
      title: 'VP Sales',
      industry: 'Finance',
      source: 'website' as const,
      status: 'new' as const,
      score: 40,
      tags: ['fintech'],
      country: 'US',
    },
    {
      firstName: 'David',
      lastName: 'Wilson',
      email: 'david@healthcare.org',
      company: 'HealthCare Org',
      title: 'Director',
      industry: 'Healthcare',
      source: 'manual' as const,
      status: 'proposal' as const,
      score: 78,
      assignedTo: manager.id,
      tags: ['healthcare', 'priority'],
      country: 'UK',
    },
    {
      firstName: 'Eva',
      lastName: 'Rodriguez',
      email: 'eva@startup.co',
      company: 'Startup Co',
      title: 'Founder',
      industry: 'Technology',
      source: 'cold_outreach' as const,
      status: 'won' as const,
      score: 95,
      assignedTo: salesRep.id,
      tags: ['closed', 'startup'],
      country: 'CA',
    },
  ];

  for (const leadData of sampleLeads) {
    const lead = await prisma.lead.create({
      data: {
        ...leadData,
        tenantId: tenant.id,
      },
    });

    await prisma.activity.create({
      data: {
        tenantId: tenant.id,
        leadId: lead.id,
        userId: admin.id,
        type: 'note',
        subject: 'Lead created',
        body: `Lead ${lead.firstName} ${lead.lastName} was added to the CRM.`,
      },
    });

    if (lead.status !== 'new') {
      await prisma.deal.create({
        data: {
          tenantId: tenant.id,
          leadId: lead.id,
          title: `${lead.company} Deal`,
          value: Math.floor(Math.random() * 50000) + 5000,
          currency: 'USD',
          stage: lead.status === 'won' ? 'closed_won' : 'proposal',
          probability: lead.score,
          assignedTo: lead.assignedTo ?? admin.id,
        },
      });
    }

    await prisma.task.create({
      data: {
        tenantId: tenant.id,
        leadId: lead.id,
        userId: lead.assignedTo ?? admin.id,
        title: `Follow up with ${lead.firstName}`,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        priority: lead.score > 70 ? 'high' : 'medium',
      },
    });
  }

  const defaultTags = ['hot', 'warm', 'cold', 'enterprise', 'startup', 'priority', 'fintech', 'healthcare'];
  for (const tagName of defaultTags) {
    await prisma.tag.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: tagName } },
      update: {},
      create: { tenantId: tenant.id, name: tagName },
    });
  }

  console.log('Seed complete.');
  console.log('Demo credentials:');
  console.log('  Admin:   admin@demo.bdcrm.com / Admin123!');
  console.log('  Manager: manager@demo.bdcrm.com / Manager123!');
  console.log('  Rep:     rep@demo.bdcrm.com / Rep123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
