import { Fragment } from "react";
import { FiLink } from "react-icons/fi";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { BADGE_HEIGHTS, BOX_SANDBOX, boxSrc, isOneColour, linkGroups, svgSrc } from "@/utils/socialLook";
import { networkOf } from "@/utils/socialNetworks";
import { badgeItems, brandStyle, iconItems, iconLook, isHttps, objectsIn } from "@/utils/socialView";

// No "use client": drawn on the server, so the network drawings stay out of the browser's JavaScript

const BACKS = {
  none: "text-fg-secondary",
  light: "rounded-control bg-white px-3 py-2 text-surface",
  dark: "rounded-control border border-line bg-surface px-3 py-2 text-fg-secondary",
};

function Drawing({ item, network, look }) {
  const box = { width: look.drawing, height: look.drawing };
  if (network) {
    return (
      <svg style={box} viewBox={network.box} fill="currentColor" aria-hidden="true">
        <path d={network.path} />
      </svg>
    );
  }
  if (item.type === "icon" && item.svg) {
    const src = svgSrc(item.svg);
    // eslint-disable-next-line @next/next/no-img-element -- a data: SVG, nothing to optimise
    if (!isOneColour(item.svg)) return <img src={src} alt="" style={box} />;
    const mask = `url("${src}") center / contain no-repeat`;
    return <span aria-hidden="true" style={{ ...box, backgroundColor: "currentColor", mask, WebkitMask: mask }} />;
  }
  if (item.type === "icon" && item.icon) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- may be an SVG, which next/image does not take
      <img
        src={getOriginalImageUrl(item.icon)}
        alt=""
        style={{ width: look.picture, height: look.picture }}
        className="object-contain"
      />
    );
  }
  return <FiLink size={look.drawing} aria-hidden="true" />;
}

export function SocialIcons({ look, items }) {
  const icons = iconItems(items);
  if (!icons.length) return null;
  const view = iconLook(look);
  const { shape, size } = view;

  return (
    <div className={`flex flex-wrap items-center ${shape === "none" ? "gap-1" : "gap-2.5"}`}>
      {icons.map((item) => {
        const network = item.type === "network" ? networkOf(item.url) : undefined;
        const own = view.brand && network;
        return (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            title={item.name}
            aria-label={item.name}
            style={{ width: size, height: size, ...(own && brandStyle(network.color, shape)) }}
            className={`${shape === "rounded" ? "rounded-control" : "rounded-full"} ${
              shape === "none" ? "bg-transparent border-transparent" : "bg-surface border-line"
            } ${
              own ? "hover:brightness-[1.15] " : ""
            }border flex items-center justify-center text-fg-secondary hover:text-canvas hover:bg-action hover:border-action transition-all duration-200 transform hover:scale-105`}
          >
            <Drawing item={item} network={network} look={view} />
          </a>
        );
      })}
    </div>
  );
}

function BadgePicture({ src, alt, height }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- badges are SVGs or pictures from other sites
    <img
      src={src}
      alt={alt}
      style={{ height }}
      className="inline-block w-auto max-w-full object-contain align-middle"
      loading="lazy"
      decoding="async"
    />
  );
}

function Piece({ piece, height }) {
  if (piece.br) return <br />;
  let out = null;
  if (typeof piece.t === "string") out = piece.t;
  else if (piece.img) out = <BadgePicture src={piece.img} alt={piece.alt ?? ""} height={height} />;
  else if (piece.svg) out = <BadgePicture src={svgSrc(piece.svg)} alt="" height={height} />;
  if (piece.i) out = <em>{out}</em>;
  return piece.b ? <strong>{out}</strong> : out;
}

function Badge({ item }) {
  const height = BADGE_HEIGHTS[item.height] ?? BADGE_HEIGHTS.medium;
  const className = `inline-block max-w-full text-[13px] leading-5 ${BACKS[item.back] ?? BACKS.none}`;

  if (item.type === "badge") {
    return (
      <a href={item.url} target="_blank" rel="noopener noreferrer" className={className}>
        <BadgePicture src={getOriginalImageUrl(item.icon)} alt={item.name} height={height} />
      </a>
    );
  }

  // Code that needs its script only ever runs inside the sandboxed box
  if (item.closed) {
    return (
      <span className={className}>
        <iframe
          sandbox={BOX_SANDBOX}
          src={boxSrc(item.code ?? "", item.back)}
          referrerPolicy="no-referrer"
          width={item.box_width || 240}
          height={item.box_height || 56}
          loading="lazy"
          aria-label={item.name}
          className="block max-w-full border-0"
        />
      </span>
    );
  }

  return (
    <span className={className}>
      {linkGroups(objectsIn(item.pieces)).map(({ a, pieces }, i) => {
        const content = pieces.map((piece, j) => <Piece key={j} piece={piece} height={height} />);
        if (!isHttps(a)) return <Fragment key={i}>{content}</Fragment>;
        return (
          <a key={i} href={a} target="_blank" rel="noopener noreferrer">
            {content}
          </a>
        );
      })}
    </span>
  );
}

export function SocialBadges({ items }) {
  const badges = badgeItems(items);
  if (!badges.length) return null;

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      {badges.map((item) => (
        <Badge key={item.id} item={item} />
      ))}
    </div>
  );
}
