import js from "@eslint/js";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

/**
 * The shared packages.
 *
 * ESLint 9 needs a flat config and finds this one by walking up from each package, so the seven
 * packages do not each carry a copy. The apps keep their own configs, which are found first and
 * add the React rules they need.
 *
 * Rules stay close to recommended on purpose: these are small, pure TypeScript libraries, and a
 * lint that argues about style in a package nobody is editing is a lint people learn to ignore.
 */
export default defineConfig([
  globalIgnores([
    "**/dist/**",
    "**/node_modules/**",
    "**/.expo/**",
    // packages/contracts/src/api/test-schema*.ts are orphans: nothing imports them and they
    // export nothing. They look like leftovers from someone trying zod out. They are ignored
    // rather than deleted, because deleting is the owner's call, and they should go.
    "**/test-schema*.ts",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      // These packages had no working lint until now, so the first run found years of `any`.
      // Each one is a real finding and each needs its own look, which is not the same job as
      // getting the gate working, so they stay visible rather than blocking. The web app keeps
      // its react-hooks findings as warnings for the same reason.
      "@typescript-eslint/no-explicit-any": "warn",
      // A parameter named with a leading underscore is unused on purpose, which is the normal
      // way to keep a callback's shape.
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
]);
