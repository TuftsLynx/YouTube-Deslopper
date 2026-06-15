/**
 * Bundled, versioned pattern data used by the inferential signals.
 *
 * These are intentionally generic and conservative. They are the most likely thing
 * to need ongoing maintenance/localization, so they live here as data — separate
 * from the signal logic that consumes them — and every signal that uses them is
 * weighted low and capped (see scoring) so a pattern false-positive can never alone
 * produce a prominent warning.
 */

export interface TitlePattern {
  id: string;
  /** Case-insensitive regex tested against the video title. */
  regex: RegExp;
  /** Short human-readable description for evidence strings. */
  label: string;
}

/** Clickbait / templated / machine-essay title scaffolds. */
export const TITLE_TEMPLATE_PATTERNS: TitlePattern[] = [
  { id: 'top-n-listicle', regex: /\btop\s+\d+\b/i, label: 'numbered "Top N" listicle' },
  {
    id: 'n-things',
    regex: /\b\d+\s+(things|facts|reasons|ways|times)\b/i,
    label: 'numbered listicle',
  },
  {
    id: 'you-wont-believe',
    regex: /\byou\s*(won'?t|will\s+not)\s+believe\b/i,
    label: '"you won\'t believe" clickbait',
  },
  {
    id: 'what-happens-next',
    regex: /\bwhat\s+happen(s|ed)\s+next\b/i,
    label: '"what happens next" clickbait',
  },
  { id: 'gone-wrong', regex: /\bgone\s+(wrong|sexual|viral)\b/i, label: '"gone wrong" clickbait' },
  {
    id: 'essay-opener',
    regex: /\bin\s+this\s+video,?\s+(we|i)\s+(will\s+)?(explore|discuss|cover|explain)\b/i,
    label: 'AI-essay style opener',
  },
  { id: 'facts-about', regex: /\bfacts\s+about\b/i, label: '"facts about" compilation' },
  { id: 'this-is-why', regex: /\bthis\s+is\s+why\b/i, label: '"this is why" hook' },
];

/** Substrings that, in a description, suggest AI-tooling self-disclosure. */
export const AI_TOOL_KEYWORDS: string[] = [
  'ai-generated',
  'ai generated',
  'generated with ai',
  'made with ai',
  'voiced by ai',
  'ai voice',
  'text-to-speech',
  'text to speech',
  'synthetic voice',
  'ai narration',
  'this video was created using ai',
];

/** Link shorteners / affiliate domains whose density hints at description spam. */
export const SPAM_LINK_DOMAINS: string[] = [
  'amzn.to',
  'bit.ly',
  'tinyurl.com',
  'linktr.ee',
  'shorturl.at',
  'cutt.ly',
  'rebrand.ly',
];

/** Boilerplate fragments commonly copy-pasted across content-mill uploads. */
export const DESCRIPTION_BOILERPLATE: RegExp[] = [
  /\bfair\s+use\b/i,
  /\bcopyright\s+disclaimer\b/i,
  /\ball\s+rights\s+reserved\b/i,
  /\bfor\s+(business|copyright)\s+(inquiries|matters)\b/i,
];

/** Acronyms that legitimately appear in ALL CAPS and shouldn't count as "shouting". */
export const CAPS_WHITELIST = new Set([
  'AI',
  'USA',
  'UK',
  'NASA',
  'FBI',
  'CIA',
  'DIY',
  'HD',
  '4K',
  'PS5',
  'GPU',
  'CPU',
  'NBA',
  'NFL',
  'TV',
  'PC',
]);
