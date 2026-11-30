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
    /*
      Skill tooling, not app code. These are standalone CommonJS and ESM
      scripts run by hand, so every one of them tripped
      @typescript-eslint/no-require-imports for using the module system it is
      actually written in. Fifteen errors, none of them about this app.
    */
    ".claude/**",
  ]),
]);

export default eslintConfig;
