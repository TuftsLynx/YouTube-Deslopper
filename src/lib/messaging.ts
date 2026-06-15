import browser from './browser';
import type { ChannelRef, DetectionResult } from '../core/types';

/**
 * Typed message protocol between the extension's contexts.
 *
 * - Content script -> background: reports the latest detection for its tab so the
 *   background can drive the toolbar badge and cache it for the popup.
 * - Popup -> background: asks for the cached detection of the active tab.
 */

/** Cached, popup-ready snapshot of a tab's current video. */
export interface TabDetection {
  result: DetectionResult;
  channel: ChannelRef;
  title: string | null;
  videoId: string;
}

export interface DetectionResultMessage {
  type: 'detection-result';
  payload: TabDetection | null;
}

export interface GetResultMessage {
  type: 'get-result';
  tabId: number;
}

export type RuntimeMessage = DetectionResultMessage | GetResultMessage;

/** Response to {@link GetResultMessage}. */
export type GetResultResponse = TabDetection | null;

/** Send a typed message to the background worker. */
export async function sendToBackground<T = unknown>(message: RuntimeMessage): Promise<T> {
  const response: unknown = await browser.runtime.sendMessage(message);
  return response as T;
}

/** Report this tab's detection (content script -> background). */
export async function reportDetection(payload: TabDetection | null): Promise<void> {
  try {
    await sendToBackground({ type: 'detection-result', payload });
  } catch {
    // Background may be asleep/unavailable; badge update is best-effort.
  }
}

/** Fetch the cached detection for a given tab (popup -> background). */
export async function fetchDetectionForTab(tabId: number): Promise<GetResultResponse> {
  try {
    return await sendToBackground<GetResultResponse>({ type: 'get-result', tabId });
  } catch {
    return null;
  }
}
