import type { ChannelRef, SyntheticDisclosure, VideoData } from '../core/types';
import { normalizeHandle } from '../core/channel-match';

/**
 * Resilient extraction of a {@link VideoData} from a YouTube watch page.
 *
 * Strategy (see resilienceStrategy in the research notes):
 *  - Prefer stable Polymer/Lit element TAGS and durable ids over generated classes.
 *  - Detect the synthetic-content disclosure by VISIBLE TEXT, not markup.
 *  - Use the page's embedded `ytInitialPlayerResponse` JSON as ground truth when its
 *    videoId matches the current URL (it is only fresh for the initial hard load).
 *  - Wrap every read in try/catch and return null on miss so one broken selector
 *    never blocks the others.
 */

/** Case-insensitive phrases that identify YouTube's altered/synthetic disclosure. */
const DISCLOSURE_PHRASES = [
  'altered or synthetic content',
  'how this content was made',
  'significantly edited or digitally generated',
  'sound or visuals were significantly edited',
];

export function getVideoId(): string | null {
  try {
    return new URLSearchParams(location.search).get('v');
  } catch {
    return null;
  }
}

function firstText(selectors: string[], root: ParentNode = document): string | null {
  for (const selector of selectors) {
    try {
      const el = root.querySelector(selector);
      const text = el?.textContent?.trim();
      if (text) return text;
    } catch {
      // Invalid/legacy selector — try the next fallback.
    }
  }
  return null;
}

function firstEl(selectors: string[], root: ParentNode = document): Element | null {
  for (const selector of selectors) {
    try {
      const el = root.querySelector(selector);
      if (el) return el;
    } catch {
      /* try next */
    }
  }
  return null;
}

/** Parse human-formatted counts: "1,234 views", "1.2M subscribers", "16K". */
export function parseHumanNumber(input: string | null | undefined): number | null {
  if (!input) return null;
  const match = /([\d.,]+)\s*([kKmMbB])?/.exec(input.replace(/\u00a0/g, ' '));
  if (!match) return null;
  const rawNum = match[1].replace(/,/g, '');
  const value = Number.parseFloat(rawNum);
  if (Number.isNaN(value)) return null;
  const suffix = match[2]?.toLowerCase();
  const multiplier = suffix === 'k' ? 1e3 : suffix === 'm' ? 1e6 : suffix === 'b' ? 1e9 : 1;
  return Math.round(value * multiplier);
}

function extractChannel(): ChannelRef {
  const anchor = firstEl([
    'ytd-watch-metadata #owner ytd-channel-name a',
    'ytd-video-owner-renderer ytd-channel-name a',
    '#owner a.yt-simple-endpoint[href]',
  ]) as HTMLAnchorElement | null;

  const name =
    firstText([
      'ytd-watch-metadata #owner ytd-channel-name #text a',
      'ytd-watch-metadata #owner ytd-channel-name a',
      'ytd-video-owner-renderer ytd-channel-name a',
    ]) ?? null;

  let handle: string | null = null;
  let channelId: string | null = null;
  const href = anchor?.getAttribute('href') ?? null;
  if (href) {
    if (href.startsWith('/@')) handle = normalizeHandle(href.slice(1));
    const channelMatch = /\/channel\/(UC[A-Za-z0-9_-]{22})/.exec(href);
    if (channelMatch) channelId = channelMatch[1];
  }

  return { channelId, handle, name };
}

function extractSubscriberCount(): number | null {
  return parseHumanNumber(firstText(['#owner #owner-sub-count', '#owner-sub-count']));
}

function extractViewCount(): number | null {
  // Modern layout merges views + date into ytd-watch-info-text; parse the leading number.
  const infoText = firstText([
    'ytd-watch-info-text #info',
    'ytd-watch-info-text',
    '#info-container',
  ]);
  if (!infoText) return null;
  const viewsMatch = /([\d.,]+\s*[kKmMbB]?)\s*views/i.exec(infoText);
  return parseHumanNumber(viewsMatch?.[1] ?? infoText);
}

function extractLikeCount(): number | null {
  const btn = firstEl([
    'like-button-view-model button[aria-label]',
    'segmented-like-dislike-button-view-model button[aria-label]',
    '#segmented-like-button button[aria-label]',
  ]);
  const label = btn?.getAttribute('aria-label');
  if (!label) return null;
  // e.g. "like this video along with 16,932,531 other people"
  const numMatch = /([\d.,]+)/.exec(label);
  return numMatch ? parseHumanNumber(numMatch[1]) : null;
}

