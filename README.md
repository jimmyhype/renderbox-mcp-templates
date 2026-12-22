# RenderBox x402 — MCP Client & Zero-Egress HTML/CSS Templates (`v0.2.0`)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-jimmyhype-renderbox-mcp-templates-05236cf3)

[![Live Service](https://img.shields.io/badge/Live-renderbox--x402.hype--support.workers.dev-0ea5e9)](https://renderbox-x402.hype-support.workers.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-6366f1.svg)](#)

Zero-dependency **Node.js MCP stdio bridge**, **CLI renderer**, and **10 ready-to-use zero-egress HTML/CSS templates** for [**RenderBox x402**](https://renderbox-x402.hype-support.workers.dev) — a strict zero-egress headless HTML/Markdown/SVG to PDF & PNG rendering engine built on Cloudflare Workers & Browser Run by **Hype Support**.

---

## Why Zero-Egress?

Traditional headless browser APIs fetch arbitrary external URLs, creating SSRF, tracking, and copyright compliance risks. **RenderBox x402** accepts **only caller-supplied markup** (`html`, `markdown`, `svg`, or `template` + `data`), enforces a strict CSP (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`), and blocks all outbound network requests inside Chromium.

- **Live Production Endpoint**: `https://renderbox-x402.hype-support.workers.dev`
- **Free Live Playground**: 5 watermarked renders/day per IP at `/api/playground/render`
- **Native x402 Pay-Per-Call**: `$0.05 USDC` on Base (`POST /api/v1/render`, settles only after render succeeds)
- **Self-Custody USDC Prepaid Packs**: `$9 USDC` (300 renders) or `$29 USDC` (1,500 renders) on Base or Polygon (`POST /api/orders`)
- **Discovery**: [`/.well-known/x402.json`](https://renderbox-x402.hype-support.workers.dev/.well-known/x402.json) | [`/openapi.json`](https://renderbox-x402.hype-support.workers.dev/openapi.json) | [`/llms.txt`](https://renderbox-x402.hype-support.workers.dev/llms.txt)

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
| `render_template_to_pdf` | Bearer / x402 | Renders a built-in template + JSON data to clean base64 PDF |
| `render_html_to_pdf` | Bearer / x402 | Renders raw HTML or Markdown to clean base64 PDF |
| `render_card_to_png` | Bearer / x402 | Renders OG cards, KPI cards, SVG, or HTML to base64 PNG |

---

## Option 2: Zero-Dependency Local Stdio MCP Bridge

For clients that require local `stdio` MCP servers:

```json
{
  "mcpServers": {
    "renderbox": {
      "command": "node",
      "args": ["/path/to/renderbox-mcp-templates/bin/renderbox-mcp.mjs", "serve"],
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
node bin/renderbox-mcp.mjs templates

# Render a free watermarked PDF invoice via Playground (no key required)
node bin/renderbox-mcp.mjs render --template invoice --format pdf --out invoice.pdf --playground

# Render a clean unwatermarked OG social card PNG using a prepaid API key
RENDERBOX_API_KEY=rbx_live_... node bin/renderbox-mcp.mjs render \
  --template og-card \
  --format png \
  --data '{"title":"Shipped v0.2.0","badge":"LAUNCH"}' \
  --out og.png

# Render a local Markdown file to PDF
node bin/renderbox-mcp.mjs render --markdown README.md --format pdf --out readme.pdf --playground

# Check remaining prepaid credits
RENDERBOX_API_KEY=rbx_live_... node bin/renderbox-mcp.mjs credits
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
