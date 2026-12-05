import InfoPage from "../InfoPage";

export const metadata = { title: "Credits" };

export default function CreditsPage() {
  return (
    <InfoPage kicker="Credits" title="CREDITS">
      <p>Game design, levels, code, pixel art and music: the Temple Rush team.</p>
      <h3>Original assets</h3>
      <p>All sprites are drawn procedurally in code, all sound effects are synthesised with the Web Audio API, and all music is an original chiptune sequenced at runtime. No third-party game assets are used.</p>
      <h3>Open-source software</h3>
      <ul className="list-inside list-disc">
        <li>Next.js and React</li>
        <li>Phaser 3 game framework</li>
        <li>Tailwind CSS</li>
        <li>Framer Motion</li>
        <li>Lucide icons</li>
        <li>Mongoose / MongoDB</li>
      </ul>
      <h3>Fonts</h3>
      <p>Press Start 2P, VT323 and Space Mono — all under the SIL Open Font License, served via next/font.</p>
    </InfoPage>
  );
}
