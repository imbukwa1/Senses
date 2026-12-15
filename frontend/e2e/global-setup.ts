import { request } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`E2E safety check failed: ${name} is required.`);
  return value;
}

function assertLocalTestDatabase(rawUrl: string) {
  const match = rawUrl.match(/^[^:]+:\/\/(?:[^@/]+@)?([^/:?]+)(?::\d+)?\/([^?]+)/);
  const host = match?.[1]?.toLowerCase();
  const database = match?.[2];
  if (!match || !host || !database || !["localhost", "127.0.0.1", "::1"].includes(host) || database !== "senses_test") {
    throw new Error("E2E safety check failed: E2E_DATABASE_URL must target senses_test on local PostgreSQL.");
  }
}

function assertLocalApi(rawUrl: string) {
  let host: string | undefined;
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    throw new Error("E2E safety check failed: E2E_API_BASE_URL is invalid.");
  }
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    throw new Error("E2E safety check failed: E2E_API_BASE_URL must target a local backend.");
  }
}

export default async function globalSetup() {
  const databaseUrl = required("E2E_DATABASE_URL");
  assertLocalTestDatabase(databaseUrl);
  const apiBaseUrl = required("E2E_API_BASE_URL");
  assertLocalApi(apiBaseUrl);

  const apiContext = await request.newContext({
    baseURL: apiBaseUrl.replace(/\/+$/, ""),
    timeout: 5000,
  });
  try {
    const health = await apiContext.get("/health");
    if (!health.ok()) throw new Error(`E2E backend health check failed with HTTP ${health.status()}.`);
  } finally {
    await apiContext.dispose();
  }

  const python = process.env.E2E_PYTHON ?? "../Backend/.venv/Scripts/python.exe";
  const fixtureProcess = spawnSync(python, ["../Backend/tests/e2e_users.py", "provision"], {
    cwd: process.cwd(),
    env: { ...process.env, PYTHONPATH: "../Backend" },
    encoding: "utf8",
    timeout: 30000,
    windowsHide: true,
  });
  if (fixtureProcess.error) throw new Error(`E2E fixture provisioning failed: ${fixtureProcess.error.message}`);
  if (fixtureProcess.status !== 0) throw new Error(`E2E fixture provisioning failed: ${fixtureProcess.stderr || fixtureProcess.stdout}`);
  mkdirSync("e2e-artifacts", { recursive: true });
  writeFileSync("e2e-artifacts/fixture-state.json", fixtureProcess.stdout);
}
