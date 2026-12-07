import LandingLayout from "@/components/landing/landing-layout";
import ContactForm from "@/components/landing/contact-form";
import PageContent from "@/components/landing/page-content";
import { createFileRoute } from "@tanstack/react-router";
import { Flex } from "antd";

export const Route = createFileRoute("/contacto")({
  component: ContactoPage,
});

function ContactoPage() {
  return (
    <LandingLayout>
      <PageContent
        title="Contacto"
        description="Cuéntanos cómo operas hoy y coordinamos una demostración con tus rutas y tarifas."
      >
        <Flex justify="center">
          <ContactForm />
        </Flex>
      </PageContent>
    </LandingLayout>
  );
}
