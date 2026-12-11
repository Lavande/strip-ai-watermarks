# strip-ai-watermarks

[![npm version](https://img.shields.io/npm/v/strip-ai-watermarks.svg)](https://www.npmjs.com/package/strip-ai-watermarks)
[![npm downloads](https://img.shields.io/npm/dm/strip-ai-watermarks.svg)](https://www.npmjs.com/package/strip-ai-watermarks)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Try Online at InkSonar](https://img.shields.io/badge/Try%20Online-InkSonar-0f766e.svg)](https://inksonar.com/ai-watermark-detector)

Zero-dependency TypeScript library, CLI, and local MCP Server to detect and strip **invisible Unicode AI watermarks** (zero-width characters, ChatGPT `U+202F` narrow no-break spaces, soft hyphens, invisible operators) and **spoofed Cyrillic/Greek homoglyphs** — without breaking composite emojis (`👨‍👩‍👧‍👦`) or genuine Russian/Greek text.

Built and maintained by **[InkSonar](https://inksonar.com)** — browser-native AI writing detector & invisible Unicode watermark cleaner.

> **Prefer a browser tool?** Inspect and clean documents visually with zero uploads using the free [InkSonar AI Watermark Detector](https://inksonar.com/ai-watermark-detector).

---

## Packages in this Monorepo

| Package | Description | Dependencies |
| --- | --- | --- |
| [`strip-ai-watermarks`](./packages/core) | Core JS/TS library (ESM + CJS) & CLI (`npx strip-ai-watermarks`) | **0** |
| [`strip-ai-watermarks-mcp`](./packages/mcp) | Local stdio MCP Server for Claude Desktop, Cursor, Windsurf & Antigravity | `@modelcontextprotocol/sdk`, `zod` |

---

## Quick Start

### 1. Library (Node.js / Browser / Edge)

```bash
npm install strip-ai-watermarks
```

```ts
import {
  scanWatermarks,
  cleanWatermarks,
  hasWatermarks,
  highlightWatermarks,
} from 'strip-ai-watermarks';

const raw = 'Hello\u200B\u202Fworld with Cyrillic \u0430 and emoji 👨‍👩‍👧‍👦';

hasWatermarks(raw); // true

const report = scanWatermarks(raw);
console.log(report.totalCount); // 3
console.log(report.cleanedText); // "Hello world with Cyrillic a and emoji 👨‍👩‍👧‍👦"

console.log(highlightWatermarks(raw));
// "Hello[U+200B][U+202F]world with Cyrillic [U+0430] and emoji 👨‍👩‍👧‍👦"

const clean = cleanWatermarks(raw);
```

### 2. CLI (Zero Install via `npx`)

```bash
# Clean clipboard on macOS
pbpaste | npx strip-ai-watermarks | pbcopy

# Inspect a Markdown file and highlight hidden characters
npx strip-ai-watermarks article.md --highlight

# Clean a file in-place
npx strip-ai-watermarks article.md --fix

# CI / pre-commit check (exits with code 1 if watermarks are found)
npx strip-ai-watermarks --check docs/guide.md README.md

# Machine-readable JSON output
npx strip-ai-watermarks article.md --json
```

### 3. Local MCP Server (Claude Desktop / Cursor / Windsurf / Antigravity)

Add to your MCP client configuration (no API key required, 100% local):

```json
{
  "mcpServers": {
    "strip-ai-watermarks": {
      "command": "npx",
      "args": ["-y", "strip-ai-watermarks-mcp"]
    }
  }
}
```

Exposed MCP tools:
- `scan_watermarks` — Detect invisible Unicode characters & homoglyphs with line/column positions and highlighted preview.
- `clean_watermarks` — Return sanitized text and per-codepoint removal counts.
- `clean_file_watermarks` — Inspect or clean a local UTF-8 file (`dryRun: true` by default).

---

## Why `strip-ai-watermarks`?

- **Emoji-safe by default**: Naive regexes strip every `U+200D` (ZWJ), breaking compound emojis like `👨‍👩‍👧‍👦` or `👩‍💻`. `strip-ai-watermarks` preserves ZWJ inside emoji sequences (`preserveEmojiZwj: true`).
- **Multilingual-safe by default**: Cyrillic/Greek homoglyphs (`\u0430` vs `a`) are only flagged when mixed into Latin words or predominantly Latin prose (`protectNonLatinScripts: true`), so genuine Russian, Ukrainian, and Greek documents are never corrupted.
- **Zero dependencies & tiny footprint**: Works in Node.js, Cloudflare Workers, Deno, Bun, and browsers.

---

## Supported Invisible Characters & Homoglyphs

| Category | Codepoints | Examples / Notes |
| --- | --- | --- |
| Zero-Width & Joiners | `U+200B`, `U+200C`, `U+200D`, `U+2060`, `U+FEFF`, `U+034F` | Zero-Width Space, ZWNJ, ZWJ (emoji-safe), Word Joiner, BOM, CGJ |
| Formatting & Bidi Controls | `U+00AD`, `U+200E`, `U+200F`, `U+2061`–`U+2064` | Soft Hyphen, LRM, RLM, Invisible Math Operators |
| Abnormal Spaces | `U+202F`, `U+00A0`, `U+2007`, `U+2008`, `U+2009`, `U+200A`, `U+205F` | Narrow No-Break Space (`U+202F` frequently seen in LLM outputs), NBSP, Thin/Hair Space |
| Cyrillic & Greek Homoglyphs | `U+0430`, `U+0435`, `U+043E`, `U+0440`, `U+0441`, `U+0443`, `U+0445`, `U+0456`, `U+0455`, `U+0410`–`U+0425`, `U+03BF`, `U+03B1` | Visually identical Latin lookalikes normalized safely in Latin prose |

---

## Need Full AI Content Detection?

Invisible Unicode watermarks are only the surface layer of AI-generated text. If you need full editorial AI writing analysis with **browser-local WebAssembly (0 bytes uploaded)** or **deep neural sentence-level detection**, visit **[InkSonar](https://inksonar.com)** or try the **[Private AI Detector](https://inksonar.com/private-ai-detector)**.

---

## License

[MIT](./LICENSE) © [InkSonar](https://inksonar.com)
