import { useLanguage } from "../contexts/LanguageContext";
import ru from "../locales/ru.json";
import ro from "../locales/ro.json";

const translations = { ru, ro };

type TranslationPaths<T, P extends string = ""> = T extends object
  ? {
      [K in keyof T]: K extends string
        ? T[K] extends string
          ? `${P}${K}`
          : TranslationPaths<T[K], `${P}${K}.`>
        : never;
    }[keyof T]
  : never;

type TranslationKey = TranslationPaths<typeof ru>;

export function useTranslation() {
  const { language } = useLanguage();
  const currentTranslations = translations[language];

  const t = (key: TranslationKey | string, variables?: Record<string, string>): string => {
    const keys = key.split(".");
    let value: any = currentTranslations;

    for (const k of keys) {
      if (value === undefined || value === null) break;
      value = value[k];
    }

    if (value === undefined || typeof value !== "string") {
      console.warn(`Translation key "${key}" not found for language "${language}"`);
      return key;
    }

    let translatedString = value;
    if (variables) {
      for (const [varName, varValue] of Object.entries(variables)) {
        translatedString = translatedString.replace(
          new RegExp(`{${varName}}`, "g"),
          varValue
        );
      }
    }

    return translatedString;
  };

  const getTranslations = () => currentTranslations;

  return { t, language, getTranslations };
}
