import { useState } from 'react';
import { User } from 'lucide-react';

interface UserAvatarProps {
  src: string;
  alt: string;
  sizeClass?: string;
}

export function UserAvatar({ src, alt, sizeClass = 'h-9 w-9' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${sizeClass} rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0`}
        aria-label={alt}
      >
        <User className="h-4 w-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-lg object-cover border border-slate-200 shrink-0`}
    />
  );
}
