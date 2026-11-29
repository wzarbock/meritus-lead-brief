// Local preview: serves the test page and its endpoints on http://localhost:8888
// Storage is in memory and both connections are simulated.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import testPage from "./netlify/functions/test-page.mjs";
import { run } from "./netlify/functions/process.mjs";

const PORT = process.env.PORT || 8888;

createServer(async (req, res) => {
  try {
    if (req.url.startsWith("/api/process")) {
      // As on Netlify: answer at once, do the work afterwards.
      res.writeHead(202).end();
      run().catch((err) => console.error("process:", err.message));
      return;
    }
    if (req.url.startsWith("/api/test/")) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const request = new Request(`http://localhost:${PORT}${req.url}`, {
        method: req.method,
        headers: req.headers,
        body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
      });
      const response = await testPage(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(Buffer.from(await response.arrayBuffer()));
    }
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(await readFile(new URL("./public/index.html", import.meta.url)));
    }
    res.writeHead(404).end("Not found");
  } catch (err) {
    console.error(err);
    res.writeHead(500).end("Error");
  }
}).listen(PORT, () => console.log(`Test page: http://localhost:${PORT}`));
