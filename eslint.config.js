import js from "@eslint/js";
import ts from "typescript-eslint";

export default [
  { ignores: ["dist/**", "server-dist/**", "test-dist/**", "artifacts/**", "**/node_modules/**"] },
  {
    files: ["**/*.{ts,tsx,js,mjs}"],
    languageOptions: {
      parser: ts.parser,
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { "@typescript-eslint": ts.plugin },
    rules: {
      ...js.configs.recommended.rules,
      // TypeScript resolves global types and declaration merging for the game.
      "no-undef": "off",
      "no-unused-vars": "off",
      "no-redeclare": "off",
      "no-irregular-whitespace": ["error", { skipJSXText: true }],
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  {
    files: [
      "src/Online/**/*.{ts,tsx}",
      "server/**/*.{ts,mjs}",
      "tests/online/*.mjs",
      "scripts/*.mjs",
      "vite.config.js",
    ],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "no-eval": "error",
      "no-new-func": "error",
      "no-throw-literal": "error",
    },
  },
];
