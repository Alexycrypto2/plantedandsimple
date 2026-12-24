import { useState } from "react";
import { Leaf } from "lucide-react";

/** Recipe photo with a branded fallback — never a blank/white box. */
export function PrepImage({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) {
    return (
      <span className={`flex items-center justify-center bg-gradient-to-br from-[#2A5F3A] to-[#173D26] text-white ${className}`} role="img" aria-label={alt}>
        <span className="flex flex-col items-center gap-1 px-2 text-center">
          <Leaf className="h-6 w-6 opacity-90" />
          <span className="line-clamp-2 text-[11px] font-bold leading-tight">{alt}</span>
        </span>
      </span>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className={className} />;
}
