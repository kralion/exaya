import LandingLayout from "@/components/landing/landing-layout";
import Capabilities from "@/components/landing/sections/capabilities";
import Faq from "@/components/landing/sections/faq";
import FinalCta from "@/components/landing/sections/final-cta";
import Hero from "@/components/landing/sections/hero";
import Highlights from "@/components/landing/sections/highlights";
import Memberships from "@/components/landing/sections/memberships";
import Tracking from "@/components/landing/sections/tracking";
import Workflow from "@/components/landing/sections/workflow";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <LandingLayout>
      <Hero />
      <Highlights />
      <Capabilities />
      <Workflow />
      <Tracking />
      <Memberships />
      <Faq />
      <FinalCta />
    </LandingLayout>
  );
}
