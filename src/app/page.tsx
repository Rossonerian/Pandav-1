import type { Metadata } from "next";
import { Closing } from "@/components/landing/Closing";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingNav } from "@/components/landing/LandingNav";
import { Outputs } from "@/components/landing/Outputs";
import { Privacy } from "@/components/landing/Privacy";
import { Statement } from "@/components/landing/Statement";

export const metadata: Metadata = {
  title: "BriefReady: client requests in, buildable briefs out",
};

export default function Home() {
  return (
    <>
      <LandingNav />
      <main id="main">
        <Hero />
        <HowItWorks />
        <Statement />
        <Outputs />
        <Privacy />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
