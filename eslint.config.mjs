import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The generated exhibit page calls this component after appending its source.
  {
    files: ["portfolio-source/versions/card-exhibit.js"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { varsIgnorePattern: "^SongyueExhibit$" }],
    },
  },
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
    "public/editions/portfolio/**",
  ]),
]);

export default eslintConfig;

