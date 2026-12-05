import SectionHeading from "@/components/arcade/SectionHeading";
import LevelSelect from "@/components/profile/LevelSelect";

export const metadata = { title: "Level Select", description: "Pick a temple level across three worlds." };

export default function LevelsPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14">
      <SectionHeading kicker="Classic Adventure" title="SELECT A LEVEL" />
      <LevelSelect />
    </section>
  );
}
