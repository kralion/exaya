/** Planes comerciales, compartidos por la landing y la página de membresías. */
export type Plan = {
  planTitle: string;
  planPrice: string;
  planTimeCharger: string;
  planDescription: string;
  planFeatures: string[];
};

export const planes: Plan[] = [
  {
    planTitle: "Básico",
    planPrice: "S/ 0",
    planTimeCharger: "por mes",
    planDescription: "Ideal para comenzar con funciones esenciales.",
    planFeatures: [
      "Ventas de pasajes",
      "Reportes básicos",
      "Soporte por email",
    ],
  },
  {
    planTitle: "Profesional",
    planPrice: "S/ 49",
    planTimeCharger: "por mes",
    planDescription: "Para operaciones que requieren más control.",
    planFeatures: [
      "Todo lo del plan Básico",
      "Encomiendas",
      "Programación avanzada",
    ],
  },
];
