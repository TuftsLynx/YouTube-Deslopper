import type { SignalModule } from '../types';
import { syntheticDisclosureSignal } from './synthetic-disclosure';
import { aiChannelBlocklistSignal, millChannelBlocklistSignal } from './channel-blocklist';
import { titleTemplateSignal, titleShoutinessSignal } from './title-patterns';
import { descriptionSpamSignal, aiToolMentionSignal } from './description-patterns';
import { uploadCadenceSignal } from './upload-cadence';
import { viewEngagementMismatchSignal } from './engagement';

/**
 * The signal registry. Adding a new heuristic is just authoring a SignalModule and
 * appending it here — the scoring engine, settings UI, and tests all read from this
 * single list. Order here is also the default display order before contribution sort.
 */
export const ALL_SIGNALS: SignalModule[] = [
  syntheticDisclosureSignal,
  aiChannelBlocklistSignal,
  millChannelBlocklistSignal,
  aiToolMentionSignal,
  uploadCadenceSignal,
  titleTemplateSignal,
  titleShoutinessSignal,
  descriptionSpamSignal,
  viewEngagementMismatchSignal,
];

export {
  syntheticDisclosureSignal,
  aiChannelBlocklistSignal,
  millChannelBlocklistSignal,
  titleTemplateSignal,
  titleShoutinessSignal,
  descriptionSpamSignal,
  aiToolMentionSignal,
  uploadCadenceSignal,
  viewEngagementMismatchSignal,
};
