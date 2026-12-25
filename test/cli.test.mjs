import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
import {
  VERSION,
  formatPaymentRequiredSummary,
  forwardMcpMessage,
  getAuthHeaders,
} from "../bin/renderbox-mcp.mjs";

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

function b64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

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

test("server.json and package.json conform to v0.3.0 and npm publish readiness", () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.version, "0.3.0");
  assert.equal(pkg.publishConfig?.access, "public");
  assert.equal(VERSION, "0.3.0");

  const serverJson = JSON.parse(readFileSync(resolve(ROOT, "server.json"), "utf8"));
  assert.equal(serverJson.$schema, "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json");
  assert.equal(serverJson.name, "io.github.jimmyhype/renderbox-mcp-templates");
  assert.equal(serverJson.version, "0.3.0");
  assert.equal(serverJson.remotes[0].type, "streamable-http");
  assert.equal(serverJson.remotes[0].url, "https://renderbox-x402.hype-support.workers.dev/mcp");
});

test("CLI --version, --help, and templates subcommands work with zero dependencies", () => {
  const ver = execFileSync(process.execPath, [BIN_PATH, "--version"], { encoding: "utf8" }).trim();
  assert.equal(ver, "0.3.0");

  const help = execFileSync(process.execPath, [BIN_PATH, "--help"], { encoding: "utf8" });
  assert.match(help, /renderbox-mcp v0\.3\.0/);
  assert.match(help, /RENDERBOX_X402_SIGNATURE/);

  const tpls = execFileSync(process.execPath, [BIN_PATH, "templates"], { encoding: "utf8" });
  assert.match(tpls, /invoice/);
  assert.match(tpls, /og-card/);
  assert.match(tpls, /kpi-dashboard/);
});

test("getAuthHeaders supports x402 v2 PAYMENT-SIGNATURE and v1 X-PAYMENT compatibility", () => {
  const sigPayload = b64Json({ x402Version: 2, accepted: { network: "eip155:8453" }, payload: {} });
  const hSig = getAuthHeaders({ RENDERBOX_X402_SIGNATURE: sigPayload });
  assert.equal(hSig["PAYMENT-SIGNATURE"], sigPayload);
  assert.equal(hSig["X-PAYMENT"], undefined);

  // RENDERBOX_X402_PAYMENT with x402Version === 2 auto-routes to PAYMENT-SIGNATURE
  const hAutoV2 = getAuthHeaders({ RENDERBOX_X402_PAYMENT: sigPayload });
  assert.equal(hAutoV2["PAYMENT-SIGNATURE"], sigPayload);
  assert.equal(hAutoV2["X-PAYMENT"], undefined);

  // RENDERBOX_X402_PAYMENT with x402Version === 1 routes to legacy X-PAYMENT
  const v1Payload = b64Json({ x402Version: 1, scheme: "exact", network: "base", payload: {} });
  const hV1 = getAuthHeaders({ RENDERBOX_X402_PAYMENT: v1Payload });
  assert.equal(hV1["X-PAYMENT"], v1Payload);
  assert.equal(hV1["PAYMENT-SIGNATURE"], undefined);

  // Bearer key still works alongside payment headers
  const hBearer = getAuthHeaders({ RENDERBOX_API_KEY: "rbx_live_test_123" });
  assert.equal(hBearer["Authorization"], "Bearer rbx_live_test_123");
});

