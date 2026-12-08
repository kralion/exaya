import { GlobalOutlined } from "@ant-design/icons";
import { theme } from "antd";
import styles from "./footer.module.css";

export default function Footer() {
  const { token } = theme.useToken();

  return (
    <footer
      className={styles.footer}
      style={{ backgroundColor: token.colorBgLayout, color: token.colorText }}
    >
      <div className={styles.container}>
        <a className={styles.brand}>
          <img
            src="https://cdn-icons-png.flaticon.com/128/10351/10351661.png"
            width={30}
            height={30}
            className={styles.logo}
            alt="logo"
          />
          <span className={styles.name}>Exaya</span>
        </a>
        <p
          className={styles.copy}
          style={{
            color: token.colorTextSecondary,
            borderColor: token.colorBorderSecondary,
          }}
        >
          © {new Date().getFullYear()} Exaya —
          <a
            href="https://brayan-paucar.framer.website"
            className={styles.author}
            rel="noopener noreferrer"
            target="_blank"
          >
            @Brayan Paucar
          </a>
        </p>
        <span className={styles.social}>
          <a
            href="https://twitter.com/brayanpaucar_"
            rel="noopener noreferrer"
            target="_blank"
            className={styles.socialLink}
          >
            <GlobalOutlined width={30} height={30} />
          </a>
          <a
            href="https://github.com/kralion"
            rel="noopener noreferrer"
            target="_blank"
            className={styles.socialLink}
          >
            <GlobalOutlined width={30} height={30} />
          </a>
        </span>
      </div>
    </footer>
  );
}
