"use client";

// The access switch's options; the highlight takes each card badge's colours
const ACCESS_OPTIONS = [
  { value: "all", label: "All", highlight: "bg-tint-3 border-hairline-strong", text: "text-fg" },
  { value: "free", label: "Free", highlight: "bg-free border-free", text: "text-white" },
  { value: "paid", label: "PRO", highlight: "bg-pro border-pro", text: "text-canvas" },
];

// Native radios give the keyboard and screen reader behaviour; name keeps the phone and desktop groups apart
export default function AccessSwitch({ name, value, onChange, className = "" }) {
  const index = Math.max(0, ACCESS_OPTIONS.findIndex((o) => o.value === value));
  return (
    <div
      role="radiogroup"
      aria-label="Access"
      className={`relative grid grid-cols-3 p-0.5 rounded-control bg-surface/50 border border-hairline ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0.5 left-0.5 w-[calc((100%-0.25rem)/3)] rounded-tag border transition-[transform,background-color,border-color] duration-300 ease-out ${ACCESS_OPTIONS[index].highlight}`}
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {ACCESS_OPTIONS.map((o) => (
        <label
          key={o.value}
          className={`relative flex items-center justify-center px-3 rounded-tag font-mono font-semibold cursor-pointer transition-colors has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-action/60 ${
            value === o.value ? o.text : "text-fg-secondary hover:text-fg"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
