# strip-ai-watermarks-mcp

Local, zero-API-key **Model Context Protocol (MCP) Server** for detecting and stripping invisible Unicode AI watermarks (`U+200B`, ChatGPT `U+202F`, soft hyphens, BOM) and spoofed Cyrillic/Greek homoglyphs — powered by [`strip-ai-watermarks`](https://www.npmjs.com/package/strip-ai-watermarks) and maintained by **[InkSonar](https://inksonar.com)**.

- **100% local & private**: Runs over stdio on your machine with zero network requests and no API key.
- **Emoji-safe & multilingual-safe**: Preserves compound emojis (`👨‍👩‍👧‍👦`) and authentic Russian/Greek text.

> **Need a browser UI instead?** Use the free **[InkSonar AI Watermark Detector](https://inksonar.com/ai-watermark-detector)** or explore full AI writing detection at **[InkSonar](https://inksonar.com)**.

---

## Setup

### Claude Desktop / Cursor / Windsurf / Antigravity

Add this entry to your MCP config (`claude_desktop_config.json`, `.cursor/mcp.json`, etc.):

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

### Claude Code

```bash
claude mcp add strip-ai-watermarks -- npx -y strip-ai-watermarks-mcp
```

---

## Available Tools

| Tool | Description |
| --- | --- |
| `scan_watermarks` | Scans input text for hidden Unicode characters & homoglyphs; returns counts, line/column offsets, and an inline `[U+XXXX]` highlighted preview. |
| `clean_watermarks` | Strips invisible watermarks and normalizes spoofed homoglyphs, returning clean text and removal statistics. |
| `clean_file_watermarks` | Inspects a local UTF-8 file (`dryRun: true` by default) and optionally cleans it in-place (`dryRun: false`). |

---

## License

MIT © [InkSonar](https://inksonar.com)
