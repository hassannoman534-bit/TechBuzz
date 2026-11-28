import Image from "next/image";
import type { ServiceArt as ArtKind } from "./services.config";

/*
 * TODO Malik: these borrow the portfolio ribbon's 8 placeholder screenshots
 * (same "Client site 01..08" stand-ins the ribbon itself flags as TODO in
 * portfolio-ribbon.config.ts) so Services shows real client work instead of
 * the abstract shapes this used to draw. The `art` kind on each service
 * (services.config.ts) is just a lookup key into this map now, not a shape
 * name — swap the `src`/`alt` below once you've picked which real
 * screenshot represents each discipline; nothing else needs to change.
 */
export const IMAGE_BY_ART: Record<ArtKind, { src: string; alt: string }> = {
  orbits: { src: "/assets/portfolio/ribbon/work-01.webp", alt: "Client site 01" },
  rings: { src: "/assets/portfolio/ribbon/work-02.webp", alt: "Client site 02" },
  frames: { src: "/assets/portfolio/ribbon/work-03.webp", alt: "Client site 03" },
  peaks: { src: "/assets/portfolio/ribbon/work-04.webp", alt: "Client site 04" },
  network: { src: "/assets/portfolio/ribbon/work-05.webp", alt: "Client site 05" },
  bars: { src: "/assets/portfolio/ribbon/work-06.webp", alt: "Client site 06" },
  windows: { src: "/assets/portfolio/ribbon/work-07.webp", alt: "Client site 07" },
  play: { src: "/assets/portfolio/ribbon/work-08.webp", alt: "Client site 08" },
};

/**
 * Artwork for each expanded card: a real client screenshot, dark-washed and
 * fading toward the text side exactly like the shapes it replaces did, so
 * the swap cost nothing in the card's own layout or motion.
 */
export function ServiceArt({ kind }: { kind: ArtKind }) {
  const { src, alt } = IMAGE_BY_ART[kind];
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[22px]">
      <Image src={src} alt={alt} fill sizes="(min-width: 768px) 38vw, 90vw" className="object-cover" />
      {/* Same dark wash the rest of the site lays over real imagery, left-heavy
          so the screenshot never fights the copy sharing this card. */}
      <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(3,7,18,0.86)_0%,rgba(3,7,18,0.4)_42%,rgba(3,7,18,0.08)_100%)]" />
      <div aria-hidden className="absolute inset-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_0_0_1px_rgb(255_255_255/0.06)]" />
    </div>
  );
}
