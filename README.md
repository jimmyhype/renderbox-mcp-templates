# RenderBox x402 — MCP Client & Zero-Egress HTML/CSS Templates (`v0.3.0`)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3)
[![Live Service](https://img.shields.io/badge/Live-renderbox--x402.hype--support.workers.dev-0ea5e9)](https://renderbox-x402.hype-support.workers.dev)
[![PayAI Discovery](https://img.shields.io/badge/PayAI_Discovery-Indexed_Live-10b981)](https://facilitator.payai.network/discovery/resources)
[![Apify Store PPE](https://img.shields.io/badge/Apify_Store-Pay--Per--Event-f59e0b)](https://apify.com/fetching_xerus_i4d/renderbox-html-markdown-to-pdf-png)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-6366f1.svg)](#)

Zero-dependency **Node.js MCP stdio bridge**, **x402 v2 CLI renderer**, and **10 ready-to-use zero-egress HTML/CSS templates** for [**RenderBox x402**](https://renderbox-x402.hype-support.workers.dev) — a strict zero-egress, SSRF-proof headless HTML/Markdown/SVG to PDF & PNG rendering engine built on Cloudflare Workers & Browser Run by **Hype Support**.

---

## Why Zero-Egress & Flat Per-Document Pricing?

Traditional headless browser APIs fetch arbitrary external URLs (exposing AI agents to SSRF attacks like `http://169.254.169.254/`) and bill **per page** (breaking autonomous agent loops that emit multi-page reports). **RenderBox x402** solves both:

- **0 Bytes Outbound Egress (SSRF-Proof)**: Accepts **only caller-supplied markup** (`html`, `markdown`, `svg`, or `template` + `data`). External URL fields are rejected with `HTTP 400`. Strict CSP (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`) plus Chromium request blocking guarantee zero external egress.
- **Flat Per-Document Pricing (Never Per-Page)**: A 1-page receipt and a multi-page executive report cost the exact same.
- **Zero Payload Retention & Fair Metering**: Everything stays strictly in memory (zero R2/disk/KV writes). Upstream 429/5xx errors never settle x402 payments and automatically refund prepaid credits.

---

## Pricing & 4 Ways to Pay (Crypto OR No-Crypto)

| Rail | Price / Document | Best For |
| --- | --- | --- |
| **Free Playground** | **$0** (5 renders/IP/day, watermarked) | Instant browser or CLI evaluation |
| **Card / Apple Pay** (Creem) | **$0.030/doc** ($9 Starter, 300 docs) &bull; **$0.019/doc** ($29 Pro, 1,500 docs) | Teams & devs (zero crypto needed, instant `rbx_live_...` key) |
| **Apify Store (PPE)** | **$0.05** FREE down to **$0.035** GOLD | Standard Apify billing (zero crypto needed) |
| **Native x402 v2 / v1** | **$0.05 USDC** (Base `eip155:8453`, Polygon `eip155:137`, Solana) | Autonomous agents (no account, no API key) |
| **1-Click USDC Packs** | **$0.030/doc** ($9) &bull; **$0.019/doc** ($29) | Self-custody zero-KYC direct transfer (zero `approve()`) |

- **Live Playground & Dual-Rail Checkout**: [renderbox-x402.hype-support.workers.dev](https://renderbox-x402.hype-support.workers.dev)
- **Architecture & FAQ Guide**: [/html-to-pdf-mcp](https://renderbox-x402.hype-support.workers.dev/html-to-pdf-mcp)
- **Complete Agent Reference**: [/llms-full.txt](https://renderbox-x402.hype-support.workers.dev/llms-full.txt) | [/llms.txt](https://renderbox-x402.hype-support.workers.dev/llms.txt) | [/openapi.json](https://renderbox-x402.hype-support.workers.dev/openapi.json) | [/.well-known/x402.json](https://renderbox-x402.hype-support.workers.dev/.well-known/x402.json)
- **Verified Directories**: [PayAI Discovery](https://facilitator.payai.network/discovery/resources) &bull; [x402blockchains](https://x402blockchains.com/ai-agents-apps/?project=renderbox-x402) &bull; [TensorBlock](https://www.tensorblock.co/mcp/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3) &bull; [Apify Store](https://apify.com/fetching_xerus_i4d/renderbox-html-markdown-to-pdf-png)

---

## Option 1: Remote Streamable HTTP MCP (Recommended)

Connect Claude Desktop, Cursor, Windsurf, or any Streamable HTTP MCP client directly (paid tools return real HTTP 402 + `PAYMENT-REQUIRED` header when unpaid; accept `PAYMENT-SIGNATURE`, `X-PAYMENT`, or `Authorization: Bearer rbx_live_...`):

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

## Option 3: Apify Store Actor (Pay-Per-Event, Zero Crypto)

Run directly with your existing Apify account ($0.05/render FREE, down to $0.035 GOLD):

```bash
apify call fetching_xerus_i4d/renderbox-html-markdown-to-pdf-png \
  --input '{"template":"invoice","format":"pdf","data":{"invoiceNumber":"INV-2026-099"}}'
```

Store page: https://apify.com/fetching_xerus_i4d/renderbox-html-markdown-to-pdf-png

---

## CLI Usage

```bash
# List all 10 zero-egress HTML/CSS templates
npx -y renderbox-mcp-templates templates

# Render a free watermarked PDF invoice via Playground (no key required)
npx -y renderbox-mcp-templates render --template invoice --format pdf --out invoice.pdf --playground

# Render a clean unwatermarked OG social card PNG using a prepaid API key
RENDERBOX_API_KEY=rbx_live_... npx -y renderbox-mcp-templates render \
  --template og-card \
  --format png \
  --data '{"title":"Zero-Egress PDFs","badge":"x402 v2"}' \
  --out og.png

# Render using an x402 v2 PAYMENT-SIGNATURE payload (Base / Polygon / Solana USDC)
RENDERBOX_X402_SIGNATURE="<base64-x402-v2-payload>" npx -y renderbox-mcp-templates render \
  --template invoice \
  --format pdf \
  --out invoice.pdf

# Render a local Markdown file to PDF
npx -y renderbox-mcp-templates render --markdown README.md --format pdf --out readme.pdf --playground

# Check remaining prepaid credits
RENDERBOX_API_KEY=rbx_live_... npx -y renderbox-mcp-templates credits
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

## Glama MCP Server Listing

[![RenderBox MCP Templates MCP server](https://glama.ai/mcp/servers/jimmyhype/renderbox-mcp-templates/badge)](https://glama.ai/mcp/servers/jimmyhype/renderbox-mcp-templates)

Listed on Glama: [glama.ai/mcp/servers/jimmyhype/renderbox-mcp-templates](https://glama.ai/mcp/servers/jimmyhype/renderbox-mcp-templates). You can use the listing to:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Contact & License

MIT License &copy; 2026 **Hype Support** (`jimmywosupport@proton.me`).
