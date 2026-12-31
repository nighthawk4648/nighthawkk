import { Fragment } from "react";
import Link from "next/link";

// Own pages change inside the site; other websites open in a new tab
export function SiteLink({ href, ...props }) {
  return href.startsWith("/") ? <Link href={href} {...props} /> : <a href={href} target="_blank" rel="noopener noreferrer" {...props} />;
}

// One paragraph of rich text (pieces from utils/richText.js) as React elements: nothing in it is read as HTML
export default function RichText({ pieces, onLink }) {
  return pieces.map(({ t, b, i, s, color, href }, index) => {
    let node = t;
    if (s) node = <s>{node}</s>;
    if (i) node = <em>{node}</em>;
    // Inside the bold, so a chosen colour wins over the bold text's own
    if (color) node = <span style={{ color }}>{node}</span>;
    if (b) node = <strong>{node}</strong>;
    if (href) node = <SiteLink href={href} onClick={onLink}>{node}</SiteLink>;
    return <Fragment key={index}>{node}</Fragment>;
  });
}
