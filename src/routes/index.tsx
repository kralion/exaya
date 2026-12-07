import LandingLayout from "@/components/landing/landing-layout";
import Faq from "@/components/landing/sections/faq";
import Features from "@/components/landing/sections/features";
import FinalCta from "@/components/landing/sections/final-cta";
import Hero from "@/components/landing/sections/hero";
import Memberships from "@/components/landing/sections/memberships";
import Workflow from "@/components/landing/sections/workflow";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <LandingLayout>
      <Hero />
      <Features />
      <Workflow />
      <Memberships />
      <Faq />
      <FinalCta />
    </LandingLayout>
  );
}
