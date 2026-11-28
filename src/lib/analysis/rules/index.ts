/**
 * Registre des règles par langue. Pour ajouter une langue :
 * 1. créer `text-<code>.ts` exportant un `TextRule[]` ;
 * 2. l'ajouter à RULES_BY_LOCALE ci-dessous.
 */
import { TEXT_RULES_FR, type TextRule } from "./text-fr";

export type { TextRule };

export const RULES_BY_LOCALE: Record<string, TextRule[]> = {
  fr: TEXT_RULES_FR,
};

export const TEXT_RULES: TextRule[] = RULES_BY_LOCALE.fr;

export function rulesFor(locale: string): TextRule[] {
  return RULES_BY_LOCALE[locale.split("-")[0]] ?? TEXT_RULES;
}
