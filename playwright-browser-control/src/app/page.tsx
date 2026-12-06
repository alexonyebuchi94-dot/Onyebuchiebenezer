export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui", maxWidth: 760, margin: "80px auto", padding: 24 }}>
      <h1>Playwright Browser Control</h1>
      <p>Private MCP service for controlled browser automation.</p>
      <p>Health: <a href="/api/health">/api/health</a></p>
      <p>MCP endpoint: <code>/api/mcp</code></p>
      <p>OAuth 2.1 and remote browser execution are not enabled in this starter build yet.</p>
    </main>
  );
}