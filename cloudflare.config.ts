import { bindings, defineConfig } from "cf/config";

// Runtime values come from Workers Builds build variables
// (dashboard: Worker > Settings > Build > Variables and secrets).
// Secrets declared here are uploaded on deploy by scripts/deploy.mjs.
function buildVariable(name: string, required: boolean): string {
  const value = process.env[name]?.trim() ?? "";
  if (required && !value) {
    throw new Error(`Set the ${name} build variable before building for production.`);
  }
  return value;
}

export default defineConfig(({ mode }) => {
  const production = mode === "production";
  return {
    worker: {
      name: "x-search-mcp",
      compatibilityDate: "2026-08-22",
      compatibilityFlags: ["nodejs_compat"],
      entrypoint: "src/index.ts",
      observability: {
        enabled: true,
        logs: { enabled: true, headSamplingRate: 1 },
      },
      env: {
        XAI_BASE_URL: bindings.text(buildVariable("XAI_BASE_URL", production)),
        XAI_MODEL: bindings.text(buildVariable("XAI_MODEL", production)),
        XAI_API_KEY: bindings.secret(),
        SECRET_PATH: bindings.secret(),
      },
    },
  };
});
