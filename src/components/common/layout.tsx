import React from "react";
import AppHeader from "@/components/common/appheader";
import { MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import type { MenuProps } from "antd";
import { Layout, Menu, FloatButton } from "antd";
import { useMenuStore } from "@/stores/menu-store";
import { esAdministrador } from "@/lib/auth/roles";
import { useSession } from "@/hooks/use-session";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AsistenteFab, AsistenteSheet } from "@/features/asistente";
import { PerfilDrawer } from "@/features/perfil";
import { SoporteFab, SoporteDrawer } from "@/features/soporte";
import {
  ArrowUp,
  Bus,
  Calculator,
  FileText,
  Home,
  Luggage,
  Map,
  Ticket,
} from "lucide-react";

const { Header, Sider, Content, Footer } = Layout;

// Mismo breakpoint que usa el Sider de antd (lg): por debajo de esto el
// sidebar se superpone al contenido en vez de comprimirlo.
const MOBILE_SIDER_QUERY = "(max-width: 991.98px)";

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
  icon?: React.ReactNode
): MenuItem {
  return {
    key,
    icon,
    label,
  } as MenuItem;
}

const items: MenuItem[] = [
  getItem("Dashboard", "dashboard", <Home size={16} />),
  getItem("Pasajes", "pasajes", <Ticket size={16} />),
  getItem("Encomiendas", "encomiendas", <Luggage size={16} />),
  getItem("Comprobantes", "programacion/comprobantes", <FileText size={16} />),
  getItem("Viajes", "programacion/viajes", <Map size={16} />),
  getItem("Contable", "contable", <Calculator size={16} />),
  getItem("Administracion", "administracion", <Bus size={16} />),
];

export default function AppLayout({ children }: LayoutProps) {
  const selectedKey = useMenuStore((state) => state.selectedKey);
  const setSelectedKey = useMenuStore((state) => state.setSelectedKey);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: session } = useSession();
  const [asistenteOpen, setAsistenteOpen] = useState(false);
  const [perfilOpen, setPerfilOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [soporteOpen, setSoporteOpen] = useState(false);

  useEffect(() => {
    if (pathname.startsWith("/viaje/")) {
      setSelectedKey("pasajes");
      return;
    }
    const seg = pathname.replace(/^\//, "");
    setSelectedKey(seg || "dashboard");
  }, [pathname, setSelectedKey]);
  const currentItem = items.find(
    (item) => item !== null && item.key === selectedKey
  );
  const pageTitle =
    currentItem &&
    currentItem.type !== "divider" &&
    typeof currentItem.label === "string"
      ? currentItem.label
      : "";

  return (
    <Layout hasSider>
      <Sider
        className="app-sider-overlay"
        breakpoint="lg"
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        collapsedWidth="0"
        style={siderStyle}
      >
        <AppHeader onOpenPerfil={() => setPerfilOpen(true)} />
        <Menu
          mode="inline"
          selectable={true}
          selectedKeys={[selectedKey]}
          items={
            esAdministrador(session?.user?.rol)
              ? items
              : items.filter(
                  (item) =>
                    item?.key !== "administracion" && item?.key !== "contable"
                )
          }
          onSelect={(item) => {
            setSelectedKey(String(item.key));
            const key = String(item.key);
            void navigate({ to: key === "dashboard" ? "/" : `/${key}` });
            // En móvil el menú tapa el contenido, así que se cierra al elegir.
            if (window.matchMedia(MOBILE_SIDER_QUERY).matches) {
              setCollapsed(true);
            }
          }}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: 0 }}>
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                className="flex items-center justify-center w-8 h-8 rounded hover:bg-gray-100"
              >
                {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              </button>
              <h3 className="text-xl font-bold">{pageTitle}</h3>
            </div>
          </div>
        </Header>
        <Content style={{ margin: "24px 16px 0", overflow: "initial" }}>
          {children}
        </Content>
        <FloatButton.Group shape="circle">
          <FloatButton.BackTop
            visibilityHeight={0}
            icon={<ArrowUp size={20} />}
          />
          <AsistenteFab onClick={() => setAsistenteOpen(true)} />
          <SoporteFab onClick={() => setSoporteOpen(true)} />
        </FloatButton.Group>
        <AsistenteSheet
          open={asistenteOpen}
          onClose={() => setAsistenteOpen(false)}
        />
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
