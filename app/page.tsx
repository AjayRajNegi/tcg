import DotStory from "@/components/dot-capital/DotStory";
import GlobeSection from "@/components/globe/globe-section";
import IntroLoader from "@/components/intro-loader";
import Sectors from "@/components/sectors";
import TopRounds from "@/components/top-rounds";
import Demo from "@/components/usage";
import WhiteSpace from "@/components/white-space";

export default function Home() {
  return (
    <>
      <IntroLoader />
      <GlobeSection />
      {/* <section className="h-svh"></section> */}

      <DotStory />
      <section className="h-svh"></section>
      <section className="h-svh"></section>
      <section className="h-svh"></section>
      <section className="h-svh"></section>
      {/* <section className="h-svh"></section>
      <section className="h-svh"></section> */}
      <Demo />
      {/* <section
        className="min-h-screen bg-blue-300"
        id="hero-section"
        data-toc="Hero Section"
      ></section>
      <section
        className="min-h-screen bg-red-300"
        id="who-we-are"
        data-toc="Who we are"
      ></section> */}
      <Sectors />
      <WhiteSpace />
      <TopRounds />
    </>
  );
}
