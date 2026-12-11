import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  highlightWatermarks,
  scanWatermarks,
  type CleanOptions,
} from './index.js';

interface CliArgs {
  files: string[];
  fix: boolean;
  check: boolean;
  json: boolean;
  highlight: boolean;
  help: boolean;
  options: CleanOptions;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    files: [],
    fix: false,
    check: false,
    json: false,
    highlight: false,
    help: false,
    options: {},
  };

  for (const arg of argv) {
    if (arg === '-h' || arg === '--help') args.help = true;
    else if (arg === '--fix' || arg === '-w') args.fix = true;
    else if (arg === '--check' || arg === '-c') args.check = true;
    else if (arg === '--json') args.json = true;
    else if (arg === '--highlight') args.highlight = true;
    else if (arg === '--no-spaces') args.options.normalizeSpaces = false;
    else if (arg === '--no-homoglyphs') args.options.normalizeHomoglyphs = false;
    else if (arg === '--no-bidi') args.options.stripBidiFormat = false;
    else if (arg === '--no-emoji-protect') args.options.preserveEmojiZwj = false;
    else if (!arg.startsWith('-')) args.files.push(arg);
    else {
      process.stderr.write(`Unknown option: ${arg}\nRun with --help for usage.\n`);
      process.exit(2);
    }
  }

  return args;
}

function printHelp(): void {
  process.stdout.write(`strip-ai-watermarks — Detect & strip invisible Unicode AI watermarks and homoglyphs

Usage:
  strip-ai-watermarks [options] [files...]
  pbpaste | strip-ai-watermarks | pbcopy

Options:
  --fix, -w            Clean files in-place
  --check, -c          Exit with code 1 if any watermarks are found (CI / pre-commit)
  --highlight          Print text with invisible characters shown as [U+XXXX]
  --json               Output structured JSON report
  --no-spaces          Keep abnormal spaces (U+202F, U+00A0, etc.) untouched
  --no-homoglyphs      Skip Cyrillic/Greek homoglyph normalization
  --no-bidi            Keep bidi/formatting marks (U+00AD, U+200E, etc.)
  --no-emoji-protect   Strip U+200D even inside compound emoji sequences
  -h, --help           Show this help message

Online visual scanner: https://inksonar.com/ai-watermark-detector
`);
}

function readStdin(): Promise<string> {
  return new Promise((resolvePromise, rejectPromise) => {
    const chunks: Buffer[] = [];
    process.stdin.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    process.stdin.on('end', () => resolvePromise(Buffer.concat(chunks).toString('utf8')));
    process.stdin.on('error', rejectPromise);
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  // Stdin pipe mode when no files are passed
  if (args.files.length === 0) {
    if (process.stdin.isTTY) {
      printHelp();
      return;
    }

    const input = await readStdin();
    const report = scanWatermarks(input, args.options);

    if (args.json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else if (args.highlight) {
      process.stdout.write(highlightWatermarks(input, args.options));
    } else if (args.check) {
      if (report.hasWatermarks) {
        process.stderr.write(`Found ${report.totalCount} invisible watermark(s) in stdin.\n`);
        process.exit(1);
      }
    } else {
      process.stdout.write(report.cleanedText);
    }

    if (args.check && report.hasWatermarks) {
      process.exit(1);
    }
    return;
  }

  // File mode
  const jsonResults: Array<{
    file: string;
    totalCount: number;
    fixed: boolean;
    items: ReturnType<typeof scanWatermarks>['items'];
  }> = [];

  let foundAny = false;

  for (const filePath of args.files) {
    const absPath = resolve(filePath);
    const content = readFileSync(absPath, 'utf8');
    const report = scanWatermarks(content, args.options);

    if (report.hasWatermarks) {
      foundAny = true;
    }

    if (args.fix && report.hasWatermarks) {
      writeFileSync(absPath, report.cleanedText, 'utf8');
    }

    if (args.json) {
      jsonResults.push({
        file: filePath,
        totalCount: report.totalCount,
        fixed: Boolean(args.fix && report.hasWatermarks),
        items: report.items,
      });
      continue;
    }

    if (args.highlight) {
      process.stdout.write(`--- ${filePath} (${report.totalCount} found) ---\n`);
      process.stdout.write(`${highlightWatermarks(content, args.options)}\n`);
      continue;
    }

    if (report.hasWatermarks) {
      const breakdown = report.items.map((i) => `${i.codepoint}×${i.count}`).join(', ');
      const action = args.fix ? 'CLEANED' : 'FOUND';
      process.stdout.write(`${action} ${filePath}: ${report.totalCount} (${breakdown})\n`);
    } else if (!args.check) {
      process.stdout.write(`OK ${filePath}: 0 watermarks\n`);
    }
  }

  if (args.json) {
    process.stdout.write(`${JSON.stringify(jsonResults, null, 2)}\n`);
  }

  if (args.check && foundAny) {
    process.exit(1);
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`strip-ai-watermarks error: ${message}\n`);
  process.exit(1);
});
