import { prisma } from '@bd-crm/database';

export interface FieldDef {
  id: string;
  tenantId: string;
  name: string;
  label: string;
  type: string;
  options: string[];
  isRequired: boolean;
  order: number;
  createdAt: Date;
}

export async function listFieldDefs(tenantId: string): Promise<FieldDef[]> {
  return prisma.$queryRaw<FieldDef[]>`
    SELECT id, "tenantId", name, label, type, options, "isRequired", "order", "createdAt"
    FROM custom_field_defs
    WHERE "tenantId" = ${tenantId}
    ORDER BY "order" ASC, "createdAt" ASC
  `;
}

export async function createFieldDef(tenantId: string, body: unknown) {
  const { name, label, type = 'text', options = [], isRequired = false, order = 0 } = body as any;
  if (!name?.trim() || !label?.trim()) return { error: 'Name and label are required.', status: 400 };

  const slug = name.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  try {
    const [row] = await prisma.$queryRaw<FieldDef[]>`
      INSERT INTO custom_field_defs (id, "tenantId", name, label, type, options, "isRequired", "order", "createdAt", "updatedAt")
      VALUES (gen_random_uuid()::text, ${tenantId}, ${slug}, ${label.trim()}, ${type}, ${options}::text[], ${isRequired}, ${order}, now(), now())
      RETURNING id, "tenantId", name, label, type, options, "isRequired", "order", "createdAt"
    `;
    return { data: row, status: 201 };
  } catch (err: any) {
    if (err?.code === '23505') return { error: 'A field with this name already exists.', status: 409 };
    return { error: err instanceof Error ? err.message : 'Failed to create field.', status: 500 };
  }
}

export async function updateFieldDef(tenantId: string, id: string, body: unknown) {
  const { label, type, options, isRequired, order } = body as any;
  const rows = await prisma.$queryRaw<FieldDef[]>`
    UPDATE custom_field_defs
    SET label = COALESCE(${label ?? null}, label),
        type = COALESCE(${type ?? null}, type),
        options = COALESCE(${options ? options : null}::text[], options),
        "isRequired" = COALESCE(${isRequired ?? null}, "isRequired"),
        "order" = COALESCE(${order ?? null}, "order"),
        "updatedAt" = now()
    WHERE id = ${id} AND "tenantId" = ${tenantId}
    RETURNING id, "tenantId", name, label, type, options, "isRequired", "order", "createdAt"
  `;
  if (!rows.length) return { error: 'Field not found.', status: 404 };
  return { data: rows[0] };
}

export async function deleteFieldDef(tenantId: string, id: string) {
  await prisma.$executeRaw`
    DELETE FROM custom_field_defs WHERE id = ${id} AND "tenantId" = ${tenantId}
  `;
  return { data: { success: true } };
}

export async function getLeadCustomFieldValues(tenantId: string, leadId: string) {
  const rows = await prisma.$queryRaw<{ fieldId: string; name: string; label: string; value: string | null }[]>`
    SELECT d.id AS "fieldId", d.name, d.label, v.value
    FROM custom_field_defs d
    LEFT JOIN custom_field_values v ON v."fieldId" = d.id AND v."leadId" = ${leadId}
    WHERE d."tenantId" = ${tenantId}
    ORDER BY d."order" ASC, d."createdAt" ASC
  `;
  const result: Record<string, string | null> = {};
  for (const row of rows) result[row.name] = row.value ?? null;
  return { data: { fields: rows, values: result } };
}

export async function setLeadCustomFieldValues(tenantId: string, leadId: string, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) {
    await prisma.$executeRaw`
      INSERT INTO custom_field_values (id, "tenantId", "leadId", "fieldId", value, "updatedAt")
      SELECT gen_random_uuid()::text, ${tenantId}, ${leadId}, d.id, ${value ?? ''}, now()
      FROM custom_field_defs d
      WHERE d.name = ${name} AND d."tenantId" = ${tenantId}
      ON CONFLICT ("leadId", "fieldId") DO UPDATE SET value = EXCLUDED.value, "updatedAt" = now()
    `;
  }
  return { data: { success: true } };
}
