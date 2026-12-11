# strip-ai-watermarks

Zero-dependency TypeScript library & CLI to detect and strip **invisible Unicode AI watermarks** (`U+200B`, ChatGPT `U+202F`, `U+FEFF`, soft hyphens) and **spoofed Cyrillic/Greek homoglyphs** — without breaking compound emojis (`👨‍👩‍👧‍👦`) or genuine Russian/Greek text.

Built & maintained by **[InkSonar](https://inksonar.com)**.

> **Want to inspect & clean text in your browser without installing anything?** Try the free **[InkSonar AI Watermark Detector](https://inksonar.com/ai-watermark-detector)** (100% browser-local, 0 bytes uploaded).

---

## Install

```bash
npm install strip-ai-watermarks
```

Or run the CLI directly with `npx`:

```bash
pbpaste | npx strip-ai-watermarks | pbcopy
```

---

## JavaScript / TypeScript API

```ts
import {
  scanWatermarks,
  cleanWatermarks,
  hasWatermarks,
  highlightWatermarks,
} from 'strip-ai-watermarks';

const input = 'AI\u202Fgenerated\u200B text with Cyrillic \u0430 and 👨‍👩‍👧‍👦';

hasWatermarks(input); // true

const report = scanWatermarks(input);
// report.totalCount === 3
// report.cleanedText === 'AI generated text with Cyrillic a and 👨‍👩‍👧‍👦'
// report.matches => [{ codepoint: 'U+202F', line: 1, column: 3, ... }, ...]

cleanWatermarks(input);
// 'AI generated text with Cyrillic a and 👨‍👩‍👧‍👦'

highlightWatermarks(input);
// 'AI[U+202F]generated[U+200B] text with Cyrillic [U+0430] and 👨‍👩‍👧‍👦'
```

### Options

```ts
interface CleanOptions {
  normalizeSpaces?: boolean;       // default: true (U+202F, U+00A0, U+2009, ...)
  stripBidiFormat?: boolean;       // default: true (U+00AD, U+200E, U+200F, U+2061-2064)
  normalizeHomoglyphs?: boolean;   // default: true (22 Cyrillic/Greek Latin lookalikes)
  protectNonLatinScripts?: boolean;// default: true (preserves genuine Russian/Greek text)
  preserveEmojiZwj?: boolean;      // default: true (preserves 👨‍👩‍👧‍👦, 👩‍💻)
}
```

---

## CLI Usage

```bash
# Clean stdin and output to stdout
pbpaste | npx strip-ai-watermarks | pbcopy

# Highlight invisible characters in a file
npx strip-ai-watermarks draft.md --highlight

# Clean files in-place
npx strip-ai-watermarks draft.md --fix

# Fail CI / pre-commit if hidden watermarks exist (exit code 1)
npx strip-ai-watermarks --check README.md docs/*.md

# JSON output
npx strip-ai-watermarks draft.md --json
```

---

## Also Available as a Local MCP Server

Want Claude Desktop, Cursor, Windsurf, or Antigravity to clean invisible watermarks automatically? Use [`strip-ai-watermarks-mcp`](https://www.npmjs.com/package/strip-ai-watermarks-mcp).

---

## Need Full AI Writing Detection?

Invisible Unicode characters are only the surface layer. For full editorial AI writing detection with browser-local WebAssembly and deep neural sentence-level analysis, visit **[InkSonar](https://inksonar.com)**.

## License

MIT © [InkSonar](https://inksonar.com)
