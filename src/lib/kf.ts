// KeysFusion: visitor traits the storefront Worker stores as session data (kf_* keys).
// Labels, the shortcuts offered in the filter "Fields" tab, and the language-list filters.
import { DATA_TYPE, OPERATORS } from '@/lib/constants';
import type { PropertyFilter } from '@/lib/types';

export interface KfSessionField {
  /** Session data key, or a pseudo key for a derived filter (kf_lang_first). */
  key: string;
  dataType: number;
  zh: string;
  en: string;
  /** Offered in the filter "Fields" tab under "Visitor traits". */
  filter?: boolean;
}

/** kf_langs holds navigator.languages joined with commas, e.g. "zh-CN,en-US,en". */
export const KF_LANGS = 'kf_langs';
/** Pseudo key: filters on the first (preferred) language of kf_langs. */
export const KF_LANG_FIRST = 'kf_lang_first';

export const KF_SESSION_FIELDS: KfSessionField[] = [
  { key: 'kf_ip', dataType: DATA_TYPE.string, zh: 'IP', en: 'IP', filter: true },
  { key: 'kf_asn', dataType: DATA_TYPE.number, zh: 'ASN', en: 'ASN', filter: true },
  { key: KF_LANG_FIRST, dataType: DATA_TYPE.string, zh: '首选语言', en: 'Preferred language', filter: true },
  { key: KF_LANGS, dataType: DATA_TYPE.string, zh: '浏览器语言', en: 'Browser languages', filter: true },
  { key: 'kf_tz', dataType: DATA_TYPE.string, zh: '浏览器时区', en: 'Browser time zone', filter: true },
  { key: 'kf_as_org', dataType: DATA_TYPE.string, zh: '运营商', en: 'Network' },
  { key: 'kf_platform', dataType: DATA_TYPE.string, zh: '平台', en: 'Platform' },
  { key: 'kf_cores', dataType: DATA_TYPE.number, zh: 'CPU 核数', en: 'CPU cores' },
  { key: 'kf_ua', dataType: DATA_TYPE.string, zh: 'User-Agent', en: 'User-Agent' },
  { key: 'kf_accept_lang', dataType: DATA_TYPE.string, zh: 'Accept-Language', en: 'Accept-Language' },
];

const isZh = (locale?: string) => !!locale?.startsWith('zh');

export const kfGroupLabel = (locale?: string) => (isZh(locale) ? '访客特征' : 'Visitor traits');

export const isKfKey = (key?: string) => !!key && KF_SESSION_FIELDS.some(f => f.key === key);

/** Friendly label for a kf_* key, or the key itself for anything else. */
export function kfLabel(key: string, locale?: string): string {
  const field = KF_SESSION_FIELDS.find(f => f.key === key);
  return field ? (isZh(locale) ? field.zh : field.en) : key;
}

// ---- Language-list filters -------------------------------------------------
// Stored as an ordinary session property filter on kf_langs with the regex operator, so the
// existing session_data SQL does the work (Postgres `~*`). The pattern encodes the mode:
//   any:   (^|,)(zh-CN|ja)(,|$)   the list contains one of the languages as a whole tag
//   first: ^(zh-CN|ja)(,|$)       the first (preferred) language is one of them

export type KfLangMode = 'any' | 'first';
export type KfLangFilter = PropertyFilter & { kfMode?: KfLangMode };

const LANG_TAG = /^[A-Za-z0-9-]{1,35}$/;
const ANY_PATTERN = /^\(\^\|,\)\(([A-Za-z0-9|-]+)\)\(,\|\$\)$/;
const FIRST_PATTERN = /^\^\(([A-Za-z0-9|-]+)\)\(,\|\$\)$/;

export function buildKfLangPattern(mode: KfLangMode, langs: string[]): string {
  const valid = langs.filter(lang => LANG_TAG.test(lang));
  if (!valid.length) return '';
  const alternatives = valid.join('|');
  return mode === 'first' ? `^(${alternatives})(,|$)` : `(^|,)(${alternatives})(,|$)`;
}

/** Mode and languages of a language-list filter, or null if the filter is not one. */
export function parseKfLangFilter(
  filter: KfLangFilter,
): { mode: KfLangMode; langs: string[] } | null {
  if (filter?.propertyName !== KF_LANGS || filter.operator !== OPERATORS.regex) return null;
  const value = filter.value ?? '';
  const first = value.match(FIRST_PATTERN);
  if (first) return { mode: 'first', langs: first[1].split('|') };
  const any = value.match(ANY_PATTERN);
  if (any) return { mode: 'any', langs: any[1].split('|') };
  // A freshly added filter has no value yet; its mode is carried on the filter object.
  if (!value && filter.kfMode) return { mode: filter.kfMode, langs: [] };
  return null;
}

export function newKfLangFilter(mode: KfLangMode): KfLangFilter {
  return {
    propertyName: KF_LANGS,
    dataType: DATA_TYPE.string,
    operator: OPERATORS.regex,
    value: '',
    kfMode: mode,
  };
}

export const kfLangLabel = (mode: KfLangMode, locale?: string) =>
  kfLabel(mode === 'first' ? KF_LANG_FIRST : KF_LANGS, locale);

export const kfLangOperatorLabel = (mode: KfLangMode, locale?: string) =>
  mode === 'first' ? (isZh(locale) ? '是' : 'is') : isZh(locale) ? '包含' : 'includes';
