// KeysFusion: visitor traits the storefront Worker stores as session data (kf_* keys).
// Labels and the subset offered as shortcuts in the filter "Fields" tab.
import { DATA_TYPE } from '@/lib/constants';

export interface KfSessionField {
  key: string;
  dataType: number;
  zh: string;
  en: string;
  /** Offered in the filter "Fields" tab under "Visitor traits". */
  filter?: boolean;
}

export const KF_SESSION_FIELDS: KfSessionField[] = [
  { key: 'kf_ip', dataType: DATA_TYPE.string, zh: 'IP', en: 'IP', filter: true },
  { key: 'kf_asn', dataType: DATA_TYPE.number, zh: 'ASN', en: 'ASN', filter: true },
  { key: 'kf_langs', dataType: DATA_TYPE.string, zh: '浏览器语言', en: 'Browser languages', filter: true },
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
