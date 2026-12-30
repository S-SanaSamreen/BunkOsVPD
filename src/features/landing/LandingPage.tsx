"use client";
import { Hero } from "./Hero";
import { Problems } from "./Problems";
import { Comparison } from "./Comparison";
import { Services } from "./Services";
import { Roles } from "./Roles";
import { Pricing } from "./Pricing";
import { Faq } from "./Faq";
import { Footer } from "./Footer";
import "./landing.css";
export function LandingPage() {
  return (
    <div className="bunk-landing">
      <main>
        <Hero />
        <Problems />
        <Comparison />
        <Services />
        <Roles />
        <Pricing />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
