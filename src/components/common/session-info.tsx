import { useMenuStore } from "@/stores/menu-store";
import { esAdministrador } from "@/lib/auth/roles";
import { Avatar, Space, Tag, Typography } from "antd";
import { useSession } from "@/hooks/use-session";
const { Text } = Typography;

export default function SessionInfo({
  onOpenPerfil,
}: {
  onOpenPerfil?: () => void;
}) {
  const isCollapsed = useMenuStore((state) => state.isCollapsed);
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
      className={
        onOpenPerfil
          ? "flex w-full cursor-pointer justify-center"
          : "flex w-full justify-center"
      }
      title={onOpenPerfil ? "Mi perfil" : undefined}
      onClick={onOpenPerfil}
    >
      <Space wrap size={1} className="my-14 flex flex-col items-center">
        <Avatar
          className="motion-preset-shrink rounded-full border-4 border-yellow-400 "
          size={isCollapsed ? 35 : 80}
          src={sessionData?.user.foto}
        />
        {!isCollapsed && (
          <Space direction="vertical" className="items-center gap-1">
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
                className="w-16 rounded-md text-center text-xs font-semibold"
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
