export const formatYearRange = (earliest = '', latest = ''): string =>
  earliest && latest && earliest !== latest ? `${earliest}–${latest}` : earliest;

const EDTF_DATE = /^(\d{4})(?:-(\d{2})-(\d{2}))?(~)?$/;

const formatEdtfPart = (part: string, locale: string, approximatePrefix: string): string => {
  const [, year, month, day, approximate] = EDTF_DATE.exec(part) ?? [];
  if (!year) {
    return part;
  }
  const text = day
    ? new Date(Date.UTC(+year, +month - 1, +day)).toLocaleDateString(locale, {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : year;
  return approximate ? `${approximatePrefix} ${text}` : text;
};

export const formatEdtf = (value: string, locale: string, approximatePrefix: string): string => {
  const [start, end] = value.split('/');
  if (end && start.endsWith('-01-01') && end.endsWith('-12-31')) {
    const [startYear, endYear] = [start.slice(0, -6), end.slice(0, -6)];
    return startYear === endYear ? startYear : `${startYear} – ${endYear}`;
  }
  const first = formatEdtfPart(start, locale, approximatePrefix);
  return end ? `${first} – ${formatEdtfPart(end, locale, approximatePrefix)}` : first;
};

export const localeForLanguage = (language: string): string =>
  language === 'en' ? 'en-GB' : 'nl-NL';
