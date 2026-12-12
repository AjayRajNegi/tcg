import GlobeSection from "@/components/globe/globe-section";
import IntroLoader from "@/components/intro-loader";

export default function Home() {
  return (
    <>
      <IntroLoader />
      <GlobeSection />
      <section
        className="min-h-screen bg-blue-300"
        id="hero-section"
        data-toc="Hero Section"
      ></section>
      <section
        className="min-h-screen bg-red-300"
        id="who-we-are"
        data-toc="Who we are"
      ></section>
    </>
  );
}
