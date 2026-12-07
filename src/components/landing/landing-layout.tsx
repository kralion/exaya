import { useSession } from "@/hooks/use-session";
import { useThemeStore } from "@/stores/theme-store";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import styles from "./landing.module.css";

export const navLinks = [
  { label: "Funciones", to: "/features" },
  { label: "Membresías", to: "/planes" },
  { label: "Rastreo", to: "/encomiendas/rastreo" },
  { label: "Contacto", to: "/contacto" },
] as const;

const footerLinks = [
  { label: "Funciones", to: "/features" },
  { label: "Membresías", to: "/planes" },
  { label: "Rastreo", to: "/encomiendas/rastreo" },
  { label: "Contacto", to: "/contacto" },
] as const;

function ThemeButton() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label={isDark ? "Cambiar al tema claro" : "Cambiar al tema oscuro"}
      onClick={() => setTheme(isDark ? "defaultAlgorithm" : "dark")}
    >
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
          </>
        ) : (
          <path d="M20.2 14.6A8.4 8.4 0 1 1 9.4 3.8a6.6 6.6 0 0 0 10.8 10.8Z" />
        )}
      </svg>
    </button>
  );
}

export default function LandingLayout({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const access = session ? "/dashboard" : "/login";

  return (
    <div className={styles.landing}>
      <a href="#main" className={styles.skip}>
        Saltar al contenido
      </a>

      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerInner}`}>
          <Link to="/" className={styles.brand} aria-label="Exaya, inicio">
            <span className={styles.brandMark} aria-hidden="true">
              E
            </span>
            <span className={styles.brandName}>Exaya</span>
            <span className={styles.brandMeta}>Transporte interprovincial</span>
          </Link>

          <nav className={styles.navLinks} aria-label="Principal">
            {navLinks.map((link) => (
              <Link key={link.to} to={link.to} className={styles.navLink}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className={styles.navActions}>
            <ThemeButton />

            <Link
              to={access}
              className={`${styles.navLink} ${styles.navLogin}`}
            >
              {session ? "Panel" : "Ingresar"}
            </Link>

            <Link
              to="/contacto"
              className={`${styles.btn} ${styles.btnPrimary} ${styles.navCta}`}
            >
              Agendar una demo
            </Link>

            <button
              type="button"
              className={styles.menuButton}
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
              aria-controls="landing-menu"
              onClick={() => setOpen(!open)}
            >
              <span className={styles.menuBar} aria-hidden="true" />
              <span className={styles.menuBar} aria-hidden="true" />
            </button>
          </div>
        </div>

        {open ? (
          <div className={styles.mobilePanel} id="landing-menu">
            <div className={styles.shell}>
              <nav className={styles.mobileLinks} aria-label="Menú">
                {navLinks.map((link, index) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={styles.mobileLink}
                    style={{ animationDelay: `${index * 55}ms` }}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className={styles.mobileActions}>
                <Link
                  to={access}
                  className={`${styles.btn} ${styles.btnGhost}`}
                  onClick={() => setOpen(false)}
                >
                  {session ? "Ir al panel" : "Iniciar sesión"}
                </Link>
                <Link
                  to="/contacto"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={() => setOpen(false)}
                >
                  Agendar una demo
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main id="main">{children}</main>

      <footer className={styles.footer}>
        <div className={styles.shell}>
          <div className={styles.footerTop}>
            <div className={styles.footerBrand}>
              <Link to="/" className={styles.brand}>
                <span className={styles.brandMark} aria-hidden="true">
                  E
                </span>
                <span className={styles.brandName}>Exaya</span>
              </Link>
              <p className={styles.footerNote}>
                Gestión de pasajes, encomiendas y caja para empresas de
                transporte interprovincial.
              </p>
            </div>

            <nav className={styles.footerLinks} aria-label="Pie de página">
              {footerLinks.map((link) => (
                <Link key={link.to} to={link.to} className={styles.footerLink}>
                  {link.label}
                </Link>
              ))}
              <a
                href="https://wa.me/+51914019629"
                className={styles.footerLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <Link to={access} className={styles.footerLink}>
                {session ? "Panel" : "Ingresar"}
              </Link>
            </nav>
          </div>

          <div className={styles.footerBottom}>
            <span>© {new Date().getFullYear()} Exaya</span>
            <span>Lima, Perú</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
