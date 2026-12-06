import { NextRequest, NextResponse } from "next/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.MCP_BEARER_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  return Boolean(expected && supplied && supplied === expected);
}

function createServer() {
  const server = new McpServer({
    name: "playwright-browser-control",
    version: "0.1.0"
  });

  server.tool(
    "browser_status",
    "Check whether the Playwright browser service has been configured.",
    {},
    async () => ({
      content: [{
        type: "text",
        text: process.env.BROWSER_WS_ENDPOINT
          ? "Remote browser endpoint is configured. Browser actions are being wired up."
          : "Remote browser endpoint is not configured. Set BROWSER_WS_ENDPOINT."
      }]
    })
  );

  server.tool(
    "browser_navigate",
    "Navigate the remote browser to a public HTTP or HTTPS webpage. Browser execution is not enabled in this starter build.",
    { url: z.string().url() },
    async ({ url }) => ({
      content: [{
        type: "text",
        text: `Navigation is not enabled in this starter build. Requested URL: ${url}`
      }],
      isError: true
    })
  );

  return server;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized. OAuth 2.1 authorization is not yet configured." },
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