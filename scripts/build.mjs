import { spawnSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const apiDir = resolve(root, "src/app/api");
const apiHidden = resolve(root, "src/app/_api_github_pages");
const githubPages = process.env.GITHUB_PAGES === "true";

function restoreApiRoutes() {
  if (existsSync(apiHidden) && !existsSync(apiDir)) {
    renameSync(apiHidden, apiDir);
  }
}

if (githubPages && existsSync(apiDir)) {
  restoreApiRoutes();
  renameSync(apiDir, apiHidden);
}

let status = 1;
try {
  const result = spawnSync("npx", ["next", "build"], {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  status = result.status ?? 1;
} finally {
  if (githubPages) restoreApiRoutes();
}

process.exit(status);
