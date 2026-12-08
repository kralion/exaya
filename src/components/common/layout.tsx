import AppHeader from "@/components/common/appheader";
import ThemeToggle from "@/components/common/theme-toggle";
import { useMenuStore } from "@/stores/menu-store";
import { api } from "@/utils/api";
import { MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import type { MenuProps } from "antd";
import { Button, FloatButton, Layout, Menu, theme, Typography } from "antd";
import { useSignOut, useSession } from "@/hooks/use-session";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import type React from "react";
import { useEffect, useState } from "react";
import { AsistenteFab, AsistenteSheet } from "@/features/asistente";
import { PerfilDrawer } from "@/features/perfil";
import { AccountingIcon } from "../ui/icons/accounting-icons";
import { ChartIcon } from "../ui/icons/chart-icon";
import { HomeIcon } from "../ui/icons/home-icon";
import { LogoutIcon } from "../ui/icons/log-out";
import { LuggageIcon } from "../ui/icons/luggage-icon";
import { PlannerIcon } from "../ui/icons/planner-icon";
import { SupportIcon } from "../ui/icons/support-icon";
import { TicketIcon } from "../ui/icons/ticker-icon";
import { ArrowUp, User } from "lucide-react";
const { Header, Sider, Content } = Layout;
const { Text, Title } = Typography;

// Mismo breakpoint que usa el Sider de antd (lg): por debajo de esto el
// sidebar se superpone al contenido en vez de comprimirlo.
const MOBILE_SIDER_QUERY = "(max-width: 991.98px)";

interface LayoutProps {
  children: React.ReactNode;
}

type MenuItem = Required<MenuProps>["items"][number];
function getItem(
  label: React.ReactNode,
  key: React.Key,
  icon?: React.ReactNode,
  children?: MenuItem[],
  type?: "group"
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
    type,
  } as MenuItem;
}
const items: MenuItem[] = [
  getItem("Dashboard", "dashboard", <HomeIcon />),
  getItem("Pasajes", "pasajes", <TicketIcon />),
  getItem("Encomiendas", "encomiendas", <LuggageIcon />),
  getItem("Planner", "programacion", <PlannerIcon />, [
    getItem("Bus Conductor", "programacion/bus-conductor"),
    getItem("Comprobantes", "programacion/comprobantes"),
    getItem("Viajes", "programacion/viajes"),
  ]),
  getItem("Contable", "contable", <AccountingIcon />),
  getItem("Administración", "administracion", <ChartIcon />),
  getItem("Soporte", "soporte", <SupportIcon />),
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
  const signOut = useSignOut();
  const { data } = api.sedes.getSedeById.useQuery({
    id: session?.user.sedeId ?? "",
  });
  const handleSignOut = () => {
    void signOut();
  };
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  return (
    <Layout className="h-100dvh lg:min-h-screen lg:p-4">
      <Sider
        className="app-sider-overlay z-2  h-fit rounded-xl border-transparent border-opacity-50 shadow-xl dark:border-zinc-800    lg:border-2"
        breakpoint="lg"
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        style={{
          background: colorBgContainer,
        }}
        collapsedWidth="0"
      >
        <div className="h-full overflow-y-auto">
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
                      item?.key !== "administracion" &&
                      item?.key !== "contable"
                  )
            }
            onSelect={(item) => {
              setSelectedKey(String(item.key));
              void navigate({ to: `/${String(item.key)}` });
              // En móvil el menú tapa el contenido, así que se cierra al elegir.
              if (window.matchMedia(MOBILE_SIDER_QUERY).matches) {
                setCollapsed(true);
              }
            }}
          />
          <div className="space-y-1 px-2 pb-2">
            <Button
              type="text"
              className="flex h-10 w-full items-center justify-start gap-2 rounded-lg pl-5 text-left"
              onClick={() => setPerfilOpen(true)}
            >
              <User size={16} />
              Mi perfil
            </Button>
            <Button
              type="text"
              className=" flex h-10 w-full items-center justify-start gap-2 rounded-b-xl rounded-t-lg pl-5   text-left"
              danger
              onClick={handleSignOut}
            >
              <LogoutIcon />
              Salir
            </Button>
          </div>
        </div>
      </Sider>
      <Layout className=" space-y-2 duration-300 lg:ml-4  ">
        <Header
          className=" flex w-full items-center justify-between rounded border-2 border-transparent border-opacity-50 px-3  shadow-md dark:border-zinc-800    lg:rounded-xl  "
          style={{
            background: colorBgContainer,
          }}
        >
          <div className="flex w-full items-center justify-between">
            <Title level={4} style={{ margin: 0 }}>
              Expreso Ayacucho
            </Title>
            <div className="flex items-center gap-2">
              <Text type="secondary" className="text-sm">
                Agencia, {data?.response?.agencia}
              </Text>
              <ThemeToggle />
            </div>
          </div>
        </Header>

        <Content
          style={{
            background: colorBgContainer,
          }}
          className="overflow-x-hidden rounded-lg border-transparent border-opacity-50 bg-purple-100 p-4  pt-10 shadow-lg dark:border-zinc-800 dark:bg-zinc-700 lg:min-h-[620px] lg:border-2  lg:p-6  lg:pt-6"
        >
          {children}
        </Content>
        <FloatButton.BackTop
          className="bottom-20 right-4"
          icon={<ArrowUp size={20} />}
        />
        <AsistenteFab onClick={() => setAsistenteOpen(true)} />
        <AsistenteSheet
          open={asistenteOpen}
          onClose={() => setAsistenteOpen(false)}
        />
        <PerfilDrawer open={perfilOpen} onClose={() => setPerfilOpen(false)} />
      </Layout>
    </Layout>
  );
}
