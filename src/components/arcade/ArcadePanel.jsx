const COLORS = {
  default: "",
  yellow: "pixel-border-yellow",
  cyan: "pixel-border-cyan",
  green: "pixel-border-green",
  purple: "pixel-border-purple",
  orange: "pixel-border-orange",
  red: "pixel-border-red",
};

const TITLE_COLORS = {
  default: "bg-line text-ink",
  yellow: "bg-neon-yellow text-void",
  cyan: "bg-neon-cyan text-void",
  green: "bg-neon-green text-void",
  purple: "bg-neon-purple text-void",
  orange: "bg-neon-orange text-void",
  red: "bg-danger text-void",
};

/** Sharp-cornered arcade panel with a pixel border and optional title tab. */
export default function ArcadePanel({ title, color = "default", className = "", children, as: Tag = "section", ...rest }) {
  return (
    <Tag className={`arcade-panel pixel-border ${COLORS[color]} ${className}`} {...rest}>
      {title && (
        <div className={`relative z-10 -mt-1 inline-block px-3 py-2 font-display text-[10px] uppercase tracking-wider ${TITLE_COLORS[color]}`}>{title}</div>
      )}
      <div className="relative z-10">{children}</div>
    </Tag>
  );
}
