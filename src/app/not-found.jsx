import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center">
      <p className="font-display text-5xl text-danger">404</p>
      <p className="mt-6 font-display text-sm text-neon-yellow">YOU SLID INTO A WALL</p>
      <p className="mt-4 font-arcade text-2xl text-muted">This corridor doesn&apos;t exist.</p>
      <Link href="/" className="arcade-btn mt-10">Back to start</Link>
    </section>
  );
}
