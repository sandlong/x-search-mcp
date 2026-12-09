// Deploy the prebuilt Worker (run `npm run build` first).
//
// Every secret declared with `bindings.secret()` in cloudflare.config.ts must be
// present in the process environment. In Workers Builds, set them as secret
// build variables (Worker > Settings > Build > Variables and secrets). They are
// uploaded with the new Worker version, so the build variables stay the single
// source of truth.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUTPUT = ".cloudflare/output/v1/workers/default/worker.config.json";

let workerConfig;
try {
  workerConfig = JSON.parse(readFileSync(OUTPUT, "utf8"));
} catch {
  console.error(`Cannot read ${OUTPUT}. Run \`npm run build\` before deploying.`);
  process.exit(1);
}

const names = Object.entries(workerConfig.env ?? {})
  .filter(([, binding]) => binding?.type === "secret")
  .map(([name]) => name);
const missing = names.filter((name) => !process.env[name]?.trim());
if (missing.length > 0) {
  console.error(`Missing secret build variables: ${missing.join(", ")}`);
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), "deploy-secrets-"));
const secretsFile = join(dir, "secrets.json");
try {
  const secrets = Object.fromEntries(names.map((name) => [name, process.env[name].trim()]));
  writeFileSync(secretsFile, JSON.stringify(secrets), { mode: 0o600 });
  const args = ["deploy", "--prebuilt", "--secrets-file", secretsFile, ...process.argv.slice(2)];
  const result = spawnSync("cf", args, { stdio: "inherit" });
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
