import { MessageHolder } from "@/components/common/message-holder";
import { NotificationHolder } from "@/components/common/notification-holder";
import { useThemeStore } from "@/stores/theme-store";
import { ThemeSync } from "@/utils/theme-sync";
import EmptyCustomized from "@/components/common/empty";
import { TrpcProvider } from "@/utils/trpc-provider";
import { fetchSession } from "@/server/fns/auth";
import "../styles/globals.css";
import {
  Outlet,
  Link,
  createRootRoute,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { ConfigProvider, Result, Button, theme } from "antd";
import locale from "antd/locale/es_ES";
import dayjs from "dayjs";
import "dayjs/locale/es";
import type { ReactNode } from "react";
dayjs.locale("es");

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootLayout({ children }: { children: ReactNode }) {
  return <ThemedRoot>{children}</ThemedRoot>;
}

function ThemedRoot({ children }: { children: ReactNode }) {
  const { defaultAlgorithm, darkAlgorithm } = theme;
  const theming = useThemeStore((state) => state.theme);

  return (
    <ConfigProvider
      locale={locale}
      renderEmpty={() => <EmptyCustomized />}
      theme={{
        components: {
          Slider: {
            handleColor: "#d9d9d9",
            handleActiveColor: "#8c8c8c",
            handleSizeHover: 10,
          },
        },
        token: {
          colorPrimary: "#FAAD14",
        },
        algorithm: theming === "dark" ? darkAlgorithm : defaultAlgorithm,
      }}
    >
      <ThemeSync />
      <MessageHolder />
      <NotificationHolder />
      <TrpcProvider>{children}</TrpcProvider>
    </ConfigProvider>
  );
}

function NotFound() {
  return (
    <Result
      status="404"
      title="Página no encontrada"
      subTitle="El enlace que abriste no existe o cambió de lugar."
      extra={
        <Link to="/login">
          <Button type="primary">Volver al inicio</Button>
        </Link>
      }
    />
  );
}

export const Route = createRootRoute({
  // Session is resolved on the server for the first render and reused by client
  // navigations, so guards never flash an empty shell.
  beforeLoad: async () => ({ session: await fetchSession() }),
  head: () => ({
    meta: [
      {
        title: "Exaya - Tu Solución Integral de Gestión de Transportes",
      },
      {
        name: "description",
        content:
          "Optimiza la gestión de transporte de tu empresa con Exaya. Analíticas en tiempo real, seguridad, actualizaciones, soporte de primera e integrado con Inteligencia Artificial",
      },
      {
        property: "og:title",
        content: "Exaya - Solución de Gestión Empresarial a Medida",
      },
      {
        property: "og:description",
        content:
          "Optimiza la gestión de transporte de pasajeros con Exaya. Analíticas en tiempo real, seguridad, actualizaciones y soporte de primera.",
      },
      { property: "og:type", content: "website" },
      {
        property: "og:image",
        content: "https://i.ibb.co/MftqMm5/Exaya-OG-Image.jpg",
      },
      { property: "og:url", content: "https://exaya.vercel.app" },
    ],
    links: [
      {
        rel: "icon",
        href: "https://cdn-icons-png.flaticon.com/128/10351/10351661.png",
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Dancing+Script:wght@700&family=Inter:wght@300;600;800&display=swap",
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
  component: () => (
    <RootLayout>
      <Outlet />
    </RootLayout>
  ),
});
