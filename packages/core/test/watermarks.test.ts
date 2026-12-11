import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  cleanWatermarks,
  hasWatermarks,
  highlightWatermarks,
  scanWatermarks,
} from '../src/index.js';

describe('strip-ai-watermarks core', () => {
  it('detects and cleans zero-width characters and U+202F spaces', () => {
    const input = 'Hello\u200B\u202Fworld\u00AD!\uFEFF';
    const report = scanWatermarks(input);

    expect(report.hasWatermarks).toBe(true);
    expect(report.totalCount).toBe(4);
    expect(report.normalizedSpaces).toBe(1);
    expect(report.cleanedText).toBe('Hello world!');
    expect(report.items.map((i) => i.codepoint)).toEqual([
      'U+200B',
      'U+FEFF',
      'U+00AD',
      'U+202F',
    ]);
  });

  it('normalizes Cyrillic and Greek homoglyphs inside Latin prose', () => {
    const input = 'This is \u0430 t\u0435st with Greek \u03BFmicron.';
    const report = scanWatermarks(input);

    expect(report.totalCount).toBe(3);
    expect(report.cleanedText).toBe('This is a test with Greek omicron.');
  });

  it('preserves genuine Russian and Greek documents by default', () => {
    const russian = 'Привет мир! Это настоящий русский текст без подмены.';
    const greek = 'Καλημέρα κόσμε! Αυτό είναι ένα αυθεντικό ελληνικό κείμενο.';

    expect(hasWatermarks(russian)).toBe(false);
    expect(cleanWatermarks(russian)).toBe(russian);
    expect(hasWatermarks(greek)).toBe(false);
    expect(cleanWatermarks(greek)).toBe(greek);
  });

  it('preserves compound emoji ZWJ sequences while stripping stray ZWJ', () => {
    const input = 'Family 👨‍👩‍👧‍👦 and dev 👩‍💻 with stray\u200Djoiner';
    const report = scanWatermarks(input);

    expect(report.totalCount).toBe(1);
    expect(report.cleanedText).toBe('Family 👨‍👩‍👧‍👦 and dev 👩‍💻 with strayjoiner');
  });

  it('tracks accurate 1-based line and column offsets and highlights tags', () => {
    const input = 'Line1\nA\u200BB';
    const report = scanWatermarks(input);

    expect(report.matches).toEqual([
      {
        codepoint: 'U+200B',
        name: 'Zero-Width Space',
        category: 'zero-width',
        index: 7,
        line: 2,
        column: 2,
      },
    ]);
    expect(highlightWatermarks(input)).toBe('Line1\nA[U+200B]B');
  });

  it('respects CleanOptions toggles', () => {
    const input = 'A\u202FB\u0430C';
    expect(cleanWatermarks(input, { normalizeSpaces: false })).toBe('A\u202FBaC');
    expect(cleanWatermarks(input, { normalizeHomoglyphs: false })).toBe('A B\u0430C');
  });
});

describe('strip-ai-watermarks CLI', () => {
  const cliPath = resolve(__dirname, '../dist/cli.js');

  it('cleans stdin via pipe', () => {
    const out = execFileSync(process.execPath, [cliPath], {
      input: 'Hello\u200B\u202Fworld',
      encoding: 'utf8',
    });
    expect(out).toBe('Hello world');
  });

  it('supports --check (exit 1) and --fix on files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'strip-wm-'));
    const file = join(dir, 'sample.md');
    writeFileSync(file, 'Test\u200B\u202Fdoc\n', 'utf8');

    try {
      let exitCode = 0;
      try {
        execFileSync(process.execPath, [cliPath, '--check', file], { encoding: 'utf8' });
      } catch (err: unknown) {
        exitCode = (err as { status?: number }).status ?? 0;
      }
      expect(exitCode).toBe(1);

      execFileSync(process.execPath, [cliPath, '--fix', file], { encoding: 'utf8' });
      expect(readFileSync(file, 'utf8')).toBe('Test doc\n');

      // Now --check should pass with exit code 0
      execFileSync(process.execPath, [cliPath, '--check', file], { encoding: 'utf8' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
