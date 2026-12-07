import React from "react";
import AppHeader from "@/components/common/appheader";
import type { MenuProps } from "antd";
import { Layout, Menu, theme, FloatButton } from "antd";
import { useMenuStore } from "@/stores/menu-store";
import { useSession } from "@/hooks/use-session";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AsistenteFab, AsistenteSheet } from "@/features/asistente";
import { PerfilDrawer } from "@/features/perfil";
import { SoporteFab, SoporteDrawer } from "@/features/soporte";
import { AccountingIcon } from "../ui/icons/accounting-icons";
import { ChartIcon } from "../ui/icons/chart-icon";
import { HomeIcon } from "../ui/icons/home-icon";
import { LuggageIcon } from "../ui/icons/luggage-icon";
import { TicketIcon } from "../ui/icons/ticker-icon";
import { ArrowUp, Bus, FileText, Map } from "lucide-react";

const { Header, Sider, Content, Footer } = Layout;

const siderStyle: React.CSSProperties = {
  overflow: "auto",
  height: "100vh",
  position: "sticky",
  insetInlineStart: 0,
  top: 0,
  scrollbarWidth: "thin",
  scrollbarGutter: "stable",
};

interface LayoutProps {
  children: React.ReactNode;
}

type MenuItem = Required<MenuProps>["items"][number];
function getItem(
  label: React.ReactNode,
  key: React.Key,
  icon?: React.ReactNode,
): MenuItem {
  return {
    key,
    icon,
    label,
  } as MenuItem;
}

const items: MenuItem[] = [
  getItem("Dashboard", "dashboard", <HomeIcon />),
  getItem("Pasajes", "pasajes", <TicketIcon />),
  getItem("Encomiendas", "encomiendas", <LuggageIcon />),
  getItem("Bus Conductor", "programacion/bus-conductor", <Bus size={16} />),
  getItem("Comprobantes", "programacion/comprobantes", <FileText size={16} />),
  getItem("Viajes", "programacion/viajes", <Map size={16} />),
  getItem("Contable", "contable", <AccountingIcon />),
  getItem("Administración", "administracion", <ChartIcon />),
];

export default function AppLayout({ children }: LayoutProps) {
  const selectedKey = useMenuStore((state) => state.selectedKey);
  const setSelectedKey = useMenuStore((state) => state.setSelectedKey);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: session } = useSession();
  const [asistenteOpen, setAsistenteOpen] = useState(false);
  const [perfilOpen, setPerfilOpen] = useState(false);
  const [soporteOpen, setSoporteOpen] = useState(false);

  useEffect(() => {
    if (pathname.startsWith("/viaje/")) {
      setSelectedKey("pasajes");
      return;
    }
    const seg = pathname.replace(/^\//, "");
    if (seg) {
      setSelectedKey(seg);
    }
  }, [pathname, setSelectedKey]);
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const currentItem = items.find(
    (item) => item !== null && item.key === selectedKey,
  );
  const pageTitle =
    currentItem && currentItem.type !== "divider"
      ? String(currentItem.label)
      : "";

  return (
    <Layout hasSider>
      <Sider breakpoint="lg" style={siderStyle}>
        <AppHeader onOpenPerfil={() => setPerfilOpen(true)} />
        <Menu
          mode="inline"
          selectable={true}
          selectedKeys={[selectedKey]}
          items={
            session?.user?.rol === "ADMIN"
              ? items
              : items.filter(
                  (item) =>
                    item?.key !== "administracion" && item?.key !== "contable"
                )
          }
          onSelect={(item) => {
            setSelectedKey(String(item.key));
            void navigate({ to: `/${String(item.key)}` });
          }}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: 0, background: colorBgContainer }}>
          <div className="flex w-full items-center justify-between">
            <h3 className="text-xl font-bold text-primary">{pageTitle}</h3>
          </div>
        </Header>
        <Content style={{ margin: "24px 16px 0", overflow: "initial" }}>
          {children}
        </Content>
        <FloatButton.BackTop
          icon={<ArrowUp size={20} />}
        />
        <AsistenteFab onClick={() => setAsistenteOpen(true)} />
        <AsistenteSheet
          open={asistenteOpen}
          onClose={() => setAsistenteOpen(false)}
        />
        <SoporteFab onClick={() => setSoporteOpen(true)} />
        <SoporteDrawer
          open={soporteOpen}
          onClose={() => setSoporteOpen(false)}
        />
        <PerfilDrawer open={perfilOpen} onClose={() => setPerfilOpen(false)} />
        <Footer style={{ textAlign: "center" }} />
      </Layout>
    </Layout>
  );
}
