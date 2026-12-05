import InfoPage from "../InfoPage";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <InfoPage kicker="Legal" title="PRIVACY">
      <p>Temple Rush collects as little as possible.</p>
      <h3>Guests</h3>
      <p>Guest progress is stored in your browser&apos;s local storage. If you submit a run online, a random signed guest id is kept in a cookie so your runs can be grouped and later moved to an account you create.</p>
      <h3>Accounts</h3>
      <p>For an account we store your username, email, a salted scrypt password hash (never the password itself), your game progress and verified run results. Your email is never shown publicly; only your username appears on leaderboards.</p>
      <h3>Cookies</h3>
      <p>We use only essential httpOnly cookies: one for your login session and one for the guest id. No advertising or tracking cookies.</p>
      <h3>Audio and settings</h3>
      <p>Volume settings and the on-screen D-pad preference are saved in local storage on your device only.</p>
      <h3>Deletion</h3>
      <p>Clearing your browser storage removes guest data. To delete an account and its scores, contact the site operator.</p>
    </InfoPage>
  );
}
