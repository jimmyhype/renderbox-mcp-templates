#!/usr/bin/env node
/**
 * RenderBox x402 — Zero-Dependency MCP Stdio Bridge & CLI Client (v0.3.0)
 * Operated by Hype Support (https://renderbox-x402.hype-support.workers.dev)
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

export const VERSION = "0.3.0";
const DEFAULT_BASE_URL = (process.env.RENDERBOX_URL || "https://renderbox-x402.hype-support.workers.dev").replace(/\/$/, "");
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = resolve(SCRIPT_DIR, "..", "templates");

const NETWORK_LABELS = {
  "eip155:8453": "Base (eip155:8453)",
  base: "Base (base)",
  "eip155:137": "Polygon (eip155:137)",
  polygon: "Polygon (polygon)",
  "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp": "Solana (solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp)",
  solana: "Solana (solana)",
};

function printHelp() {
  console.log(`renderbox-mcp v${VERSION} — RenderBox x402 v2 MCP Stdio Bridge & CLI

Usage:
  renderbox-mcp [serve]                      Start MCP JSON-RPC 2.0 stdio bridge -> ${DEFAULT_BASE_URL}/mcp
  renderbox-mcp templates                    List the 10 included zero-egress HTML/CSS templates
  renderbox-mcp credits                      Check prepaid API key credit balance (requires RENDERBOX_API_KEY)
  renderbox-mcp render [options]             Render a PDF or PNG via RenderBox x402
  renderbox-mcp --version                    Print version
  renderbox-mcp --help                       Show this help

Render Options:
  --template <id>       Built-in template ID (e.g. invoice, og-card, kpi-dashboard)
  --data <json|@file>   JSON object string or @path/to/data.json
  --html <file>         Path to local HTML file
  --markdown <file>     Path to local Markdown file
  --svg <file>          Path to local SVG file
  --format <pdf|png>    Output format (default: pdf, or png for og-card/kpi-dashboard/svg)
  --out <file>          Output file path (default: renderbox-output.<format>)
  --playground          Force free watermarked /api/playground/render endpoint (5/day)

Environment Variables:
  RENDERBOX_URL             Override API base URL (default: https://renderbox-x402.hype-support.workers.dev)
  RENDERBOX_API_KEY         Prepaid Bearer key (rbx_live_...) for clean /api/v1/render & /mcp
  RENDERBOX_X402_SIGNATURE  x402 v2 PAYMENT-SIGNATURE payload (Base / Polygon / Solana USDC)
  RENDERBOX_X402_PAYMENT    Legacy x402 payload (auto-sends PAYMENT-SIGNATURE if x402Version===2, else X-PAYMENT)
`);
}

export function decodeBase64Json(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  try {
    const normalized = trimmed.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const decoded = Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function getAuthHeaders(env = process.env) {
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (env.RENDERBOX_API_KEY && env.RENDERBOX_API_KEY.trim()) {
    headers["Authorization"] = `Bearer ${env.RENDERBOX_API_KEY.trim()}`;
  }
  if (env.RENDERBOX_X402_SIGNATURE && env.RENDERBOX_X402_SIGNATURE.trim()) {
    headers["PAYMENT-SIGNATURE"] = env.RENDERBOX_X402_SIGNATURE.trim();
  }
  if (env.RENDERBOX_X402_PAYMENT && env.RENDERBOX_X402_PAYMENT.trim()) {
    const paymentVal = env.RENDERBOX_X402_PAYMENT.trim();
    const decoded = decodeBase64Json(paymentVal);
    if (decoded && decoded.x402Version === 2) {
      if (!headers["PAYMENT-SIGNATURE"]) {
        headers["PAYMENT-SIGNATURE"] = paymentVal;
      }
    } else {
      headers["X-PAYMENT"] = paymentVal;
    }
  }
  return headers;
}

function formatAtomicUsdc(atomicValue) {
  try {
    const val = BigInt(String(atomicValue));
    const whole = val / 1000000n;
    const frac = (val % 1000000n).toString().padStart(6, "0").replace(/0+$/, "");
    const dec = frac.length < 2 ? frac.padEnd(2, "0") : frac;
    return `$${whole}.${dec} USDC (${val.toString()} atomic)`;
  } catch {
    return String(atomicValue);
  }
}

export function formatPaymentRequiredSummary(paymentRequiredHeader, fallbackBody = null) {
  const fromHeader = decodeBase64Json(paymentRequiredHeader);
  const challenge = fromHeader || (fallbackBody && typeof fallbackBody === "object" ? fallbackBody : null);

  if (!challenge) {
    return "RenderBox HTTP 402 Payment Required. Supply RENDERBOX_X402_SIGNATURE (x402 v2), RENDERBOX_API_KEY, or pass --playground.";
  }

  const version = challenge.x402Version ?? 2;
  const resourceUrl =
    typeof challenge.resource === "string"
      ? challenge.resource
      : challenge.resource?.url || challenge.accepts?.[0]?.resource || "";
  const facilitator =
    challenge.facilitator ||
    challenge.extra?.facilitator ||
    challenge.accepts?.find((a) => a?.extra?.facilitator)?.extra?.facilitator ||
    "https://facilitator.payai.network";

  const lines = [`RenderBox HTTP 402 Payment Required (x402 v${version})`];
  if (resourceUrl) lines.push(`  Resource:    ${resourceUrl}`);
  if (challenge.error) lines.push(`  Reason:      ${challenge.error}`);
  lines.push(`  Facilitator: ${facilitator}`);

  const accepts = Array.isArray(challenge.accepts) ? challenge.accepts : [];
  if (accepts.length > 0) {
    lines.push("  Accepted Payment Options:");
    for (const opt of accepts) {
      const net = NETWORK_LABELS[opt.network] || opt.network || "unknown";
      const amt = opt.amount ?? opt.maxAmountRequired ?? "50000";
      const payTo = opt.payTo || "unknown";
      const asset = opt.asset ? ` | asset: ${opt.asset}` : "";
      lines.push(`    - ${net}: ${formatAtomicUsdc(amt)} -> ${payTo}${asset}`);
    }
  }

  lines.push(
    "  Next steps: Set RENDERBOX_X402_SIGNATURE=<base64-v2-payload> (PAYMENT-SIGNATURE), set RENDERBOX_API_KEY=rbx_live_..., or retry with --playground."
  );
  return lines.join("\n");
}

function getHeaderCaseInsensitive(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === "function") {
    return headers.get(name) ?? headers.get(name.toLowerCase()) ?? headers.get(name.toUpperCase());
  }
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }
  return null;
}

export async function forwardMcpMessage(rawLine, baseUrl = DEFAULT_BASE_URL, fetchImpl = fetch, env = process.env) {
  let parsed;
  try {
    parsed = JSON.parse(rawLine);
  } catch {
    return JSON.stringify({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: invalid JSON on stdin" },
    });
  }

  try {
    const res = await fetchImpl(`${baseUrl.replace(/\/$/, "")}/mcp`, {
      method: "POST",
      headers: getAuthHeaders(env),
      body: JSON.stringify(parsed),
    });

    if (res.status === 202 || res.status === 204) {
      return null;
    }

    const text = (await res.text()).trim();

    if (res.status === 402) {
      const paymentRequiredHeader = getHeaderCaseInsensitive(res.headers, "PAYMENT-REQUIRED");
      if (text) {
        try {
          const bodyObj = JSON.parse(text);
          if (bodyObj && bodyObj.jsonrpc === "2.0" && (bodyObj.error || bodyObj.result !== undefined)) {
            return text;
          }
          const decodedChallenge = decodeBase64Json(paymentRequiredHeader) || bodyObj;
          return JSON.stringify({
            jsonrpc: "2.0",
            id: parsed?.id ?? null,
            error: {
              code: 402,
              message:
                "Payment Required (HTTP 402 x402 v2): supply PAYMENT-SIGNATURE via RENDERBOX_X402_SIGNATURE or Bearer key via RENDERBOX_API_KEY.",
              data: {
                httpStatus: 402,
                paymentRequired: decodedChallenge,
                ...(paymentRequiredHeader ? { paymentRequiredHeader } : {}),
              },
            },
          });
        } catch {
          // Non-JSON body on HTTP 402 — fall through to wrap PAYMENT-REQUIRED header cleanly
        }
      }

      const decodedChallenge = decodeBase64Json(paymentRequiredHeader);
      return JSON.stringify({
        jsonrpc: "2.0",
        id: parsed?.id ?? null,
        error: {
          code: 402,
          message:
            "Payment Required (HTTP 402 x402 v2): supply PAYMENT-SIGNATURE via RENDERBOX_X402_SIGNATURE or Bearer key via RENDERBOX_API_KEY.",
          data: {
            httpStatus: 402,
            paymentRequired: decodedChallenge,
            ...(paymentRequiredHeader ? { paymentRequiredHeader } : {}),
            ...(text ? { rawBody: text } : {}),
          },
        },
      });
    }

    if (!text) return null;
    return text;
  } catch (err) {
    return JSON.stringify({
      jsonrpc: "2.0",
      id: parsed?.id ?? null,
      error: {
        code: -32000,
        message: `RenderBox upstream connection failed: ${err instanceof Error ? err.message : String(err)}`,
      },
    });
  }
}

async function runStdioBridge() {
  const rl = createInterface({ input: process.stdin, terminal: false });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const response = await forwardMcpMessage(trimmed);
    if (response !== null) {
      process.stdout.write(`${response}\n`);
    }
  }
}

function listLocalTemplates() {
  const files = readdirSync(TEMPLATES_DIR)
    .filter((f) => f.endsWith(".html"))
    .sort();
  console.log(`RenderBox x402 Templates (${files.length} local files in ${TEMPLATES_DIR}):\n`);
  for (const file of files) {
    const id = file.replace(/\.html$/, "");
    console.log(`  - ${id.padEnd(20)} templates/${file}`);
  }
  console.log(`\nLive catalog: ${DEFAULT_BASE_URL}/api/templates`);
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = args[i + 1];
    if (!next || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i++;
    }
  }
  return flags;
}

async function runRenderCli(args) {
  const flags = parseFlags(args);
  const payload = {};

  if (flags.template) {
    payload.template = String(flags.template);
    if (flags.data) {
      const rawData = String(flags.data);
      const jsonText = rawData.startsWith("@") ? readFileSync(rawData.slice(1), "utf8") : rawData;
      payload.data = JSON.parse(jsonText);
    }
  } else if (flags.html) {
    payload.html = readFileSync(String(flags.html), "utf8");
  } else if (flags.markdown) {
    payload.markdown = readFileSync(String(flags.markdown), "utf8");
  } else if (flags.svg) {
    payload.svg = readFileSync(String(flags.svg), "utf8");
  } else {
    console.error("Error: specify one of --template, --html, --markdown, or --svg.");
    process.exit(1);
  }

  const defaultFmt =
    payload.svg || payload.template === "og-card" || payload.template === "kpi-dashboard" ? "png" : "pdf";
  const format = flags.format ? String(flags.format).toLowerCase() : defaultFmt;
  payload.format = format;

  const hasAuth = Boolean(
    process.env.RENDERBOX_API_KEY || process.env.RENDERBOX_X402_SIGNATURE || process.env.RENDERBOX_X402_PAYMENT
  );
  const usePlayground = Boolean(flags.playground) || !hasAuth;
  const endpoint = `${DEFAULT_BASE_URL}${usePlayground ? "/api/playground/render" : "/api/v1/render"}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (res.status === 402) {
    const paymentRequiredHeader = getHeaderCaseInsensitive(res.headers, "PAYMENT-REQUIRED");
    const errText = await res.text();
    let fallbackBody = null;
    try {
      fallbackBody = errText ? JSON.parse(errText) : null;
    } catch {
      fallbackBody = null;
    }
    console.error(formatPaymentRequiredSummary(paymentRequiredHeader, fallbackBody));
    process.exit(1);
  }

  if (!res.ok) {
    const errText = await res.text();
    console.error(`RenderBox HTTP ${res.status}: ${errText}`);
    process.exit(1);
  }

  const bytes = new Uint8Array(await res.arrayBuffer());
  const outPath = flags.out ? String(flags.out) : join(process.cwd(), `renderbox-output.${format}`);
  writeFileSync(outPath, bytes);
  console.log(
    `Saved ${bytes.byteLength.toLocaleString()} bytes (${format.toUpperCase()}) -> ${outPath} [${usePlayground ? "playground" : "v1"}]`
  );
}

async function runCreditsCli() {
  if (!process.env.RENDERBOX_API_KEY) {
    console.error("Error: set RENDERBOX_API_KEY=rbx_live_... to check credit balance.");
    process.exit(1);
  }
  const res = await fetch(`${DEFAULT_BASE_URL}/api/credits`, { headers: getAuthHeaders() });
  const text = await res.text();
  if (!res.ok) {
    console.error(`HTTP ${res.status}: ${text}`);
    process.exit(1);
  }
  console.log(text);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "serve") {
    await runStdioBridge();
  } else if (cmd === "--version" || cmd === "-v") {
    console.log(VERSION);
  } else if (cmd === "--help" || cmd === "-h" || cmd === "help") {
    printHelp();
  } else if (cmd === "templates") {
    listLocalTemplates();
  } else if (cmd === "render") {
    await runRenderCli(rest);
  } else if (cmd === "credits") {
    await runCreditsCli();
  } else {
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    process.exit(1);
  }
}
