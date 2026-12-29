import React, { useEffect, useState } from 'react';

interface CoverImageProps {
  src?: string;
  alt: string;
  label: string;
  className?: string;
}

/** Article cover that falls back to a titled panel when the image is missing or fails to load. */
export const CoverImage: React.FC<CoverImageProps> = ({ src, alt, label, className }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-[#A51C30] p-4 text-center font-comic text-lg tracking-wide text-amber-200"
      >
        {label}
      </div>
    );
  }
  const address = src.startsWith('/assets/') ? import.meta.env.BASE_URL + src.slice(1) : src;
  return <img src={address} alt={alt} className={className} onError={() => setFailed(true)} />;
};
