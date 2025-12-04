import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

const uiFiles = [
  "app/**/*.{js,jsx,ts,tsx}",
  "components/**/*.{js,jsx,ts,tsx}",
  "pages/**/*.{js,jsx,ts,tsx}",
  "src/client/**/*.{js,jsx,ts,tsx}",
];

const serverTypedFiles = [
  "src/server/**/*.ts",
  "lib/**/*.{ts,tsx}",
];

const testFiles = [
  "**/*.{test,spec}.{js,jsx,ts,tsx}",
  "**/__tests__/**/*.{js,jsx,ts,tsx}",
  "tests/**/*.{js,jsx,ts,tsx}",
];

// Build typed configs for server/lib only, downgrade some rules to warnings
const typedConfigs = (tseslint.configs.recommendedTypeChecked ?? []).map((c) => ({
  ...c,
  files: serverTypedFiles,
  languageOptions: {
    ...c.languageOptions,
    parser: tseslint.parser,
    parserOptions: {
      ...c.languageOptions?.parserOptions,
      project: ["./tsconfig.server.json", "./tsconfig.json"],
      tsconfigRootDir: process.cwd(),
    },
  },
  rules: {
    ...c.rules,
    // Noise reducers for internal/local project velocity
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/no-floating-promises": ["warn", { ignoreVoid: true, ignoreIIFE: true }],
    "@typescript-eslint/no-misused-promises": ["warn", { checksVoidReturn: { attributes: false } }],
    "@typescript-eslint/no-unsafe-assignment": "warn",
    "@typescript-eslint/no-unsafe-member-access": "warn",
    "@typescript-eslint/no-unsafe-call": "warn",
    "@typescript-eslint/no-unsafe-return": "warn",
    "@typescript-eslint/no-unsafe-argument": "warn",
    "@typescript-eslint/restrict-template-expressions": "warn",
    "@typescript-eslint/no-base-to-string": "warn",
    "@typescript-eslint/require-await": "warn",
    "@typescript-eslint/no-redundant-type-constituents": "warn",
    "@typescript-eslint/no-unnecessary-type-assertion": "warn",
    // Style-level tweaks: keep as warnings for velocity
    "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    "prefer-const": "warn",
  },
}));

export default [
  // Ignore build artifacts and legacy config
  { ignores: ["node_modules", "dist", "build", ".next", "coverage", ".eslintrc.cjs"] },

  // Base JS + TS (non-typed)
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Typed linting only where it matters, as warnings
  ...typedConfigs,

  // UI: relaxed but keep react-hooks
  {
    files: uiFiles,
    plugins: { "react-hooks": reactHooks },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-empty": "warn",
      "prefer-const": "warn",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },

  // Tests: minimal friction
  {
    files: testFiles,
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/no-misused-promises": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
    },
  },

  // ESM config file (Node globals)
  {
    files: ["eslint.config.js"],
    languageOptions: { globals: { process: "readonly" } },
  },
];

