import Image from "next/image";

/**
 * IT ADIS logo — the school's official artwork, not a redrawing of it.
 *
 * This file used to rebuild the logo from SVG polygons. The result was a plain
 * triangle beside a lowercase "ITadis" in another typeface, which read as
 * "A IT adis" and matched nothing the school uses on its signs, social
 * profiles or other sites. The images in public/brand/ come from the official
 * transparent logo (the same file the franchise site uses):
 *
 *   itadis-logo.webp             stacked lockup: faceted "A" above "ITADIS" (699 × 440)
 *   itadis-logo-horizontal.webp  the same two parts side by side, for the navbar (638 × 160)
 *   itadis-mark.png              the "A" alone (286 × 281)
 *
 * All three have transparent backgrounds, so they sit on any surface. The
 * exports keep their old names and props so call sites did not change; the
 * `variant` prop is accepted but ignored, because the brand has no
 * single-colour version.
 */

type Variant = "color" | "mono";

const ALT = "IT ADIS — IT-академия";

/* ── Mark only ───────────────────────────────────────────── */
export function ITAdisMark({
  size = 40,
  className = "",
  title = "IT ADIS",
}: {
  size?: number;
  variant?: Variant;
  className?: string;
  title?: string;
}) {
  return (
    <Image
      src="/brand/itadis-mark.png"
      alt={title}
      width={size}
      height={Math.round((size * 281) / 286)}
      className={className}
    />
  );
}

/* ── Stacked lockup: mark above wordmark ─────────────────── */
export function ITAdisLogo({
  width = 120,
  className = "",
  showTagline = false,
  tagline = "IT АКАДЕМИЯ",
}: {
  width?: number;
  variant?: Variant;
  className?: string;
  showTagline?: boolean;
  tagline?: string;
}) {
  const image = (
    <Image
      src="/brand/itadis-logo.webp"
      alt={ALT}
      width={width}
      height={Math.round((width * 440) / 699)}
      className={showTagline ? undefined : className}
    />
  );
  if (!showTagline) return image;

  // The tagline stays live text: it scales with the page, can be translated,
  // and is set in the official logo's style (dark, tracked capitals).
  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`} style={{ width }}>
      {image}
      <span className="text-[11px] font-semibold tracking-[0.18em] text-slate-800 whitespace-nowrap">
        {tagline}
      </span>
    </div>
  );
}

/* ── Horizontal lockup for navbar / mobile menu ──────────── */
export function ITAdisLogoInline({
  height = 36,
  className = "",
}: {
  height?: number;
  variant?: Variant;
  className?: string;
}) {
  return (
    <Image
      src="/brand/itadis-logo-horizontal.webp"
      alt={ALT}
      height={height}
      width={Math.round((height * 638) / 160)}
      className={className}
      // Above the fold on every page: fetch it with the HTML, not lazily.
      priority
    />
  );
}
