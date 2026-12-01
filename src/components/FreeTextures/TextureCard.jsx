import Link from "next/link";
import { textureSizeText, textureThumbnail } from "@/utils/polyhaven";

export default function TextureCard({ texture, href }) {
  const image = textureThumbnail(texture, 384);
  const size = textureSizeText(texture.dimensions);

  return (
    <Link
      href={href}
      prefetch={false} // avoids 21 server renders per list view
      className="group block bg-surface/40 backdrop-blur-md border border-white/[0.08] hover:border-action/50 rounded-xl overflow-hidden transition-colors"
    >
      <div className="aspect-square bg-canvas/60">
        {image && (
          // Plain img: loads straight from the Poly Haven CDN. The name below is the text, so alt is empty
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} width={384} height={384} alt="" loading="lazy" className="w-full h-full object-cover" />
        )}
      </div>
      <div className="p-3 space-y-0.5">
        <p className="text-sm font-medium text-fg truncate group-hover:text-action transition-colors">{texture.name}</p>
        {size && <p className="text-xs font-mono text-fg-secondary">{size}</p>}
      </div>
    </Link>
  );
}
