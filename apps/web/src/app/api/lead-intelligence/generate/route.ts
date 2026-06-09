import { NextRequest, NextResponse } from 'next/server';
import { generateLeads } from '@/lib/lead-engine';
import type { GenerateLeadRequest } from '@/lib/lead-types';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateLeadRequest;
    if (!body.prompt || body.prompt.trim().length < 1) {
      return NextResponse.json({ error: 'Enter a business/category prompt.' }, { status: 400 });
    }
    if (!body.country || body.country.trim().length < 2) {
      return NextResponse.json({ error: 'Select a country before generating leads.' }, { status: 400 });
    }
    const postcode = body.postcode?.trim().toLowerCase();
    if (!postcode || (postcode.length < 3 && !['all', 'any', '*'].includes(postcode))) {
      return NextResponse.json({ error: 'Enter a valid postcode or select All before generating leads.' }, { status: 400 });
    }
    const response = await generateLeads(body);
    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Lead generation failed.' }, { status: 500 });
  }
}
