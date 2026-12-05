import SectionHeading from "@/components/arcade/SectionHeading";
import ProfileClient from "@/components/profile/ProfileClient";

export const metadata = { title: "Profile", description: "Your Temple Rush stats, masks and achievements." };

export default function ProfilePage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14">
      <SectionHeading kicker="Runner card" title="PROFILE" color="neon-green" />
      <ProfileClient />
    </section>
  );
}
