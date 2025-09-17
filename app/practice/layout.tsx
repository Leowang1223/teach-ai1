'use client';

import { SessionTimer, TTSFallbackListener } from '@/components';

export default function PracticeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <SessionTimer />
      <TTSFallbackListener />
      {children}
    </div>
  );
}
