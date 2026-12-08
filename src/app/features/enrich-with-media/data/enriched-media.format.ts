import { EnrichedMediaLicense } from './enriched-media.models';

const LICENSE_LABELS: Record<string, string> = {
  'publicdomain/zero/1.0': 'CC0 1.0',
  'publicdomain/mark/1.0': 'PDM 1.0',
  'licenses/by/4.0': 'CC BY 4.0',
  'licenses/by-sa/4.0': 'CC BY-SA 4.0',
  'licenses/by-nd/4.0': 'CC BY-ND 4.0',
  'licenses/by-nc/4.0': 'CC BY-NC 4.0',
  'licenses/by-nc-sa/4.0': 'CC BY-NC-SA 4.0',
  'licenses/by-nc-nd/4.0': 'CC BY-NC-ND 4.0',
};

export const toLicense = (label = '', url = ''): EnrichedMediaLicense | undefined => {
  const knownLabel =
    LICENSE_LABELS[url.replace(/^https?:\/\/creativecommons\.org\//, '').replace(/\/$/, '')];
  const text = label || knownLabel || url;
  return text ? { label: text, url } : undefined;
};
