import SectionHeading from "@/components/arcade/SectionHeading";

/** Shared layout for long-form text pages (about, privacy, terms, credits). */
export default function InfoPage({ kicker, title, children }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <SectionHeading kicker={kicker} title={title} />
      <div className="info-prose space-y-5 font-arcade text-2xl leading-7 text-ink/90">{children}</div>
    </section>
  );
}
