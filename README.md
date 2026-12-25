# RenderBox x402 — MCP Client & Zero-Egress HTML/CSS Templates (`v0.3.0`)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3)

[![Live Service](https://img.shields.io/badge/Live-renderbox--x402.hype--support.workers.dev-0ea5e9)](https://renderbox-x402.hype-support.workers.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-6366f1.svg)](#)

Zero-dependency **Node.js MCP stdio bridge**, **x402 v2 CLI renderer**, and **10 ready-to-use zero-egress HTML/CSS templates** for [**RenderBox x402**](https://renderbox-x402.hype-support.workers.dev) — a strict zero-egress headless HTML/Markdown/SVG to PDF & PNG rendering engine built on Cloudflare Workers & Browser Run by **Hype Support**.

---

## Why Zero-Egress?

Traditional headless browser APIs fetch arbitrary external URLs, creating SSRF, tracking, and copyright compliance risks. **RenderBox x402** accepts **only caller-supplied markup** (`html`, `markdown`, `svg`, or `template` + `data`), enforces a strict CSP (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`), and blocks all outbound network requests inside Chromium.

- **Live Production Endpoint**: `https://renderbox-x402.hype-support.workers.dev`
- **Free Live Playground**: 5 watermarked renders/day per IP at `/api/playground/render`
- **Native x402 v2 Pay-Per-Call**: `$0.05 USDC` on **Base (`eip155:8453`)**, **Polygon (`eip155:137`)**, or **Solana (`solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`)** via PayAI Facilitator (`PAYMENT-REQUIRED` / `PAYMENT-SIGNATURE`, with `X-PAYMENT` v1 compatibility). Settles only after render succeeds.
- **Native HTTP 402 on `/mcp`**: Unpaid MCP paid tool invocations return real HTTP 402 + `PAYMENT-REQUIRED` header + JSON-RPC 2.0 error.
- **Self-Custody USDC Prepaid Packs**: `$9 USDC` (300 renders) or `$29 USDC` (1,500 renders) on **Base**, **Polygon**, or **Solana** (`POST /api/orders`) via direct exact-amount transfer (zero `approve()`).
- **Discovery**: [`/.well-known/x402`](https://renderbox-x402.hype-support.workers.dev/.well-known/x402) | [`/.well-known/x402.json`](https://renderbox-x402.hype-support.workers.dev/.well-known/x402.json) | [`/openapi.json`](https://renderbox-x402.hype-support.workers.dev/openapi.json) | [`/llms.txt`](https://renderbox-x402.hype-support.workers.dev/llms.txt)

---

## Option 1: Remote Streamable HTTP MCP (Recommended)

Connect Claude Desktop, Cursor, Windsurf, or any Streamable HTTP MCP client directly:

```json
{
  "mcpServers": {
    "renderbox": {
      "url": "https://renderbox-x402.hype-support.workers.dev/mcp",
      "headers": {
        "Authorization": "Bearer rbx_live_YOUR_KEY"
      }
    }
  }
}
```

### Exposed MCP Tools
| Tool | Auth Required | Description |
| --- | --- | --- |
| `list_templates` | Free | Lists all 10 built-in templates and sample JSON payloads |
| `render_template_to_pdf` | Bearer / x402 v2 | Renders a built-in template + JSON data to clean base64 PDF (HTTP 402 when unpaid) |
| `render_html_to_pdf` | Bearer / x402 v2 | Renders raw HTML or Markdown to clean base64 PDF (HTTP 402 when unpaid) |
| `render_card_to_png` | Bearer / x402 v2 | Renders OG cards, KPI cards, SVG, or HTML to base64 PNG (HTTP 402 when unpaid) |

---

## Option 2: Zero-Dependency Local Stdio MCP Bridge

For clients that require local `stdio` MCP servers (supports prepaid Bearer key OR x402 v2 `PAYMENT-SIGNATURE` via `RENDERBOX_X402_SIGNATURE`):

```json
{
  "mcpServers": {
    "renderbox": {
      "command": "npx",
      "args": ["-y", "renderbox-mcp-templates", "serve"],
      "env": {
        "RENDERBOX_API_KEY": "rbx_live_YOUR_KEY"
      }
    }
  }
}
```

---

## CLI Usage

```bash
# List all 10 zero-egress HTML/CSS templates
npx renderbox-mcp-templates templates

# Render a free watermarked PDF invoice via Playground (no key required)
npx renderbox-mcp-templates render --template invoice --format pdf --out invoice.pdf --playground

# Render a clean unwatermarked OG social card PNG using a prepaid API key
RENDERBOX_API_KEY=rbx_live_... npx renderbox-mcp-templates render \
  --template og-card \
  --format png \
  --data '{"title":"Shipped v0.3.0","badge":"x402 v2"}' \
  --out og.png

# Render using an x402 v2 PAYMENT-SIGNATURE payload (Base / Polygon / Solana USDC)
RENDERBOX_X402_SIGNATURE="<base64-x402-v2-payload>" npx renderbox-mcp-templates render \
  --template invoice \
  --format pdf \
  --out invoice.pdf

# Render a local Markdown file to PDF
npx renderbox-mcp-templates render --markdown README.md --format pdf --out readme.pdf --playground

# Check remaining prepaid credits
RENDERBOX_API_KEY=rbx_live_... npx renderbox-mcp-templates credits
```

---

## Included Templates (`templates/*.html`)

All 10 templates are 100% self-contained with inline CSS, system typography, inline SVG visuals, and **zero external network requests**:

1. `templates/invoice.html` — SaaS & Freelance Invoice (PDF)
2. `templates/executive-report.html` — Executive Research Report (PDF)
3. `templates/og-card.html` — 1200x630 Open Graph Social Card (PNG)
4. `templates/kpi-dashboard.html` — 1200x675 KPI Analytics Card with Inline SVG Chart (PNG)
5. `templates/receipt.html` — Verified USDC / Payment Receipt (PDF)
6. `templates/pitch-summary.html` — One-Page Investor Pitch Memo (PDF)
7. `templates/resume.html` — ATS-Clean Developer Resume (PDF)
8. `templates/changelog.html` — Product Release Changelog Sheet (PDF)
9. `templates/api-spec.html` — API Endpoint Specification Card (PDF)
10. `templates/legal-notice.html` — Formal Legal & Compliance Notice (PDF)

---

## Development & Tests

```bash
npm test
```

## Contact & License

MIT License &copy; 2026 **Hype Support** (`jimmywosupport@proton.me`).
