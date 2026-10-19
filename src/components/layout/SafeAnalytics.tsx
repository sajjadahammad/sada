'use client';

import { Analytics } from '@vercel/analytics/next';

// URLs here carry PII (verify-email?email=, chat?q=&noteId=, auth callback tokens), so drop the query string.
export function SafeAnalytics() {
  return (
    <Analytics
      beforeSend={(e) => {
        const u = new URL(e.url);
        u.search = '';
        return { ...e, url: u.toString() };
      }}
    />
  );
}
