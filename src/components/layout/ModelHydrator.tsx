'use client';

import { useEffect } from 'react';
import { useWorkspaceUIStore } from '@/lib/client-store';

/** Restores the saved model choice once the page has hydrated (see hydrateSelectedModel). */
export function ModelHydrator() {
  const hydrate = useWorkspaceUIStore((s) => s.hydrateSelectedModel);
  useEffect(() => hydrate(), [hydrate]);
  return null;
}
