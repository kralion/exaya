import LandingLayout from "@/components/landing/landing-layout";
import PlanesCard from "@/components/ui/planes/card";
import { planes } from "@/shared/landing/planes";
import { createFileRoute } from "@tanstack/react-router";
import { Typography } from "antd";

export const Route = createFileRoute("/planes")({
  component: PlanesPage,
});

function PlanesPage() {
  return (
    <LandingLayout>
      <Typography.Title level={2}>Membresías</Typography.Title>
      <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-8 pb-16">
        {planes.map((p) => (
          <PlanesCard key={p.planTitle} {...p} />
        ))}
      </div>
    </LandingLayout>
  );
}
