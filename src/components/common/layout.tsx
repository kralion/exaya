import React from "react";
import AppHeader from "@/components/common/appheader";
import { CloseOutlined, MenuFoldOutlined, MenuOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import type { MenuProps } from "antd";
import { Button, Layout, Menu, FloatButton } from "antd";
import { useMenuStore } from "@/stores/menu-store";
import { esAdministrador } from "@/lib/auth/roles";
import { useSession } from "@/hooks/use-session";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AsistenteFab, AsistenteSheet } from "@/features/asistente";
import { PerfilDrawer } from "@/features/perfil";
import { SoporteFab, SoporteDrawer } from "@/features/soporte";
import { ThemeToggleFab } from "@/components/common/theme-toggle-fab";
import styles from "./layout.module.css";

import {
  UpOutlined,
  CarOutlined,
  CalculatorOutlined,
  FileTextOutlined,
  HomeOutlined,
  InboxOutlined,
  EnvironmentOutlined,
  TagsOutlined,
} from "@ant-design/icons";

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
  getItem("Dashboard", "dashboard", <HomeOutlined />),
  getItem("Pasajes", "pasajes", <TagsOutlined />),
  getItem("Encomiendas", "encomiendas", <InboxOutlined />),
  getItem("Comprobantes", "programacion/comprobantes", <FileTextOutlined />),
  getItem("Viajes", "programacion/viajes", <EnvironmentOutlined />),
  getItem("Contable", "contable", <CalculatorOutlined />),
  getItem("Administracion", "administracion", <CarOutlined />),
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
  const [floatOpen, setFloatOpen] = useState(false);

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
    <Layout hasSider style={{ height: "100vh" }}>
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
      <Layout style={{ height: "100%" }}>
        <Header style={{ padding: 0 }}>
          <div className={styles.headerRow}>
            <div className={styles.headerTitle}>
              <Button
                type="text"
                onClick={() => setCollapsed((c) => !c)}
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              />
              <h3 className={styles.pageTitle}>{pageTitle}</h3>
            </div>
          </div>
        </Header>
        <Content style={{ margin: "24px 16px 0", overflow: "initial" }}>
          {children}
        </Content>
        <FloatButton.Group
          open={floatOpen}
          trigger="click"
          shape="circle"
          icon={floatOpen ? <CloseOutlined /> : <MenuOutlined />}
          onOpenChange={setFloatOpen}
        >
          <AsistenteFab onClick={() => setAsistenteOpen(true)} />
          <ThemeToggleFab />
          <SoporteFab onClick={() => setSoporteOpen(true)} />
          <FloatButton
            type="primary"
            icon={<UpOutlined />}
            tooltip="Subir"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          />
        </FloatButton.Group>
        <AsistenteSheet
          open={asistenteOpen}
          onClose={() => setAsistenteOpen(false)}
        />
        <SoporteDrawer
          open={soporteOpen}
          onClose={() => setSoporteOpen(false)} />
        <PerfilDrawer open={perfilOpen} onClose={() => setPerfilOpen(false)} />
        <Footer style={{ textAlign: "center" }} />
      </Layout>
    </Layout>
  );
}
