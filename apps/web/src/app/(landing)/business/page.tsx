"use client";
import { Navbar } from "./_components/navbar/navbar";
import { Hero } from "./_components/hero/hero";
import { Stats } from "./_components/stats/stats";
import { Showcase } from "./_components/showcase/showcase";
import { Features } from "./_components/features/features";
import { HowItWorks } from "./_components/how-it-works/how-it-works";
import { Faq } from "./_components/faq/faq";
import { FinalCta } from "./_components/final-cta/final-cta";
import { Footer } from "./_components/footer/footer";

export default function LandingPage() {
  return (
    <main>
      <Navbar />
      {/* 1. Hook + value prop */}
      <Hero />
      {/* 2. Quick proof — key numbers */}
      <Stats />
      {/* 3. The product, shown with real imagery */}
      <Showcase />
      {/* 4. Full toolkit at a glance */}
      <Features />
      {/* 5. How the journey works */}
      <HowItWorks />
      {/* 6. Objection handling */}
      <Faq />
      {/* 7. Last conversion push */}
      <FinalCta />
      <Footer />
    </main>
  );
}
