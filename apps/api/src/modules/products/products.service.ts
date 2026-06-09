import { prisma } from '@bd-crm/database';

export async function listProducts(tenantId: string, activeOnly = false) {
  return prisma.product.findMany({
    where: { tenantId, ...(activeOnly ? { isActive: true } : {}) },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  });
}

export async function getProduct(id: string, tenantId: string) {
  return prisma.product.findFirst({ where: { id, tenantId } });
}

export async function createProduct(tenantId: string, data: {
  name: string; description?: string; price: number;
  unit?: string; currency?: string; category?: string;
}) {
  return prisma.product.create({ data: { tenantId, ...data } });
}

export async function updateProduct(id: string, tenantId: string, data: Partial<{
  name: string; description: string; price: number;
  unit: string; currency: string; category: string; isActive: boolean;
}>) {
  const existing = await prisma.product.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.product.update({ where: { id }, data });
}

export async function deleteProduct(id: string, tenantId: string) {
  const existing = await prisma.product.findFirst({ where: { id, tenantId } });
  if (!existing) return false;
  await prisma.product.delete({ where: { id } });
  return true;
}
