# Dependency decisions

Versions are locked in pnpm-lock.yaml. Expo 55.0.32 selects React 19.2.0, React Native 0.83.10, Reanimated 4.2.1 and Worklets 0.7.4; `expo install --check` is the compatibility check. Next.js uses the same React version. Node 22 is required for tooling and ESM interop.

Runtime validation was upgraded to Zod 4.6.7, Drizzle to 0.45.4 and i18next to 26.3.4 after audit advisories. `decode-uri-component` is overridden to the patched 0.5.1. Because its consumer query-string 7 is CommonJS, `patches/query-string@7.1.3.patch` accepts either a default ESM export or CommonJS function. Keep that patch with the lockfile; native bundling is tested after changes.

The remaining production-tree audit findings originate in Expo's **development CLI**: Zod 3, glob and minimatch. They are not dependencies of the web static application. Do not expose the Metro/development server to untrusted networks. An SDK/tooling upgrade or a reviewed upstream-compatible patch is required to eliminate these findings; forcing Zod 3 to Zod 4 or glob across major versions without verification is not a safe resolution. These are recorded release review items, not suppressed advisories.

Native build uses the bundled Google ML Kit text model, SQLCipher via Expo SQLite, and Android Keystore. Web uses bundled Tesseract assets and fast traineddata. No paid service, remote font, telemetry SDK or cloud data store was added. Framework CLI telemetry is a development-tool setting; application financial data is never submitted by this code.

Most application libraries use MIT/ISC/Apache licenses. Manrope uses OFL and ML Kit is governed by Google SDK terms. Before distributing a signed binary, review its third-party notices and store requirements. See [OCR asset provenance](OCR_ENGINE.md).
