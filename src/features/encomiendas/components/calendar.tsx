import { Calendar, theme, Typography } from "antd";
import type { CalendarMode } from "antd/es/calendar/generateCalendar";
import type { Dayjs } from "dayjs";
import type React from "react";
import styles from "./calendar.module.css";

const onPanelChange = (value: Dayjs, mode: CalendarMode) => {
  console.log(value.format("YYYY-MM-DD"), mode);
};
const { Title } = Typography;

export function AvailableCalendar() {
  const { token } = theme.useToken();

  const wrapperStyle: React.CSSProperties = {
    width: 300,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
  };

  return (
    <div className={styles.wrapper}>
      <Title level={5}>Checker de Disponibilidad </Title>
      <Calendar
        cellRender={(value) => {
          return (
            <div className={styles.dot}>
              <div className={styles.dotInner} style={{ backgroundColor: token.colorInfo }}></div>
            </div>
          );
        }}
        className={styles.calendar}
        style={wrapperStyle}
        fullscreen={false}
        onSelect={(value: Dayjs) => alert(value.format("YYYY-MM-DD"))}
        onPanelChange={onPanelChange}
      />
    </div>
  );
}
