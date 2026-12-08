import { useMenuStore } from "@/stores/menu-store";
import { esAdministrador } from "@/lib/auth/roles";
import { Avatar, Space, Tag, Typography, theme } from "antd";
import { useSession } from "@/hooks/use-session";
import styles from "./session-info.module.css";
const { Text } = Typography;

export default function SessionInfo({
  onOpenPerfil,
}: {
  onOpenPerfil?: () => void;
}) {
  const isCollapsed = useMenuStore((state) => state.isCollapsed);
  const { token } = theme.useToken();
  // The /_app guard guarantees a session here, so there is no loading state.
  const { data: sessionData } = useSession();

  function capitalizeFirstLetter(string: string | undefined) {
    if (string === undefined) {
      return "";
    }
    return string
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  return (
    <div
      className={onOpenPerfil ? `${styles.row} ${styles.clickable}` : styles.row}
      title={onOpenPerfil ? "Mi perfil" : undefined}
      onClick={onOpenPerfil}
    >
      <Space wrap size={1} className={styles.info}>
        <Avatar
          className={styles.avatar}
          style={{ borderColor: token.colorPrimary }}
          size={isCollapsed ? 35 : 80}
          src={sessionData?.user.foto}
        />
        {!isCollapsed && (
          <Space direction="vertical" className={styles.name}>
            <Text>
              {capitalizeFirstLetter(sessionData?.user.nombres.split(" ")[0])}{" "}
              {capitalizeFirstLetter(sessionData?.user.apellidos.split(" ")[0])}
            </Text>
            {sessionData?.user && (
              <Tag
                color={
                  esAdministrador(sessionData?.user.rol)
                    ? "cyan-inverse"
                    : sessionData?.user.rol === "USER"
                    ? "gold-inverse"
                    : "volcano-inverse"
                }
                className={styles.roleTag}
              >
                {sessionData?.user.rol}
              </Tag>
            )}
          </Space>
        )}
      </Space>
    </div>
  );
}
