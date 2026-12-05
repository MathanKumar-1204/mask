import SectionHeading from "@/components/arcade/SectionHeading";
import LeaderboardTable from "@/components/profile/LeaderboardTable";

export const metadata = { title: "Leaderboard", description: "Verified Temple Rush high scores." };

export default function LeaderboardPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <SectionHeading kicker="Hall of runners" title="LEADERBOARD" color="neon-cyan" />
      <LeaderboardTable />
    </section>
  );
}
