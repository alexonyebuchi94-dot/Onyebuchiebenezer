# Playwright Browser Control

A dedicated MCP service housed in the `playwright-browser-control/` subdirectory of the Onyebuchiebenezer repository. It is intentionally isolated from the repository's existing website files.

## Current status

This is the initial source foundation, **not a completed or production-ready integration**.

Included:
- Next.js Node.js service scaffold
- MCP Streamable HTTP endpoint at `/api/mcp`
- Health endpoint at `/api/health`
- Environment-variable template
- Initial MCP tools for checking configuration and describing navigation

Not yet implemented:
- OAuth 2.1 authorization, dynamic client registration, consent, and token issuance
- Actual remote Playwright/CDP browser actions
- Per-user browser sessions and storage isolation
- SSRF protections, egress controls, rate limits, audit logging, and distributed locking
- Build and end-to-end verification

The temporary bearer-token gate is for scaffolding only. Do not expose this endpoint publicly as a finished ChatGPT connection.

## Requirements

- Node.js 20+
- A Vercel project configured with this directory as its Root Directory
- A remote Chromium provider exposing a Playwright-compatible CDP WebSocket endpoint

Vercel Functions do not provide a persistent browser process. The browser must run in a separate browser service.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## ChatGPT connection target

The intended MCP URL after deployment is:

```
https://YOUR-DEPLOYMENT-DOMAIN/api/mcp
```

ChatGPT OAuth connection is a separate required milestone. It must not be considered connected until OAuth discovery, authorization, consent, token exchange, and a real MCP client handshake have all been tested.