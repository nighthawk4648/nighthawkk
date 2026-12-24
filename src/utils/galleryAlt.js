// Alt text for a gallery picture: the written alt, else title and maker, else the id
export function galleryAlt(picture) {
  const alt = picture?.alt?.trim();
  if (alt) return alt;

  const title = picture?.title?.trim();
  if (!title) return `Gallery render ${picture?.id}`;

  const maker = picture.made_by?.trim();
  return maker ? `${title} by ${maker}` : title;
}
