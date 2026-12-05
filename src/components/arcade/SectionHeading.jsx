export default function SectionHeading({ kicker, title, color = "neon-yellow", className = "" }) {
  return (
    <div className={`mb-8 ${className}`}>
      {kicker && <p className="font-arcade text-xl uppercase tracking-widest text-neon-cyan">{"> "}{kicker}</p>}
      <h2 className={`font-display text-lg leading-relaxed sm:text-2xl ${color}`}>{title}</h2>
    </div>
  );
}
