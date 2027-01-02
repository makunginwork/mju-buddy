import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    testTimeout: 15000,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    exclude: [
      "src/lib/__tests__/ui-playbook-compliance.test.ts",
      "src/lib/__tests__/phase2-visual-token-unity.test.ts",
      "src/lib/__tests__/phase3-map-ui-open-data.test.ts",
      "src/lib/__tests__/phase1-workspaces-hygiene.test.ts",
      "src/lib/__tests__/repo-readiness.test.ts",
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
