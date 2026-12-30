# Third-Party Notices

This project includes the following third-party dependencies. Each dependency is licensed under its own terms. Nothing in the proprietary LICENSE restricts rights granted by these licenses.

The emoji shortcode table in `src/shared/emoji-map.ts` is generated from gemoji data (MIT — <https://github.com/github/gemoji>). 

Emoji in PDF exports use the bundled Noto Emoji font (SIL Open Font License 1.1 — <https://github.com/googlefonts/noto-emoji>) in `src/shared/noto-emoji.ts`.

The monospace font in `src/shared/roboto-mono.ts` is Roboto Mono (Apache-2.0 — <https://github.com/googlefonts/RobotoMono>), embedded as base64 data for code blocks in PDF exports.

- react — MIT License — <https://github.com/facebook/react/blob/main/LICENSE>
- react-dom — MIT License — <https://github.com/facebook/react/blob/main/LICENSE>
- @jetbrains/ring-ui-built — Apache-2.0 — <https://github.com/JetBrains/ring-ui>
- @jetbrains/icons — Apache-2.0 — <https://github.com/JetBrains/icons>
- @jetbrains/youtrack-apps-tools — Apache-2.0 — <https://github.com/JetBrains/youtrack-apps> (only the `dx/api` client is bundled into the widgets)
- pdfmake — MIT License — <https://github.com/bpampuch/pdfmake> (bundles PDFKit, MIT; Roboto fonts, Apache-2.0 — <https://github.com/googlefonts/roboto>)
- katex — MIT License — <https://github.com/KaTeX/KaTeX> (KaTeX CSS and WOFF2 fonts are bundled for rendering LaTeX formulas)

---

Dev-only tools (not distributed to end users unless explicitly bundled):

- vite — MIT License — <https://github.com/vitejs/vite/blob/main/LICENSE>
- typescript — Apache-2.0 — <https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt>
- @vitejs/plugin-react — MIT License — <https://github.com/vitejs/vite-plugin-react>
- vite-plugin-static-copy — MIT License — <https://github.com/sapphi-red/vite-plugin-static-copy>
