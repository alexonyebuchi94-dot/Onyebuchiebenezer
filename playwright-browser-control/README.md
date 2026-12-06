# Playwright Browser Control

A dedicated MCP service housed in the `playwright-browser-control/` subdirectory of the Onyebuchiebenezer repository.

## Current status

The Vercel deployment is live. The MCP server now includes a **read-only remote browser navigation tool**.

Implemented:
- Next.js service on Vercel
- MCP Streamable HTTP endpoint at `/api/mcp`
- Health endpoint at `/api/health`
- Temporary bearer-token gate
- Remote Chromium connection through Playwright CDP
- `browser_status` and read-only `browser_navigate` tools
- Basic rejection of local/private IP literals and local hostnames

Still required before ChatGPT connection:
- Configure a real remote Chromium CDP endpoint in Vercel as `BROWSER_WS_ENDPOINT`
- Replace temporary bearer-token authentication with a complete OAuth 2.1 authorization server
- Add stronger SSRF protections, DNS/IP egress controls, per-user session isolation, rate limits, audit logging, and abuse controls
- Test the MCP handshake and browser actions end to end

## Browser runtime

Vercel Functions do not host a persistent browser process. The service connects to a separate remote Chromium provider using Playwright's `chromium.connectOverCDP()`.

Set `BROWSER_WS_ENDPOINT` to the complete authenticated WebSocket endpoint in Vercel Project Settings → Environment Variables. Keep the provider token private; do not commit it to GitHub or paste it into public messages.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## MCP endpoint

```
https://YOUR-DEPLOYMENT-DOMAIN/api/mcp
```

The service is not yet ready to connect to ChatGPT. ChatGPT OAuth discovery, authorization, consent, token exchange, and a real MCP client handshake must be completed and tested first.
