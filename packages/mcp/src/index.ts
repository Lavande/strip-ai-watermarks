import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  highlightWatermarks,
  scanWatermarks,
  type CleanOptions,
} from 'strip-ai-watermarks';
import { z } from 'zod';

const optionsSchema = {
  normalizeSpaces: z
    .boolean()
    .optional()
    .describe('Normalize abnormal spaces like U+202F and U+00A0 to ASCII spaces (default: true).'),
  stripBidiFormat: z
    .boolean()
    .optional()
    .describe('Strip invisible bidi/format characters like U+00AD and U+200E (default: true).'),
  normalizeHomoglyphs: z
    .boolean()
    .optional()
    .describe('Normalize Cyrillic/Greek homoglyphs mixed into Latin text (default: true).'),
  protectNonLatinScripts: z
    .boolean()
    .optional()
    .describe('Preserve authentic Russian, Ukrainian, and Greek documents (default: true).'),
  preserveEmojiZwj: z
    .boolean()
    .optional()
    .describe('Preserve U+200D inside compound emoji sequences like 👨‍👩‍👧‍👦 (default: true).'),
};

function extractOptions(args: CleanOptions): CleanOptions {
  return {
    normalizeSpaces: args.normalizeSpaces,
    stripBidiFormat: args.stripBidiFormat,
    normalizeHomoglyphs: args.normalizeHomoglyphs,
    protectNonLatinScripts: args.protectNonLatinScripts,
    preserveEmojiZwj: args.preserveEmojiZwj,
  };
}

const server = new McpServer({
  name: 'strip-ai-watermarks-mcp',
  version: '1.0.0',
});

server.tool(
  'scan_watermarks',
  'Scan text for invisible Unicode AI watermarks (zero-width spaces, U+202F, soft hyphens) and spoofed Cyrillic/Greek homoglyphs. Returns structured counts, line/column offsets, and an inline highlighted preview.',
  {
    text: z.string().describe('The text to inspect for hidden Unicode watermarks or homoglyphs.'),
    ...optionsSchema,
  },
  async (args) => {
    const opts = extractOptions(args);
    const report = scanWatermarks(args.text, opts);
    const highlighted = highlightWatermarks(args.text, opts);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              hasWatermarks: report.hasWatermarks,
              totalCount: report.totalCount,
              normalizedSpaces: report.normalizedSpaces,
              items: report.items.map(({ codepoint, name, category, count }) => ({
                codepoint,
                name,
                category,
                count,
              })),
              matches: report.matches.slice(0, 100),
              matchesTruncated: report.matches.length > 100,
              highlightedPreview: highlighted,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  'clean_watermarks',
  'Strip invisible Unicode AI watermarks and normalize spoofed Cyrillic/Greek homoglyphs while preserving compound emojis and genuine non-Latin scripts.',
  {
    text: z.string().describe('The text to sanitize.'),
    ...optionsSchema,
  },
  async (args) => {
    const opts = extractOptions(args);
    const report = scanWatermarks(args.text, opts);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              removedCount: report.totalCount,
              normalizedSpaces: report.normalizedSpaces,
              items: report.items.map(({ codepoint, name, count }) => ({
                codepoint,
                name,
                count,
              })),
              cleanedText: report.cleanedText,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  'clean_file_watermarks',
  'Inspect a local UTF-8 text, Markdown, or source code file for invisible Unicode watermarks and homoglyphs. Set dryRun=false to write the sanitized content back in-place.',
  {
    filePath: z.string().describe('Absolute or relative path to the UTF-8 file to inspect or clean.'),
    dryRun: z
      .boolean()
      .optional()
      .default(true)
      .describe('When true (default), only reports findings without modifying the file.'),
    ...optionsSchema,
  },
  async (args) => {
    const absPath = resolve(args.filePath);
    const content = await readFile(absPath, 'utf8');
    const opts = extractOptions(args);
    const report = scanWatermarks(content, opts);

    let written = false;
    if (!args.dryRun && report.hasWatermarks) {
      await writeFile(absPath, report.cleanedText, 'utf8');
      written = true;
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              filePath: absPath,
              hasWatermarks: report.hasWatermarks,
              totalCount: report.totalCount,
              normalizedSpaces: report.normalizedSpaces,
              dryRun: args.dryRun,
              fileModified: written,
              items: report.items.map(({ codepoint, name, category, count }) => ({
                codepoint,
                name,
                category,
                count,
              })),
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`strip-ai-watermarks-mcp fatal error: ${message}\n`);
  process.exit(1);
});