function extractDescriptionFromDom(): string | null {
  return firstText([
    '#description-inline-expander',
    'ytd-watch-metadata #description #description-inline-expander',
    '#description ytd-text-inline-expander',
  ]);
}

/** Click "Show more" so the description (and any disclosure within it) is fully rendered. */
export function expandDescription(): void {
  try {
    const expand = document.querySelector<HTMLElement>(
      '#description-inline-expander #expand, tp-yt-paper-button#expand',
    );
    expand?.click();
  } catch {
    /* non-fatal */
  }
}

function detectSyntheticDisclosure(): SyntheticDisclosure {
  const scope = firstEl(['ytd-watch-metadata', '#below', 'ytd-watch-flexy']) ?? document.body;
  const haystack = (scope.textContent ?? '').toLowerCase();
  for (const phrase of DISCLOSURE_PHRASES) {
    if (haystack.includes(phrase)) {
      return { disclosed: true, matchedSignal: phrase, source: 'unknown' };
    }
  }
  return { disclosed: false };
}

interface EmbeddedData {
  videoId?: string;
  title?: string;
  author?: string;
  channelId?: string;
  viewCount?: number;
  description?: string;
  publishDate?: string;
}

/** Walk a string for `name = {…}` and return the balanced JSON object text. */
function extractJsonAssignment(source: string, name: string): string | null {
  const marker = `${name} = `;
  const start = source.indexOf(marker);
  if (start === -1) return null;
  let i = source.indexOf('{', start);
  if (i === -1) return null;
  const objStart = i;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(objStart, i + 1);
    }
  }
  return null;
}

/**
 * Read `ytInitialPlayerResponse` from an inline <script>. Content scripts run in an
 * isolated world and cannot touch page globals, but the embedded JSON is in the DOM.
 * Only trusted when its videoId matches the current URL (stale after SPA nav).
 */
export function readEmbeddedData(currentVideoId: string | null): EmbeddedData | null {
  try {
    for (const script of Array.from(document.scripts)) {
      const text = script.textContent;
      if (!text || !text.includes('ytInitialPlayerResponse')) continue;
      const json = extractJsonAssignment(text, 'ytInitialPlayerResponse');
      if (!json) continue;
      const parsed = JSON.parse(json) as {
        videoDetails?: {
          videoId?: string;
          title?: string;
          author?: string;
          channelId?: string;
          viewCount?: string;
          shortDescription?: string;
        };
        microformat?: { playerMicroformatRenderer?: { publishDate?: string } };
      };
      const details = parsed.videoDetails;
      if (!details) continue;
      if (currentVideoId && details.videoId && details.videoId !== currentVideoId) {
        return null; // stale embedded data from a previous navigation
      }
      return {
        videoId: details.videoId,
        title: details.title,
        author: details.author,
        channelId: details.channelId,
        viewCount: details.viewCount ? Number.parseInt(details.viewCount, 10) : undefined,
        description: details.shortDescription,
        publishDate: parsed.microformat?.playerMicroformatRenderer?.publishDate,
      };
    }
  } catch {
    /* embedded read is best-effort */
  }
  return null;
}

/** True when we're on a watch page that has enough DOM to extract. */
export function isWatchPage(): boolean {
  return location.pathname === '/watch' && getVideoId() !== null;
}

/** Build the best VideoData we can from the current page. */
export function extractVideoData(): VideoData | null {
  const videoId = getVideoId();
  if (!videoId) return null;

  expandDescription();

  const domChannel = extractChannel();
  const embedded = readEmbeddedData(videoId);

  const channel: ChannelRef = {
    channelId: domChannel.channelId ?? embedded?.channelId ?? null,
    handle: domChannel.handle ?? null,
    name: domChannel.name ?? embedded?.author ?? null,
  };

  const title =
    firstText(['ytd-watch-metadata #title h1', 'ytd-watch-metadata h1', 'h1.ytd-watch-metadata']) ??
    embedded?.title ??
    null;

  return {
    videoId,
    title,
    channel,
    subscriberCount: extractSubscriberCount(),
    viewCount: extractViewCount() ?? embedded?.viewCount ?? null,
    likeCount: extractLikeCount(),
    uploadDate: embedded?.publishDate ?? null,
    description: extractDescriptionFromDom() ?? embedded?.description ?? null,
    syntheticDisclosure: detectSyntheticDisclosure(),
    uploadsPerDay: null,
  };
}
