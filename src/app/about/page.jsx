import Link from "next/link";
import InfoPage from "../InfoPage";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <InfoPage kicker="About" title="ABOUT TEMPLE RUSH">
      <p>Temple Rush is an original arcade maze game built for the browser. You wear an ancient mask and dash through temple corridors — but you can&apos;t stop until you hit a wall.</p>
      <h3>Two ways to play</h3>
      <p><b>Classic Adventure</b>: 15 hand-built levels across the Lost Temple, the Crystal Caverns and the Shadow Sanctum. Every level is checked by an automated solver so it is always completable and has no dead ends you can&apos;t escape.</p>
      <p><b>Endless Escape</b>: a procedurally generated temple that never ends, with the Surge rising from below. Every generated chunk is validated before you ever see it.</p>
      <h3>Fair scores</h3>
      <p>Every run is started and finished through the server, which re-computes the score from the level data and real elapsed time. Impossible scores are rejected, so the leaderboard only shows real runs.</p>
      <p><Link href="/game">Start playing →</Link></p>
    </InfoPage>
  );
}
