import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // These classic-script fragments are built and tested as a separate standalone app.
    "portfolio-source/starlit/gallery/**",
    "portfolio-source/starlit/sound/**",
    "public/editions/starlit/**",
  ]),
]);

export default eslintConfig;

