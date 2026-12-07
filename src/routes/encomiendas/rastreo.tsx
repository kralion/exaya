import LandingLayout from "@/components/landing/landing-layout";
import PageContent from "@/components/landing/page-content";
import { api } from "@/utils/api";
import { createFileRoute } from "@tanstack/react-router";
import { Button, Flex, Form, Input, Typography } from "antd";
import { useState } from "react";

export const Route = createFileRoute("/encomiendas/rastreo")({
  validateSearch: (search: Record<string, unknown>): { codigo?: string } =>
    typeof search.codigo === "string" && search.codigo
      ? { codigo: search.codigo }
      : {},
  component: RastreoPage,
});

function RastreoPage() {
  const { codigo: codigoParam } = Route.useSearch();
  const [codigo, setCodigo] = useState<string | null>(codigoParam ?? null);

  const { data, isFetching, isError } =
    api.encomiendas.getEncomiendaByTrackingCode.useQuery(
      { codigoRastreo: codigo ?? "" },
      { enabled: Boolean(codigo && codigo.length > 0) }
    );

  const onFinish = (values: { codigo: string }) => {
    setCodigo(values.codigo.trim());
  };

  const enc = data?.status === "success" ? data.response : null;

  return (
    <LandingLayout>
      <PageContent
        title="Rastreo de encomienda"
        titleId="rastreo-title"
        description="Ingresa el código que se entregó al registrar el envío en la agencia."
      >
        <Flex
          vertical
          align="center"
          gap={16}
          style={{ maxWidth: 640, marginInline: "auto" }}
        >
          <Form
            layout="inline"
            onFinish={onFinish}
            initialValues={{ codigo: codigoParam }}
          >
            <Form.Item
              name="codigo"
              rules={[{ required: true, message: "Ingresa el código" }]}
            >
              <Input
                placeholder="Código de rastreo"
                style={{ minWidth: 220 }}
              />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" loading={isFetching}>
                Consultar
              </Button>
            </Form.Item>
          </Form>
          {isError && (
            <Typography.Paragraph type="danger" style={{ margin: 0 }}>
              No se pudo consultar. Intenta de nuevo.
            </Typography.Paragraph>
          )}
          {codigo && data?.status === "success" && !enc && (
            <Typography.Paragraph style={{ margin: 0 }}>
              No hay resultados para ese código.
            </Typography.Paragraph>
          )}
          {enc && (
            <Typography.Paragraph style={{ margin: 0 }}>
              Estado del envío: datos encontrados (origen / destino en sistema).
              Código: <code>{enc.codigoRastreo}</code>
            </Typography.Paragraph>
          )}
        </Flex>
      </PageContent>
    </LandingLayout>
  );
}
