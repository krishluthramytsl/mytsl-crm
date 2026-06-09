'use client';

import { useCallback } from 'react';
import { TOURS, type TourPage } from '@/lib/tours';

const SEEN_KEY = 'bdcrm_tour_seen';

export function useTour() {
  const startTour = useCallback(async (page: TourPage) => {
    const steps = TOURS[page];
    if (!steps?.length) return;

    // Dynamically import to avoid SSR issues
    const { driver } = await import('driver.js');
    await import('driver.js/dist/driver.css');

    const driverObj = driver({
      showProgress: true,
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: 'Next →',
      prevBtnText: '← Back',
      doneBtnText: 'Done ✓',
      progressText: '{{current}} of {{total}}',
      overlayColor: 'rgb(0,0,0)',
      overlayOpacity: 0.6,
      smoothScroll: true,
      allowClose: true,
      popoverClass: 'bdcrm-tour-popover',
      steps: steps.filter((step) => {
        if (!step.element) return true;
        return document.querySelector(step.element as string) !== null;
      }),
    });

    driverObj.drive();
  }, []);

  const markSeen = useCallback((page: TourPage) => {
    try {
      const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}');
      seen[page] = true;
      localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
    } catch {}
  }, []);

  const hasSeen = useCallback((page: TourPage): boolean => {
    try {
      const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}');
      return !!seen[page];
    } catch { return false; }
  }, []);

  const resetAll = useCallback(() => {
    localStorage.removeItem(SEEN_KEY);
  }, []);

  return { startTour, markSeen, hasSeen, resetAll };
}
