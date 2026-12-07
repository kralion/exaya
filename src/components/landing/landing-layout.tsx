import { useSession } from "@/hooks/use-session";
import { landingMedia } from "@/shared/landing/media";
import {
  MenuOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import { Link } from "@tanstack/react-router";
import {
  Button,
  Col,
  Divider,
  Drawer,
  Flex,
  Grid,
  Image,
  Layout,
  Menu,
  Row,
  Space,
  Typography,
  theme,
} from "antd";
import type { MenuProps } from "antd";
import { useState } from "react";
import type { ReactNode } from "react";
import { containerStyle } from "./container";

const { Header, Content, Footer } = Layout;
const { Text, Title, Paragraph } = Typography;

const footerGroups = [
  {
    title: "Producto",
    links: [
      { label: "Inicio", to: "/" },
      { label: "Rastreo", to: "/encomiendas/rastreo" },
      { label: "Boletos", to: "/boletos" },
    ],
  },
  {
    title: "Contacto",
    links: [
      { label: "Escríbenos", to: "/contacto" },
      { label: "WhatsApp", href: "https://wa.me/+51914019629" },
    ],
  },
] as const;

const menuItems = [
  { key: "funciones", label: "Funciones", to: "/", hash: "funciones" },
  { key: "membresias", label: "Membresías", to: "/", hash: "membresias" },
  { key: "rastreo", label: "Rastreo", to: "/encomiendas/rastreo" },
  { key: "boletos", label: "Comprar online", to: "/boletos" },
  { key: "contacto", label: "Contacto", to: "/contacto" },
] as const;

export default function LandingLayout({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const [menuOpen, setMenuOpen] = useState(false);
  const access = session ? "/dashboard" : "/login";
  const isMobile = screens.lg === false;
  const closeMenu = () => setMenuOpen(false);

  const drawerItems: MenuProps["items"] = menuItems.map((item) => ({
    key: item.key,
    label: (
      <Link to={item.to} hash={"hash" in item ? item.hash : undefined}>
        {item.label}
      </Link>
    ),
  }));

  return (
    <Layout>
      <Typography.Link
        href="#main"
        style={{ position: "absolute", left: -9999 }}
      >
        Saltar al contenido
      </Typography.Link>

      <Header
        style={{
          position: "sticky",
          top: 0,
          borderRadius: 20,
          zIndex: 10,
          margin: 10,
          background: token.colorBgContainer,
        }}
      >
        <Flex align="center" justify="space-between" style={containerStyle}>
          <Link to="/" aria-label="Exaya, inicio">
            <Flex align="center" gap={8}>
              <Image
                src={landingMedia.logo}
                alt="Exaya"
                width={40}
                preview={false}
              />
              <Title
                level={3}
                className="font-['Black_Ops_One',sans-serif]"
                style={{ margin: 0 }}
              >
                Exaya
              </Title>
            </Flex>
          </Link>

          {isMobile ? (
            <Button
              aria-label="Abrir menú"
              icon={<MenuOutlined />}
              onClick={() => setMenuOpen(true)}
            />
          ) : (
            <Space size={8} wrap>
              <Link to="/encomiendas/rastreo">
                <Button aria-label="Rastreo" icon={<SearchOutlined />} />
              </Link>
              <Link to="/boletos">
                <Button
                  aria-label="Comprar online"
                  icon={<ShoppingCartOutlined />}
                />
              </Link>
              <Link to={access}>
                <Button>{session ? "Panel" : "Ingresar"}</Button>
              </Link>
              <Link to="/contacto">
                <Button type="primary">Agendar una demo</Button>
              </Link>
            </Space>
          )}
        </Flex>
      </Header>

      <Drawer
        title="Menú"
        placement="right"
        open={menuOpen}
        onClose={closeMenu}
      >
        <Flex vertical gap={16}>
          <Menu mode="inline" items={drawerItems} onClick={closeMenu} />

          <Divider style={{ margin: 0 }} />

          <Space direction="vertical" size={8} style={{ width: "100%" }}>
            <Link to={access} onClick={closeMenu}>
              <Button block>{session ? "Ir al panel" : "Ingresar"}</Button>
            </Link>
            <Link to="/contacto" onClick={closeMenu}>
              <Button block type="primary">
                Agendar una demo
              </Button>
            </Link>
          </Space>
        </Flex>
      </Drawer>

      <Content id="main">{children}</Content>

      <Footer style={{ paddingInline: 0 }}>
        <div style={containerStyle}>
          <Flex vertical gap={24}>
            <Row gutter={[32, 32]}>
              <Col xs={24} md={10}>
                <Space direction="vertical" size={8}>
                  <Space size={8}>
                    <Image
                      src={landingMedia.logo}
                      alt="Exaya"
                      width={24}
                      preview={false}
                    />
                    <Text strong>Exaya</Text>
                  </Space>
                  <Paragraph
                    type="secondary"
                    style={{ margin: 0, maxWidth: 320 }}
                  >
                    Gestión de pasajes, encomiendas y caja para empresas de
                    transporte interprovincial.
                  </Paragraph>
                </Space>
              </Col>

              {footerGroups.map((group) => (
                <Col key={group.title} xs={12} md={7}>
                  <Space direction="vertical" size={4}>
                    <Text strong>{group.title}</Text>
                    {group.links.map((link) =>
                      "href" in link ? (
                        <Typography.Link
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {link.label}
                        </Typography.Link>
                      ) : (
                        <Link key={link.to} to={link.to}>
                          {link.label}
                        </Link>
                      )
                    )}
                  </Space>
                </Col>
              ))}
            </Row>

            <Divider style={{ margin: 0 }} />

            <Flex justify="space-between" wrap gap={8}>
              <Text type="secondary">© {new Date().getFullYear()} Exaya</Text>
              <Space size={16}>
                <Link to={access}>{session ? "Panel" : "Ingresar"}</Link>
                <Text type="secondary">Lima, Perú</Text>
              </Space>
            </Flex>
          </Flex>
        </div>
      </Footer>
    </Layout>
  );
}
