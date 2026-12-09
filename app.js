#!/usr/bin/env node
/**
 * cPanel startup file — "Setup Node.js App" (Passenger).
 *
 * In cPanel set:
 *   Application startup file:  app.js
 * and use Node.js 20 or newer. Passenger gives the port in the PORT
 * environment variable, so this file never hard-codes a port.
 *
 * You can also run it by hand:
 *   PORT=3000 node app.js
 *
 * `npm run build` must have been run once before the app can start.
 */
"use strict";

const http = require("http");
const path = require("path");

const root = __dirname;
process.chdir(root);

// Passenger runs with NODE_ENV=production. Keep that unless it is set.
if (!process.env.NODE_ENV) process.env.NODE_ENV = "production";

// `next start` loads .env by itself; a custom server must do it.
try {
  require("@next/env").loadEnvConfig(root);
} catch {
  // @next/env is missing (dependencies not installed). cPanel environment
  // variables must then hold DATABASE_URL and AUTH_SECRET.
}

let next;
try {
  next = require("next");
} catch {
  console.error("next is not installed. Run: npm install --include=dev");
  process.exit(1);
}

const port = Number(process.env.PORT) || 3000;
// Passenger proxies from the same machine, so a local bind is enough.
const hostname = process.env.ZOUCHAN_HOST || "127.0.0.1";

const app = next({ dev: false, dir: root, hostname, port, customServer: true });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      handle(req, res).catch((error) => {
        console.error("Request failed:", req.method, req.url, error);
        if (!res.headersSent) res.statusCode = 500;
        res.end("Internal Server Error");
      });
    });

    server.on("error", (error) => {
      console.error(`Cannot listen on ${hostname}:${port} —`, error.message);
      process.exit(1);
    });

    server.listen(port, hostname, () => {
      console.log(`Zouchan is running on http://${hostname}:${port}`);
    });
  })
  .catch((error) => {
    console.error("Next.js failed to start:", error);
    process.exit(1);
  });
