import GlobeSection from "@/components/globe/globe-section";
import IntroLoader from "@/components/intro-loader";

export default function Home() {
  return (
    <>
      <IntroLoader />
      <GlobeSection />
      <div className="min-h-screen bg-red-300"></div>
    </>
  );
}
