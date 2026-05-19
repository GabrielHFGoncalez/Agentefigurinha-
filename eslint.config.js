import js from "@eslint/js";

export default [
  js.configs.recommended,
  {
    files: ["n8n/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      parserOptions: {
        ecmaFeatures: {
          globalReturn: true,
        },
      },
      globals: {
        // Node.js globals (N8N runs in Node)
        process: "readonly",
        Buffer: "readonly",
        console: "readonly",
        JSON: "readonly",
        Date: "readonly",
        parseInt: "readonly",
        parseFloat: "readonly",
        Promise: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
        fetch: "readonly",
        // N8N code-node globals
        $input: "readonly",
        $node: "readonly",
        $env: "readonly",
        $execution: "readonly",
        $workflow: "readonly",
        $json: "readonly",
        $binary: "readonly",
        $items: "readonly",
        $item: "readonly",
        $prevNode: "readonly",
        $runIndex: "readonly",
        $itemIndex: "readonly",
        items: "readonly",
      },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-undef": "error",
      "no-console": "off",
    },
  },
];
