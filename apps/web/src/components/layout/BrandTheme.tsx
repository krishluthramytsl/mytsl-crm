'use client';

import { useEffect } from 'react';
import { useTenant } from '@/hooks/useSettings';

export function BrandTheme() {
  const { data: tenant } = useTenant();

  useEffect(() => {
    const color = tenant?.primaryColor;
    const root = document.documentElement;
    if (color && /^#[0-9a-fA-F]{6}$/.test(color)) {
      root.style.setProperty('--primary', color);
      root.style.setProperty('--ring', color);
      root.style.setProperty('--sidebar-primary', color);
    } else {
      root.style.removeProperty('--primary');
      root.style.removeProperty('--ring');
      root.style.removeProperty('--sidebar-primary');
    }
  }, [tenant?.primaryColor]);

  return null;
}
