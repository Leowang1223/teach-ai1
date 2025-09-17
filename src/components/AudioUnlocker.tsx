'use client';

import { useEffect, useState } from 'react';
import { unlockAudio } from '@/lib/audio';

export default function AudioUnlocker() {
  const [isUnlocked, setIsUnlocked] = useState(false);

  useEffect(() => {
    if (isUnlocked) return;

    const handleUserInteraction = async () => {
      try {
        await unlockAudio();
        setIsUnlocked(true);
        console.log('🔓 Audio unlocked via user interaction');
        
        // Remove all listeners after successful unlock
        document.removeEventListener('pointerdown', handleUserInteraction);
        document.removeEventListener('touchstart', handleUserInteraction);
        document.removeEventListener('keydown', handleUserInteraction);
        document.removeEventListener('click', handleUserInteraction);
      } catch (error) {
        console.warn('Audio unlock failed:', error);
      }
    };

    // Add multiple event listeners to catch any user interaction
    document.addEventListener('pointerdown', handleUserInteraction, { once: false });
    document.addEventListener('touchstart', handleUserInteraction, { once: false });
    document.addEventListener('keydown', handleUserInteraction, { once: false });
    document.addEventListener('click', handleUserInteraction, { once: false });

    // Cleanup on unmount
    return () => {
      document.removeEventListener('pointerdown', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
      document.removeEventListener('click', handleUserInteraction);
    };
  }, [isUnlocked]);

  // This component doesn't render anything visible
  return null;
}
