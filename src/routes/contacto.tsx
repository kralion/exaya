import { createFileRoute } from "@tanstack/react-router";
import ContactForm from "@/components/common/contact-form";
import { Flex } from "antd";

export const Route = createFileRoute("/contacto")({
  component: ContactoPage,
});

function ContactoPage() {
  return (
    <Flex justify="center">
      <ContactForm />
    </Flex>
  );
}
