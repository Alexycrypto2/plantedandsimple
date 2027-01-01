import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Leaf } from "lucide-react";
import { cfImage } from "@/lib/cf-image";

/**
 * Recipe photo that can never show a broken-image icon or a blank box.
 * Tries, in order: Cloudflare-transformed copy, the raw URL, the fallback
 * photo (transformed, then raw), then a branded placeholder panel.
 * State resets whenever the photo changes, so one broken step photo can
 * never hide the next step's good photo.
 */
export function PrepImage({ src, fallbackSrc, alt, className = "", style, fallbackNode }: {
  src?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  className?: string;
  style?: CSSProperties;
  fallbackNode?: ReactNode;
}) {
  const candidates = [...new Set(
    // Note: /__l5e/ asset URLs are valid for bundled cookbook photos
    // (verified 200 live) — never blanket-reject them here; the onError
    // chain below handles any that are truly dead.
    [cfImage(src, 1000), src, cfImage(fallbackSrc, 1000), fallbackSrc]
      .filter((u): u is string => !!u),
  )];
  const key = candidates.join("|");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { setAttempt(0); }, [key]);

  const current = candidates[attempt];
  if (!current) {
    if (fallbackNode) return <>{fallbackNode}</>;
    return (
      <span className={`flex items-center justify-center bg-gradient-to-br from-[#2A5F3A] to-[#173D26] text-white ${className}`} style={style} role="img" aria-label={alt}>
        <span className="flex flex-col items-center gap-1 px-2 text-center">
          <Leaf className="h-6 w-6 opacity-90" />
          <span className="line-clamp-2 text-[11px] font-bold leading-tight">{alt}</span>
        </span>
      </span>
    );
  }
  return (
    <img
      key={current}
      src={current}
      alt={alt}
      loading="lazy"
      onError={() => setAttempt((a) => a + 1)}
      onLoad={(e) => { if (e.currentTarget.naturalWidth < 2) setAttempt((a) => a + 1); }}
      className={className}
      style={style}
    />
  );
}
