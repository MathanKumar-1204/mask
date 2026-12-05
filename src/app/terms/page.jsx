import InfoPage from "../InfoPage";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <InfoPage kicker="Legal" title="TERMS OF PLAY">
      <p>Temple Rush is provided free, as-is, for entertainment.</p>
      <h3>Fair play</h3>
      <p>Do not tamper with the game, automate play or submit forged runs. Scores that fail server verification are rejected, and accounts that abuse the leaderboard may be removed.</p>
      <h3>Usernames</h3>
      <p>Pick a username that is not offensive or impersonating someone. Offending names may be renamed or removed.</p>
      <h3>Virtual items</h3>
      <p>Coins, XP and masks are in-game items with no monetary value and cannot be purchased or exchanged for money.</p>
      <h3>Availability</h3>
      <p>Online features may be unavailable at times. Guest play keeps working on your device.</p>
    </InfoPage>
  );
}