test("MCP stdio bridge forwards initialize, tools/list, PAYMENT-SIGNATURE, and HTTP 402 responses", async () => {
  const challenge = {
    x402Version: 2,
    resource: { url: "https://renderbox-x402.hype-support.workers.dev/mcp" },
    accepts: [
      {
        scheme: "exact",
        network: "eip155:8453",
        amount: "50000",
        asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        payTo: "0xD805A61848AB5c9254e02D5b959dF867279Ac53E",
      },
      {
        scheme: "exact",
        network: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
        amount: "50000",
        asset: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        payTo: "B1WD1azQAf5UjRFdebEcXJZNJ7tP38C3Cs7dyFRQCD4x",
      },
    ],
  };
  const encodedChallenge = b64Json(challenge);
  let seenPaymentSig = null;

  const server = createServer((req, res) => {
    seenPaymentSig = req.headers["payment-signature"] || null;
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      const rpc = JSON.parse(body);
      if (rpc.method === "initialize") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { serverInfo: { name: "renderbox-x402", version: "0.5.0" } } }));
      } else if (rpc.method === "tools/list") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { tools: [{ name: "list_templates" }] } }));
      } else if (rpc.method === "tools/call" && rpc.params?.name === "paid_jsonrpc_402") {
        res.writeHead(402, {
          "Content-Type": "application/json",
          "PAYMENT-REQUIRED": encodedChallenge,
        });
        res.end(JSON.stringify({
          jsonrpc: "2.0",
          id: rpc.id,
          error: { code: 402, message: "Payment required via x402 v2", data: challenge },
        }));
      } else if (rpc.method === "tools/call" && rpc.params?.name === "paid_empty_402") {
        res.writeHead(402, {
          "PAYMENT-REQUIRED": encodedChallenge,
        });
        res.end("");
      } else {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result: { ok: true } }));
      }
    });
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const initResp = await forwardMcpMessage(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }), baseUrl);
    const initParsed = JSON.parse(initResp);
    assert.equal(initParsed.result.serverInfo.version, "0.5.0");

    const toolsResp = await forwardMcpMessage(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }), baseUrl);
    const toolsParsed = JSON.parse(toolsResp);
    assert.equal(toolsParsed.result.tools[0].name, "list_templates");

    // Verify PAYMENT-SIGNATURE header forwarding
    const mockSig = b64Json({ x402Version: 2, payload: { sig: "0xabc" } });
    await forwardMcpMessage(
      JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "ok" } }),
      baseUrl,
      fetch,
      { RENDERBOX_X402_SIGNATURE: mockSig }
    );
    assert.equal(seenPaymentSig, mockSig);

    // HTTP 402 with JSON-RPC 2.0 body preserved verbatim
    const rpc402 = await forwardMcpMessage(
      JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "paid_jsonrpc_402" } }),
      baseUrl,
      fetch,
      {}
    );
    const rpc402Parsed = JSON.parse(rpc402);
    assert.equal(rpc402Parsed.jsonrpc, "2.0");
    assert.equal(rpc402Parsed.id, 4);
    assert.equal(rpc402Parsed.error.code, 402);
    assert.equal(rpc402Parsed.error.data.x402Version, 2);

    // HTTP 402 with empty body wraps decoded PAYMENT-REQUIRED into JSON-RPC 2.0 code 402 error
    const empty402 = await forwardMcpMessage(
      JSON.stringify({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "paid_empty_402" } }),
      baseUrl,
      fetch,
      {}
    );
    const empty402Parsed = JSON.parse(empty402);
    assert.equal(empty402Parsed.jsonrpc, "2.0");
    assert.equal(empty402Parsed.id, 5);
    assert.equal(empty402Parsed.error.code, 402);
    assert.equal(empty402Parsed.error.data.httpStatus, 402);
    assert.equal(empty402Parsed.error.data.paymentRequired.x402Version, 2);
    assert.equal(empty402Parsed.error.data.paymentRequired.accepts.length, 2);
    assert.equal(empty402Parsed.error.data.paymentRequiredHeader, encodedChallenge);
  } finally {
    server.close();
  }
});

test("formatPaymentRequiredSummary decodes x402 v2 PAYMENT-REQUIRED cleanly", () => {
  const header = b64Json({
    x402Version: 2,
    resource: { url: "https://renderbox-x402.hype-support.workers.dev/api/v1/render" },
    accepts: [
      {
        scheme: "exact",
        network: "eip155:8453",
        amount: "50000",
        asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        payTo: "0xD805A61848AB5c9254e02D5b959dF867279Ac53E",
      },
      {
        scheme: "exact",
        network: "eip155:137",
        amount: "50000",
        asset: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
        payTo: "0xD805A61848AB5c9254e02D5b959dF867279Ac53E",
      },
      {
        scheme: "exact",
        network: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
        amount: "50000",
        asset: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        payTo: "B1WD1azQAf5UjRFdebEcXJZNJ7tP38C3Cs7dyFRQCD4x",
      },
    ],
  });

  const summary = formatPaymentRequiredSummary(header);
  assert.match(summary, /HTTP 402 Payment Required \(x402 v2\)/);
  assert.match(summary, /Base \(eip155:8453\): \$0\.05 USDC \(50000 atomic\)/);
  assert.match(summary, /Polygon \(eip155:137\): \$0\.05 USDC \(50000 atomic\)/);
  assert.match(summary, /Solana \(solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp\): \$0\.05 USDC \(50000 atomic\)/);
  assert.match(summary, /PayAI|facilitator\.payai\.network/);
  assert.match(summary, /RENDERBOX_X402_SIGNATURE/);
});

test("CLI render subcommand prints decoded x402 v2 challenge summary on HTTP 402", async () => {
  const challengeHeader = b64Json({
    x402Version: 2,
    resource: { url: "https://renderbox-x402.hype-support.workers.dev/api/v1/render" },
    accepts: [
      {
        scheme: "exact",
        network: "eip155:8453",
        amount: "50000",
        asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        payTo: "0xD805A61848AB5c9254e02D5b959dF867279Ac53E",
      },
    ],
  });

  const server = createServer((req, res) => {
    res.writeHead(402, {
      "Content-Type": "application/json",
      "PAYMENT-REQUIRED": challengeHeader,
    });
    res.end(JSON.stringify({ error: "Payment required" }));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  try {
    await assert.rejects(
      () =>
        execFileAsync(process.execPath, [BIN_PATH, "render", "--template", "invoice", "--format", "pdf"], {
          encoding: "utf8",
          env: {
            ...process.env,
            RENDERBOX_URL: `http://127.0.0.1:${port}`,
            RENDERBOX_X402_SIGNATURE: b64Json({ x402Version: 2, payload: {} }),
          },
        }),
      (err) => {
        assert.equal(err.code, 1);
        assert.match(err.stderr, /HTTP 402 Payment Required \(x402 v2\)/);
        assert.match(err.stderr, /Base \(eip155:8453\): \$0\.05 USDC \(50000 atomic\)/);
        return true;
      }
    );
  } finally {
    server.close();
  }
});
