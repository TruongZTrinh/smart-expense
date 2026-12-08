# Local capture engine

Web assets in `apps/web/public/ocr` are packaged with the application. `scripts/ocr-assets.mjs` reproduces the worker, core WASM and fast English/Vietnamese models. Asset download occurs during development setup, before any user screenshots exist. The runtime specifies local worker/core/language paths and terminates the worker after a batch.

Web preprocessing uses grayscale, contrast and bounded image scaling. Up to 10 screenshots are recognized sequentially. Native uses Expo Image Manipulator and bundled ML Kit Text Recognition 16.0.1; temporary resized images are deleted afterward. A fixture using generated banking text verifies local browser OCR without remote requests.

Parsing recognizes MB Bank, Vietcombank, Techcombank, BIDV, ACB and MoMo names, but uses conservative labeled-field extraction rather than claiming comprehensive bank-layout coverage. It prefers a labeled transaction amount, never an available balance. It accepts a labeled transaction timestamp and ignores status-bar time. Amount/date/provider/success uncertainties become warnings. Impossible dates and authentication messages are rejected. A receipt can produce a draft for manual correction; line-item receipt recognition is not implemented.

Natural text such as `Ăn sáng 35k, cà phê 25k, đổ xăng 50k` becomes three local drafts. Merchant rules run before built-in category keywords. Duplicates match a provider/reference or account/direction/amount within two minutes. Legitimate repeated purchases can be confirmed as separate transactions after review.

## Asset provenance

- Tesseract.js 7 and tesseract.js-core: npm packages, Apache-2.0; bundled package notices retained.
- Fast `eng` and `vie` traineddata: [official tessdata_fast 4.1.0](https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0), Apache-2.0.
- ML Kit bundled Latin model: [Google Text Recognition documentation](https://developers.google.com/ml-kit/vision/text-recognition/v2/android), distributed under the applicable Google SDK terms.
- Manrope: bundled `@fontsource-variable/manrope`, SIL Open Font License.
- Lucide icons: ISC. App leaf mark is an original simple SVG derived from the same leaf concept; no external image assets, user photos or generated marketing claims are used.

The web dev and production build commands run both OCR and PDF asset preparation before Next.js starts or exports. A fresh clone therefore generates the same local worker, WASM, language models and PDF resources as an existing development machine. English/Vietnamese model downloads happen during setup/build; recognition uses same-origin assets and does not upload user documents.
