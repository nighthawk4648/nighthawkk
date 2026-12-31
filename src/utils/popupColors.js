// Colours of the pop-up and of coloured words in rich text. The panel previews with the same rules.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex) =>
  rgb(hex)
    .map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

export function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((m, n) => m - n);
  return (high + 0.05) / (low + 0.05);
}

const mix = (a, b, part) =>
  `#${rgb(a)
    .map((v, i) => Math.round(v * part + rgb(b)[i] * (1 - part)).toString(16).padStart(2, "0"))
    .join("")}`;

// The first colour that can be read on this background, else the one that comes closest
const readable = (bg, list) =>
  list.find((c) => contrast(c, bg) >= 4.5) || list.reduce((best, c) => (contrast(c, bg) > contrast(best, bg) ? c : best));

const SETS = {
  green: { bg: "#15201a", text: "#eef3e6", btn: "#4fdb86" },
  light: { bg: "#ffffff", text: "#15201a", btn: "#14794a" },
  gold: { bg: "#e8c96a", text: "#1c1806", btn: "#15201a" },
};
const SHADES = { gold: ["#e8c96a", "#8a6512", "#5f4200"], green: ["#4fdb86", "#14794a", "#0b4a2c"] };
const HEX = /^#[0-9a-f]{6}$/i;

// A run's colour: "gold" and "green" take the shade that reads on the background, a hex stays as it is
export function runColor(color, bg) {
  if (Object.hasOwn(SHADES, color)) return readable(bg, SHADES[color]);
  return HEX.test(color) ? color : undefined;
}

export function popupColors(popup) {
  const own = { bg: popup.own_bg, text: popup.own_text, btn: popup.own_button };
  const { bg, text, btn } =
    popup.colors === "own"
      ? Object.fromEntries(Object.entries(own).map(([key, value]) => [key, HEX.test(value) ? value : SETS.green[key]]))
      : SETS[popup.colors] || SETS.green;
  return {
    bg,
    text,
    btn,
    // The quieter shade of the text, only as quiet as stays readable
    soft: [0.72, 0.86].map((part) => mix(text, bg, part)).find((c) => contrast(c, bg) >= 4.5) || text,
    edge: mix(text, bg, 0.14),
    buttonText: readable(btn, ["#070b14", "#ffffff"]),
  };
}
