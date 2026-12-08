import { MessageHolder } from "@/components/common/message-holder";
import { ModalHolder } from "@/components/common/modal-holder";
import { NotificationHolder } from "@/components/common/notification-holder";
import { useThemeStore } from "@/stores/theme-store";
import { ThemeSync } from "@/utils/theme-sync";
import EmptyCustomized from "@/components/common/empty";
import { QueryProvider } from "@/utils/query-provider";
import { AuthProvider } from "@/auth/auth-provider";
import "../styles/globals.css";
import { Outlet, Link, createRootRoute } from "@tanstack/react-router";
import { ConfigProvider, Result, Button } from "antd";
import locale from "antd/locale/es_ES";
import dayjs from "dayjs";
import "dayjs/locale/es";
import type { ReactNode } from "react";
dayjs.locale("es");

function RootLayout({ children }: { children: ReactNode }) {
  return <ThemedRoot>{children}</ThemedRoot>;
}

function ThemedRoot({ children }: { children: ReactNode }) {
  const themeConfig = useThemeStore((state) => state.themeConfig);

  return (
    <ConfigProvider
      locale={locale}
      renderEmpty={() => <EmptyCustomized />}
      theme={themeConfig}
    >
      <ThemeSync />
      <AuthProvider />
      <MessageHolder />
      <ModalHolder />
      <NotificationHolder />
      <QueryProvider>{children}</QueryProvider>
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
  notFoundComponent: NotFound,
  component: () => (
    <RootLayout>
      <Outlet />
    </RootLayout>
  ),
});
