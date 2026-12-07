import LandingLayout from "@/components/landing/landing-layout";
import Bento from "@/components/landing/sections/bento";
import Facts from "@/components/landing/sections/facts";
import Faq from "@/components/landing/sections/faq";
import FinalCta from "@/components/landing/sections/final-cta";
import Hero from "@/components/landing/sections/hero";
import Memberships from "@/components/landing/sections/memberships";
import Problem from "@/components/landing/sections/problem";
import Tracking from "@/components/landing/sections/tracking";
import Workflow from "@/components/landing/sections/workflow";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Geist:wght@300..600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap",
      },
    ],
    meta: [{ name: "theme-color", content: "#fbfbfa" }],
  }),
  component: Index,
});

function Index() {
  return (
    <LandingLayout>
      <Hero />
      <Facts />
      <Problem />
      <Bento />
      <Workflow />
      <Tracking />
      <Memberships />
      <Faq />
      <FinalCta />
    </LandingLayout>
  );
}
