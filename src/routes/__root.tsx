import { MessageHolder } from "@/components/common/message-holder";
import { NotificationHolder } from "@/components/common/notification-holder";
import { useThemeStore } from "@/stores/theme-store";
import { ThemeSync } from "@/utils/theme-sync";
import EmptyCustomized from "@/components/common/empty";
import { QueryProvider } from "@/utils/query-provider";
import { AuthProvider } from "@/auth/auth-provider";
import "../styles/globals.css";
import {
  Outlet,
  Link,
  createRootRoute,
} from "@tanstack/react-router";
import { ConfigProvider, Result, Button, theme } from "antd";
import locale from "antd/locale/es_ES";
import dayjs from "dayjs";
import "dayjs/locale/es";
import type { ReactNode } from "react";
import { useMemo } from "react";
dayjs.locale("es");

function RootLayout({ children }: { children: ReactNode }) {
  return <ThemedRoot>{children}</ThemedRoot>;
}

function ThemedRoot({ children }: { children: ReactNode }) {
  const { defaultAlgorithm, darkAlgorithm } = theme;
  const theming = useThemeStore((state) => state.theme);
  const isDark = theming === "dark";

  // App chrome (header + sider) follows the algorithm: one step above black in
  // dark mode, the layout gray in light mode. Values come from the design
  // tokens, not hand-picked colors. Menu paints its own `itemBg` on top of the
  // sider, so it has to match or the nav items float on a lighter panel.
  const { layout: layoutTokens, menu: menuTokens } = useMemo(() => {
    const { colorBgElevated, colorBgLayout } = theme.getDesignToken({
      algorithm: isDark ? darkAlgorithm : defaultAlgorithm,
      token: { colorPrimary: "#FAAD14" },
    });
    const bg = isDark ? colorBgElevated : colorBgLayout;
    return {
      layout: { headerBg: bg, siderBg: bg },
      menu: { itemBg: bg, subMenuItemBg: bg },
    };
  }, [isDark, darkAlgorithm, defaultAlgorithm]);

  return (
    <ConfigProvider
      locale={locale}
      renderEmpty={() => <EmptyCustomized />}
      theme={{
        components: {
          Layout: layoutTokens,
          Menu: menuTokens,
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
      <AuthProvider />
      <MessageHolder />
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
