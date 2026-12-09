const normalizeText = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[\s.!?…]+$/, '')
    .trim();

export const isSameText = (a: string, b: string): boolean => normalizeText(a) === normalizeText(b);
