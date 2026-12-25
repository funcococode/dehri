// Local studio for the product images. Run `npm run render`, open http://localhost:4600
// and press "Render everything". Images are written to public/images.
import http from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(root, "public/images");
const files = {
  "/": [path.join(here, "index.html"), "text/html"],
  "/studio.js": [path.join(here, "studio.js"), "text/javascript"],
  "/cloth.js": [path.join(here, "cloth.js"), "text/javascript"],
  "/ink.js": [path.join(here, "ink.js"), "text/javascript"],
  "/patterns.js": [path.join(here, "patterns.js"), "text/javascript"],
  "/products.json": [path.join(root, "src/data/products.json"), "application/json"],
  "/three.module.js": [path.join(root, "node_modules/three/build/three.module.js"), "text/javascript"],
  "/three.core.js": [path.join(root, "node_modules/three/build/three.core.js"), "text/javascript"],
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "POST" && url.pathname === "/save") {
      const name = url.searchParams.get("name") ?? "";
      if (!/^[a-z0-9-]+\.webp$/.test(name)) return res.writeHead(400).end();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      await mkdir(out, { recursive: true });
      await writeFile(path.join(out, name), Buffer.concat(chunks));
      return res.writeHead(204).end();
    }
    const f = files[url.pathname];
    if (!f) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": f[1], "cache-control": "no-store" });
    res.end(await readFile(f[0]));
  })
  .listen(4600, "127.0.0.1", () => console.log("Render studio: http://localhost:4600"));
