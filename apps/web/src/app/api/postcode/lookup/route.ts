import { NextRequest, NextResponse } from 'next/server';

type PostcodesIoResult = {
  postcode?: string;
  country?: string | null;
  region?: string | null;
  admin_district?: string | null;
  admin_county?: string | null;
  longitude?: number | null;
  latitude?: number | null;
};

type PostcodesIoResponse = {
  status: number;
  result?: PostcodesIoResult | null;
  error?: string;
};

function normalizePostcode(postcode: string): string {
  const compact = postcode.toUpperCase().replace(/\s+/g, '').trim();
  if (compact.length <= 3) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export async function GET(request: NextRequest) {
  const postcode = request.nextUrl.searchParams.get('postcode')?.trim();

  if (!postcode) {
    return NextResponse.json({ success: false, error: 'Postcode is required.' }, { status: 400 });
  }

  const compactPostcode = postcode.toUpperCase().replace(/\s+/g, '');

  try {
    const response = await fetch(
      `https://api.postcodes.io/postcodes/${encodeURIComponent(compactPostcode)}`,
      { headers: { Accept: 'application/json' }, cache: 'no-store' }
    );
    const data = (await response.json().catch(() => null)) as PostcodesIoResponse | null;

    if (!response.ok || !data?.result) {
      return NextResponse.json(
        { success: false, error: data?.error ?? 'Postcode was not found.' },
        { status: response.status === 404 ? 404 : 502 }
      );
    }

    return NextResponse.json({
      success: true,
      postcode: normalizePostcode(data.result.postcode ?? compactPostcode),
      location: {
        country: data.result.country ?? null,
        region: data.result.region ?? null,
        district: data.result.admin_district ?? null,
        county: data.result.admin_county ?? null,
        longitude: data.result.longitude ?? null,
        latitude: data.result.latitude ?? null,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Postcode lookup is unavailable right now.' },
      { status: 502 }
    );
  }
}
