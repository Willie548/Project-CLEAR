import { BronchialCinemaSection } from "@/components/sites/clear/BronchialCinemaSection";
import { CitationVaultSection } from "@/components/sites/clear/CitationVaultSection";
import { CivicPolicySection } from "@/components/sites/clear/CivicPolicySection";
import { ExtendHubSection } from "@/components/sites/clear/ExtendHubSection";
import { Footer } from "@/components/sites/clear/Footer";
import { HeroDeck } from "@/components/sites/clear/HeroDeck";
import { SectionStepper } from "@/components/sites/clear/SectionStepper";
import { Topbar } from "@/components/sites/clear/Topbar";
import { WorkspaceBentoSection } from "@/components/sites/clear/WorkspaceBentoSection";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-[#F8F6F1] text-[#111318]">
      <Topbar />
      <SectionStepper />

      <main className="relative">
        <HeroDeck />
        <BronchialCinemaSection />
        <WorkspaceBentoSection />
        <ExtendHubSection />
        <CivicPolicySection />
        <CitationVaultSection />
      </main>

      <Footer />
    </div>
  );
}
