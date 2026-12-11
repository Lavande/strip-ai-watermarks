export type WatermarkCategory = 'zero-width' | 'space' | 'bidi-format' | 'homoglyph';

export interface WatermarkSpec {
  readonly char: string;
  readonly codepoint: string;
  readonly name: string;
  readonly category: WatermarkCategory;
  readonly replaceWith: string;
}

export const WATERMARK_SPECS: readonly WatermarkSpec[] = [
  // Zero-width & joiners
  { char: '\u200B', codepoint: 'U+200B', name: 'Zero-Width Space', category: 'zero-width', replaceWith: '' },
  { char: '\u200C', codepoint: 'U+200C', name: 'Zero-Width Non-Joiner', category: 'zero-width', replaceWith: '' },
  { char: '\u200D', codepoint: 'U+200D', name: 'Zero-Width Joiner', category: 'zero-width', replaceWith: '' },
  { char: '\u2060', codepoint: 'U+2060', name: 'Word Joiner', category: 'zero-width', replaceWith: '' },
  { char: '\uFEFF', codepoint: 'U+FEFF', name: 'Zero-Width No-Break Space (BOM)', category: 'zero-width', replaceWith: '' },
  { char: '\u034F', codepoint: 'U+034F', name: 'Combining Grapheme Joiner', category: 'zero-width', replaceWith: '' },

  // Invisible formatting & bidi controls
  { char: '\u00AD', codepoint: 'U+00AD', name: 'Soft Hyphen', category: 'bidi-format', replaceWith: '' },
  { char: '\u200E', codepoint: 'U+200E', name: 'Left-to-Right Mark', category: 'bidi-format', replaceWith: '' },
  { char: '\u200F', codepoint: 'U+200F', name: 'Right-to-Left Mark', category: 'bidi-format', replaceWith: '' },
  { char: '\u2061', codepoint: 'U+2061', name: 'Function Application', category: 'bidi-format', replaceWith: '' },
  { char: '\u2062', codepoint: 'U+2062', name: 'Invisible Times', category: 'bidi-format', replaceWith: '' },
  { char: '\u2063', codepoint: 'U+2063', name: 'Invisible Separator', category: 'bidi-format', replaceWith: '' },
  { char: '\u2064', codepoint: 'U+2064', name: 'Invisible Plus', category: 'bidi-format', replaceWith: '' },

  // Abnormal spaces frequently injected by LLM outputs & rich-text editors
  { char: '\u202F', codepoint: 'U+202F', name: 'Narrow No-Break Space', category: 'space', replaceWith: ' ' },
  { char: '\u00A0', codepoint: 'U+00A0', name: 'Non-Breaking Space', category: 'space', replaceWith: ' ' },
  { char: '\u2007', codepoint: 'U+2007', name: 'Figure Space', category: 'space', replaceWith: ' ' },
  { char: '\u2008', codepoint: 'U+2008', name: 'Punctuation Space', category: 'space', replaceWith: ' ' },
  { char: '\u2009', codepoint: 'U+2009', name: 'Thin Space', category: 'space', replaceWith: ' ' },
  { char: '\u200A', codepoint: 'U+200A', name: 'Hair Space', category: 'space', replaceWith: '' },
  { char: '\u205F', codepoint: 'U+205F', name: 'Medium Mathematical Space', category: 'space', replaceWith: ' ' },
];

/**
 * Common Cyrillic & Greek homoglyphs visually identical to Latin ASCII letters.
 * Only flagged/normalized when mixed inside Latin-script words or predominantly Latin prose,
 * so genuine Russian, Ukrainian, or Greek documents are never altered.
 */
