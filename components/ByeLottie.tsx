'use client';

import { Lottie } from 'lottie-react';
import animationData from '@/assets/success.json';

export default function ByeLottie({
  className,
  onComplete,
}: {
  className?: string;
  onComplete?: () => void;
}) {
  return (
    <div className={`w-full h-56 ${className}`}>
      <Lottie
        src={animationData}
        loop={false}
        autoplay
        subscriptions={{ complete: onComplete }}
      />
    </div>
  );
}