const os = require("os");
const express = require("express");

const app = express();

// Use the PORT environment variable if provided (common in containers),
// otherwise default to port 3000.
const PORT = process.env.PORT || 3000;

/**
 * GET /health
 * Returns a lightweight JSON payload used by Docker HEALTHCHECK,
 * load balancers, or Kubernetes probes to verify the process is alive.
 */
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    hostname: os.hostname(),
    uptime: process.uptime(),
  });
});

/**
 * GET /
 * Returns a clean HTML status page showing the container's hostname
 * (which equals the container ID by default in Docker) and current timestamp.
 */
app.get("/", (req, res) => {
  const hostname = os.hostname();
  const timestamp = new Date().toISOString();

  res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cloud Pulse</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
    }
    .card {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 2rem 2.5rem;
      max-width: 480px;
      width: 90%;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
    }
    h1 {
      margin: 0 0 1.25rem;
      font-size: 1.5rem;
      color: #38bdf8;
    }
    .row {
      display: flex;
      justify-content: space-between;
      padding: 0.65rem 0;
      border-bottom: 1px solid #334155;
      gap: 1rem;
    }
    .row:last-child {
      border-bottom: none;
    }
    .label {
      color: #94a3b8;
      font-weight: 500;
    }
    .value {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #f8fafc;
      word-break: break-all;
      text-align: right;
    }
  </style>
</head>
<body>
  <main class="card">
    <h1>Cloud Pulse</h1>
    <div class="row">
      <span class="label">Hostname</span>
      <span class="value">${hostname}</span>
    </div>
    <div class="row">
      <span class="label">Timestamp</span>
      <span class="value">${timestamp}</span>
    </div>
  </main>
</body>
</html>`);
});

// Bind to 0.0.0.0 (Express default) so the server accepts traffic
// from outside the container via Docker port mapping (-p 3000:3000).
const server = app.listen(PORT, () => {
  console.log(`cloud-pulse listening on port ${PORT} (host: ${os.hostname()})`);
});

// Handle container stop signals (docker stop sends SIGTERM) cleanly
// instead of waiting for Docker's 10s SIGKILL timeout.
function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
