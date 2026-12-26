import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = path.resolve(__dirname, "../..");
const HARNESS_DIR = __dirname;
const DIST_DIR = path.join(FRONTEND_ROOT, "dist");

// 1x1 transparent PNG for mock snapshot/thumbnail media endpoints
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function safeResolve(baseDir, relPath) {
  const cleanRel = relPath.replace(/^\/+/, "");
  const resolved = path.resolve(baseDir, cleanRel);
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
    return null;
  }
  return resolved;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1:4173");
  const pathname = url.pathname;

  if (pathname.startsWith("/api/frigate_station/media/")) {
    if (pathname.endsWith(".mp4")) {
      res.writeHead(200, { "Content-Type": "video/mp4" });
      res.end(Buffer.alloc(0));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    });
    res.end(TINY_PNG);
    return;
  }

  let filePath = null;
  if (pathname === "/" || pathname === "/harness.html") {
    filePath = path.join(HARNESS_DIR, "harness.html");
  } else if (pathname.startsWith("/dist/")) {
    filePath = safeResolve(DIST_DIR, pathname.slice("/dist/".length));
  } else {
    filePath = safeResolve(HARNESS_DIR, pathname);
  }

  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  fs.createReadStream(filePath).pipe(res);
});

const port = Number(process.env.PLAYWRIGHT_HARNESS_PORT ?? 4173);
server.listen(port, "127.0.0.1", () => {
  // eslint-disable-next-line no-console
  console.log(`Playwright harness listening on http://127.0.0.1:${port}`);
});