export const HOMOGLYPH_SPECS: readonly WatermarkSpec[] = [
  { char: '\u0430', codepoint: 'U+0430', name: 'Cyrillic Small Letter A (Homoglyph)', category: 'homoglyph', replaceWith: 'a' },
  { char: '\u0435', codepoint: 'U+0435', name: 'Cyrillic Small Letter Ie (Homoglyph)', category: 'homoglyph', replaceWith: 'e' },
  { char: '\u043E', codepoint: 'U+043E', name: 'Cyrillic Small Letter O (Homoglyph)', category: 'homoglyph', replaceWith: 'o' },
  { char: '\u0440', codepoint: 'U+0440', name: 'Cyrillic Small Letter Er (Homoglyph)', category: 'homoglyph', replaceWith: 'p' },
  { char: '\u0441', codepoint: 'U+0441', name: 'Cyrillic Small Letter Es (Homoglyph)', category: 'homoglyph', replaceWith: 'c' },
  { char: '\u0443', codepoint: 'U+0443', name: 'Cyrillic Small Letter U (Homoglyph)', category: 'homoglyph', replaceWith: 'y' },
  { char: '\u0445', codepoint: 'U+0445', name: 'Cyrillic Small Letter Ha (Homoglyph)', category: 'homoglyph', replaceWith: 'x' },
  { char: '\u0456', codepoint: 'U+0456', name: 'Cyrillic Small Letter I (Homoglyph)', category: 'homoglyph', replaceWith: 'i' },
  { char: '\u0455', codepoint: 'U+0455', name: 'Cyrillic Small Letter Dze (Homoglyph)', category: 'homoglyph', replaceWith: 's' },
  { char: '\u0410', codepoint: 'U+0410', name: 'Cyrillic Capital Letter A (Homoglyph)', category: 'homoglyph', replaceWith: 'A' },
  { char: '\u0412', codepoint: 'U+0412', name: 'Cyrillic Capital Letter Ve (Homoglyph)', category: 'homoglyph', replaceWith: 'B' },
  { char: '\u0415', codepoint: 'U+0415', name: 'Cyrillic Capital Letter Ie (Homoglyph)', category: 'homoglyph', replaceWith: 'E' },
  { char: '\u041A', codepoint: 'U+041A', name: 'Cyrillic Capital Letter Ka (Homoglyph)', category: 'homoglyph', replaceWith: 'K' },
  { char: '\u041C', codepoint: 'U+041C', name: 'Cyrillic Capital Letter Em (Homoglyph)', category: 'homoglyph', replaceWith: 'M' },
  { char: '\u041D', codepoint: 'U+041D', name: 'Cyrillic Capital Letter En (Homoglyph)', category: 'homoglyph', replaceWith: 'H' },
  { char: '\u041E', codepoint: 'U+041E', name: 'Cyrillic Capital Letter O (Homoglyph)', category: 'homoglyph', replaceWith: 'O' },
  { char: '\u0420', codepoint: 'U+0420', name: 'Cyrillic Capital Letter Er (Homoglyph)', category: 'homoglyph', replaceWith: 'P' },
  { char: '\u0421', codepoint: 'U+0421', name: 'Cyrillic Capital Letter Es (Homoglyph)', category: 'homoglyph', replaceWith: 'C' },
  { char: '\u0422', codepoint: 'U+0422', name: 'Cyrillic Capital Letter Te (Homoglyph)', category: 'homoglyph', replaceWith: 'T' },
  { char: '\u0425', codepoint: 'U+0425', name: 'Cyrillic Capital Letter Ha (Homoglyph)', category: 'homoglyph', replaceWith: 'X' },
  { char: '\u03BF', codepoint: 'U+03BF', name: 'Greek Small Letter Omicron (Homoglyph)', category: 'homoglyph', replaceWith: 'o' },
  { char: '\u03B1', codepoint: 'U+03B1', name: 'Greek Small Letter Alpha (Homoglyph)', category: 'homoglyph', replaceWith: 'a' },
];

export const ALL_SPECS: readonly WatermarkSpec[] = [...WATERMARK_SPECS, ...HOMOGLYPH_SPECS];
