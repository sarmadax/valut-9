import ar from './ar.json';
import en from './en.json';
import type { LanguageCode } from '../save/schema';

export type I18nDict = typeof en;

const DICTS: Record<LanguageCode, I18nDict> = { ar, en };

export function getDictionary(lang: LanguageCode): I18nDict {
  return DICTS[lang] ?? en;
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{{${k}}}`, String(v));
  }
  return out;
}
