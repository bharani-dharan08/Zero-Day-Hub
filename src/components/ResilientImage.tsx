import { useState } from 'react';
import { Cpu } from 'lucide-react';
import { isSafeMediaOrLinkUrl } from '../utils/validation';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeMediaOrLinkUrl(src) ? src : '';

  if (!validSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${aspectClass} ${className} bg-gradient-to-br from-[#111722] via-[#0F131A] to-[#161224] flex flex-col items-center justify-center p-6 text-center border-b border-white/[0.06]`}
      >
        <Cpu className="w-8 h-8 text-cyan-400/70 mb-2" aria-hidden="true" />
        <span className="text-xs text-slate-400 max-w-[22ch] leading-snug">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} overflow-hidden bg-[#0B0E14] ${className}`}>
      <img
        src={validSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
