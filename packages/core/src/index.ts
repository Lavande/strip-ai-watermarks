import {
  ALL_SPECS,
  HOMOGLYPH_SPECS,
  WATERMARK_SPECS,
  type WatermarkCategory,
  type WatermarkSpec,
} from './specs.js';

export { ALL_SPECS, HOMOGLYPH_SPECS, WATERMARK_SPECS };
export type { WatermarkCategory, WatermarkSpec };

export interface CleanOptions {
  /** Normalize abnormal spaces like U+202F and U+00A0 to regular ASCII spaces. Default: true. */
  normalizeSpaces?: boolean;
  /** Strip invisible bidi/format characters like U+00AD, U+200E, U+2061-U+2064. Default: true. */
  stripBidiFormat?: boolean;
  /** Detect and normalize Cyrillic/Greek homoglyphs. Default: true. */
  normalizeHomoglyphs?: boolean;
  /** Preserve authentic Russian/Ukrainian/Greek text when checking homoglyphs. Default: true. */
  protectNonLatinScripts?: boolean;
  /** Preserve U+200D (ZWJ) inside compound emoji sequences (e.g. 👨‍👩‍👧‍👦). Default: true. */
  preserveEmojiZwj?: boolean;
}

export interface HighlightOptions extends CleanOptions {
  /** Custom formatter for highlighted invisible characters. Default: (spec) => `[${spec.codepoint}]`. */
  formatTag?: (spec: WatermarkSpec) => string;
}

export interface WatermarkItem {
  codepoint: string;
  name: string;
  category: WatermarkCategory;
  count: number;
  char: string;
  replaceWith: string;
}

export interface WatermarkMatch {
  codepoint: string;
  name: string;
  category: WatermarkCategory;
  /** 0-based code-point index in the input string. */
  index: number;
  /** 1-based line number. */
  line: number;
  /** 1-based column number (in code points). */
  column: number;
}

export interface WatermarkScanReport {
  hasWatermarks: boolean;
  totalCount: number;
  normalizedSpaces: number;
  items: WatermarkItem[];
  matches: WatermarkMatch[];
  cleanedText: string;
}

const WATERMARK_BY_CHAR = new Map<string, WatermarkSpec>(
  WATERMARK_SPECS.map((s) => [s.char, s])
);
const HOMOGLYPH_BY_CHAR = new Map<string, WatermarkSpec>(
  HOMOGLYPH_SPECS.map((s) => [s.char, s])
);

const LATIN_LETTER_RE = /[A-Za-z]/;
const CYRILLIC_OR_GREEK_RE = /[\u0400-\u04FF\u0370-\u03FF]/;
const EMOJI_PART_RE = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u20E3]/u;

function isEmojiZwjContext(chars: string[], idx: number): boolean {
  const prev = idx > 0 ? chars[idx - 1] : '';
  const next = idx < chars.length - 1 ? chars[idx + 1] : '';
  return EMOJI_PART_RE.test(prev) && EMOJI_PART_RE.test(next);
}

