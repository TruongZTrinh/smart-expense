import { cp, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
const require = createRequire(import.meta.url),
  root = "public/ocr";
await mkdir(join(root, "lang"), { recursive: true });
const pkg = dirname(require.resolve("tesseract.js/package.json"));
await cp(join(pkg, "dist/worker.min.js"), join(root, "worker.min.js"));
const core = dirname(
  createRequire(join(pkg, "package.json")).resolve(
    "tesseract.js-core/package.json",
  ),
);
await cp(core, join(root, "core"), {
  recursive: true,
  filter: (p) => !p.includes("node_modules") || p.startsWith(core),
});
for (const lang of ["eng", "vie"]) {
  const url = `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/${lang}.traineddata`;
  const response = await fetch(url);
  if (!response.ok) throw Error(`Language download failed: ${response.status}`);
  const { gzipSync } = await import("node:zlib");
  await writeFile(
    join(root, "lang", lang + ".traineddata.gz"),
    gzipSync(new Uint8Array(await response.arrayBuffer())),
  );
}
console.log("Local OCR worker, WASM and English/Vietnamese models installed.");
