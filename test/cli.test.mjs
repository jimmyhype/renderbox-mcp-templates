import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import test from "node:test";
import { forwardMcpMessage } from "../bin/renderbox-mcp.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const TEMPLATES_DIR = resolve(ROOT, "templates");
const BIN_PATH = resolve(ROOT, "bin", "renderbox-mcp.mjs");

const EXPECTED_TEMPLATES = [
  "api-spec.html",
  "changelog.html",
  "executive-report.html",
  "invoice.html",
  "kpi-dashboard.html",
  "legal-notice.html",
  "og-card.html",
  "pitch-summary.html",
  "receipt.html",
  "resume.html",
];

test("contains all 10 standalone zero-egress HTML/CSS templates", () => {
  const files = readdirSync(TEMPLATES_DIR).filter((f) => f.endsWith(".html")).sort();
  assert.deepEqual(files, EXPECTED_TEMPLATES);

  for (const file of files) {
    const html = readFileSync(resolve(TEMPLATES_DIR, file), "utf8");
    assert.match(html, /^<!DOCTYPE html>/i, `${file} must start with <!DOCTYPE html>`);
    assert.match(html, /Content-Security-Policy/i, `${file} must declare strict CSP`);
    assert.match(html, /default-src 'none'/, `${file} must enforce default-src 'none'`);
    assert.doesNotMatch(html, /<script\b/i, `${file} must not contain script tags`);
    assert.doesNotMatch(html, /\bsrc=["']https?:/i, `${file} must not reference external assets`);
    assert.doesNotMatch(html, /<link\b[^>]+href=["']https?:/i, `${file} must not load external stylesheets`);
  }
});

test("server.json conforms to Official MCP Registry schema", () => {
  const serverJson = JSON.parse(readFileSync(resolve(ROOT, "server.json"), "utf8"));
  assert.equal(serverJson.$schema, "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json");
  assert.equal(serverJson.name, "io.github.jimmyhype/renderbox-mcp-templates");
  assert.equal(serverJson.version, "0.2.0");
  assert.equal(serverJson.remotes[0].type, "streamable-http");
  assert.equal(serverJson.remotes[0].url, "https://renderbox-x402.hype-support.workers.dev/mcp");
});

test("CLI --version, --help, and templates subcommands work with zero dependencies", () => {
  const ver = execFileSync(process.execPath, [BIN_PATH, "--version"], { encoding: "utf8" }).trim();
  assert.equal(ver, "0.2.0");

  const help = execFileSync(process.execPath, [BIN_PATH, "--help"], { encoding: "utf8" });
  assert.match(help, /renderbox-mcp v0\.2\.0/);

  const tpls = execFileSync(process.execPath, [BIN_PATH, "templates"], { encoding: "utf8" });
  assert.match(tpls, /invoice/);
  assert.match(tpls, /og-card/);
  assert.match(tpls, /kpi-dashboard/);
});

test("MCP stdio bridge forwards JSON-RPC initialize & tools/list cleanly", async () => {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      const rpc = JSON.parse(body);
      res.writeHead(200, { "Content-Type": "application/json" });
      if (rpc.method === "initialize") {
        res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { serverInfo: { name: "renderbox-x402", version: "0.2.0" } } }));
      } else {
        res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { tools: [{ name: "list_templates" }] } }));
      }
    });
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const initResp = await forwardMcpMessage(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }), baseUrl);
    const initParsed = JSON.parse(initResp);
    assert.equal(initParsed.result.serverInfo.version, "0.2.0");

    const toolsResp = await forwardMcpMessage(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }), baseUrl);
    const toolsParsed = JSON.parse(toolsResp);
    assert.equal(toolsParsed.result.tools[0].name, "list_templates");
  } finally {
    server.close();
  }
});
