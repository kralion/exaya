import eslint from "@eslint/js";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "node_modules/**",
      ".output/**",
      "dist/**",
      "src/routeTree.gen.ts",
      // Serverless: corren fuera de Vite (Node en Netlify, Deno en Supabase) y
      // dependen de `process.env`/`Deno`, que las reglas de este config no conocen.
      "netlify/functions/**",
      "supabase/functions/**",
      "src/server/generated/**",
      // Generado por el script de tipos de la Data API: no se edita ni se lintea
      "src/types/public.types.ts",
      "coverage/**",
      "eslint.config.js",
      // Tooling / config files: CommonJS patterns and `any` are intentional
      "tailwind.config.ts",
      "postcss.config.cjs",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: ["**/*.{ts,tsx}"],
  })),
  {
    files: ["src/**/*.{ts,tsx}"],
    ...react.configs.flat["jsx-runtime"],
    plugins: {
      react,
    },
    settings: {
      react: {
        version: "18.3",
      },
    },
  },
  reactHooks.configs.flat.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      "react-refresh": reactRefresh,
    },
    rules: {
      // Valid patterns in forms (sync form fields from query); revisit incrementally
      "react-hooks/set-state-in-effect": "warn",
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "no-constant-binary-expression": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "warn",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-enum-comparison": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "@typescript-eslint/no-floating-promises": "warn",
      "@typescript-eslint/no-misused-promises": "warn",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    // Routes, components and hooks reach a feature only through its index.
    // Server code is the composition root that wires each feature's api/ routers.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/**", "src/features/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/features/*/components/**",
                "@/features/*/api/**",
                "@/features/*/*/components/**",
                "@/features/*/*/api/**",
              ],
              message:
                "Importa desde el index de la feature (@/features/<nombre>), no desde sus archivos internos.",
            },
          ],
        },
      ],
    },
  },
  {
    // A feature never imports another feature (sibling or sub-feature) and
    // never reaches into its own internals from outside its folder.
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*", "@/features/*/**"],
              message:
                "Una feature no importa de otra. Lo compartido va en src/components/common, src/hooks, src/utils o src/shared.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.{mjs,cjs}"],
    languageOptions: {
      globals: globals.node,
    },
  }
);