function analyze(
  input: string,
  options: CleanOptions = {},
  formatTag?: (spec: WatermarkSpec) => string
): { report: WatermarkScanReport; highlighted: string } {
  const {
    normalizeSpaces = true,
    stripBidiFormat = true,
    normalizeHomoglyphs = true,
    protectNonLatinScripts = true,
    preserveEmojiZwj = true,
  } = options;

  const counts = new Map<string, number>();
  const matches: WatermarkMatch[] = [];
  let normalizedSpaces = 0;
  let totalCount = 0;

  let isPredominantlyLatin = true;
  if (normalizeHomoglyphs && protectNonLatinScripts) {
    let latinCount = 0;
    let cyrillicOrGreekCount = 0;
    for (const ch of input) {
      if (LATIN_LETTER_RE.test(ch)) latinCount += 1;
      else if (CYRILLIC_OR_GREEK_RE.test(ch)) cyrillicOrGreekCount += 1;
    }
    isPredominantlyLatin = latinCount > 0 && latinCount >= cyrillicOrGreekCount * 2;
  }

  const chars = Array.from(input);
  const outChars: string[] = [];
  const highlightChars: string[] = [];

  let line = 1;
  let column = 1;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    let matchedSpec: WatermarkSpec | undefined;

    const wmSpec = WATERMARK_BY_CHAR.get(ch);
    if (wmSpec) {
      const categoryEnabled =
        wmSpec.category === 'zero-width' ||
        (wmSpec.category === 'space' && normalizeSpaces) ||
        (wmSpec.category === 'bidi-format' && stripBidiFormat);

      if (categoryEnabled) {
        if (ch === '\u200D' && preserveEmojiZwj && isEmojiZwjContext(chars, i)) {
          matchedSpec = undefined;
        } else {
          matchedSpec = wmSpec;
        }
      }
    } else if (normalizeHomoglyphs) {
      const hgSpec = HOMOGLYPH_BY_CHAR.get(ch);
      if (hgSpec) {
        if (!protectNonLatinScripts) {
          matchedSpec = hgSpec;
        } else {
          const prev = i > 0 ? chars[i - 1] : '';
          const next = i < chars.length - 1 ? chars[i + 1] : '';
          const adjacentToLatin = LATIN_LETTER_RE.test(prev) || LATIN_LETTER_RE.test(next);
          if (adjacentToLatin || isPredominantlyLatin) {
            matchedSpec = hgSpec;
          }
        }
      }
    }

    if (matchedSpec) {
      counts.set(matchedSpec.codepoint, (counts.get(matchedSpec.codepoint) ?? 0) + 1);
      totalCount += 1;
      if (matchedSpec.category === 'space' && matchedSpec.replaceWith === ' ') {
        normalizedSpaces += 1;
      }
      matches.push({
        codepoint: matchedSpec.codepoint,
        name: matchedSpec.name,
        category: matchedSpec.category,
        index: i,
        line,
        column,
      });
      outChars.push(matchedSpec.replaceWith);
      if (formatTag) {
        highlightChars.push(formatTag(matchedSpec));
      }
    } else {
      outChars.push(ch);
      if (formatTag) {
        highlightChars.push(ch);
      }
    }

    if (ch === '\n') {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  const items: WatermarkItem[] = ALL_SPECS.filter((s) => counts.has(s.codepoint)).map((s) => ({
    codepoint: s.codepoint,
    name: s.name,
    category: s.category,
    count: counts.get(s.codepoint) ?? 0,
    char: s.char,
    replaceWith: s.replaceWith,
  }));

  return {
    report: {
      hasWatermarks: totalCount > 0,
      totalCount,
      normalizedSpaces,
      items,
      matches,
      cleanedText: outChars.join(''),
    },
    highlighted: formatTag ? highlightChars.join('') : '',
  };
}

/**
 * Scan text for invisible Unicode AI watermarks, abnormal spaces, and spoofed homoglyphs,
 * returning detailed counts, line/column positions, and the cleaned text.
 */
export function scanWatermarks(input: string, options?: CleanOptions): WatermarkScanReport {
  return analyze(input, options).report;
}

/**
 * Strip invisible Unicode watermarks and normalize spoofed homoglyphs, returning clean text.
 */
export function cleanWatermarks(input: string, options?: CleanOptions): string {
  return analyze(input, options).report.cleanedText;
}

/**
 * Quick boolean check for whether text contains any invisible watermarks or spoofed homoglyphs.
 */
export function hasWatermarks(input: string, options?: CleanOptions): boolean {
  return analyze(input, options).report.hasWatermarks;
}

/**
 * Render invisible characters and spoofed homoglyphs inline as visible tags (e.g. `[U+200B]`).
 */
export function highlightWatermarks(input: string, options: HighlightOptions = {}): string {
  const { formatTag = (spec) => `[${spec.codepoint}]`, ...cleanOpts } = options;
  return analyze(input, cleanOpts, formatTag).highlighted;
}
