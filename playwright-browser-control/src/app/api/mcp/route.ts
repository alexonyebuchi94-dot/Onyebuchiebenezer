import { NextRequest, NextResponse } from "next/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { chromium } from "playwright-core";
import { isIP } from "node:net";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.MCP_BEARER_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  return Boolean(expected && supplied && supplied === expected);
}

function validatePublicHttpUrl(raw: string): URL {
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only public HTTP and HTTPS websites are supported.");
  }
  if (url.username || url.password) {
    throw new Error("URLs containing embedded credentials are not allowed.");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\\[|\\]$/g, "");
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".test") ||
    hostname.endsWith(".example")
  ) {
    throw new Error("Local and internal network addresses are not allowed.");
  }

  if (isIP(hostname) === 4) {
    const [a, b] = hostname.split(".").map(Number);
    const privateOrReserved =
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168);
    if (privateOrReserved) throw new Error("Private or reserved IP addresses are not allowed.");
  } else if (isIP(hostname) === 6) {
    if (hostname === "::1" || hostname === "::" || hostname.toLowerCase().startsWith("fc") ||
        hostname.toLowerCase().startsWith("fd") || hostname.toLowerCase().startsWith("fe80:")) {
      throw new Error("Private or reserved IP addresses are not allowed.");
    }
  }

  return url;
}

async function readWebsite(rawUrl: string) {
  const endpoint = process.env.BROWSER_WS_ENDPOINT;
  if (!endpoint) throw new Error("Remote browser is not configured. Add BROWSER_WS_ENDPOINT in Vercel.");

  const url = validatePublicHttpUrl(rawUrl);
  const browser = await chromium.connectOverCDP(endpoint, { timeout: 20_000 });

  try {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 25_000 });
      const title = await page.title();
      const finalUrl = page.url();
      const text = await page.locator("body").innerText({ timeout: 10_000 }).catch(() => "");
      return {
        title,
        url: finalUrl,
        text: text.slice(0, 12_000),
        note: "Read-only page inspection. No forms were submitted and no purchases or account actions were performed."
      };
    } finally {
      await context.close().catch(() => undefined);
    }
  } finally {
    await browser.close().catch(() => undefined);
  }
}

function createServer() {
  const server = new McpServer({
    name: "playwright-browser-control",
    version: "0.2.0"
  });

  server.tool(
    "browser_status",
    "Check whether the remote Playwright browser endpoint is configured.",
    {},
    async () => ({
      content: [{
        type: "text",
        text: process.env.BROWSER_WS_ENDPOINT
          ? "Remote browser endpoint is configured. Read-only navigation is available."
          : "Remote browser endpoint is not configured. Add BROWSER_WS_ENDPOINT in Vercel."
      }]
    })
  );

  server.tool(
    "browser_navigate",
    "Open a public HTTP or HTTPS webpage in a remote Chromium browser and return its title and visible text. This tool is read-only.",
    { url: z.string().url() },
    async ({ url }) => {
      try {
        const result = await readWebsite(url);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: error instanceof Error ? error.message : "Browser navigation failed." }],
          isError: true
        };
      }
    }
  );

  return server;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized. Temporary bearer authentication is active; OAuth 2.1 is not yet configured." },
      { status: 401, headers: { "WWW-Authenticate": "Bearer" } }
    );
  }

  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } catch (error) {
    console.error("MCP request failed", error);
    return NextResponse.json({ error: "MCP request failed" }, { status: 500 });
  } finally {
    await transport.close();
    await server.close();
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Use the MCP Streamable HTTP POST endpoint." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

export async function DELETE() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
