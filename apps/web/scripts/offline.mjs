import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, relative } from "node:path";
const root = "out";
async function walk(dir) {
  const files = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, d.name);
    if (d.isDirectory()) files.push(...(await walk(path)));
    else if (!path.endsWith(".map"))
      files.push("/" + relative(root, path).replaceAll("\\", "/"));
  }
  return files;
}
const assets = (await walk(root)).filter((x) => x !== "/sw.js");
assets.push("/");
const hashes = new Set();
for (const asset of assets.filter((a) => a.endsWith(".html"))) {
  const html = await readFile(join(root, asset), "utf8");
  for (const match of html.matchAll(
    /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g,
  ))
    hashes.add(
      `'sha256-${createHash("sha256").update(match[1]).digest("base64")}'`,
    );
}
await writeFile(
  join(root, "_headers"),
  `/*\n  Content-Security-Policy: default-src 'none'; script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(" ")}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Permissions-Policy: camera=(self), microphone=(), geolocation=()\n`,
);
const version = createHash("sha256")
  .update(JSON.stringify(assets) + Date.now())
  .digest("hex")
  .slice(0, 12);
await writeFile(
  join(root, "sw.js"),
  `const CACHE='smart-expense-${version}';const ASSETS=${JSON.stringify(assets)};self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('smart-expense-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;try{return await fetch(e.request)}catch{if(e.request.mode==='navigate')return c.match('/index.html');throw Error('Offline asset unavailable')}}))});`,
);
