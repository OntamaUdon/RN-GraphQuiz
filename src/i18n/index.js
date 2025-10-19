import React, { createContext, useContext, useMemo, useState } from 'react';
import ja from './ja.json';
import en from './en.json';
import zh from './zh.json';
import es from './es.json';
import fr from './fr.json';
import ko from './ko.json';
import de from './de.json';
import pt from './pt.json';
import hi from './hi.json';

const dictionaries = { ja, en, zh, es, fr, ko, de, pt, hi };

export const LANGUAGE_LABELS = {
  en: 'English',
  ja: '日本語',
  zh: '中文',
  es: 'Español',
  fr: 'Français',
  ko: '한국어',
  de: 'Deutsch',
  pt: 'Português',
  hi: 'हिन्दी',
};

function formatTemplate(template, vars) {
  if (typeof template !== 'string' || !vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      const value = vars[key];
      return value === undefined || value === null ? '' : String(value);
    }
    return match;
  });
}

const TranslationContext = createContext({
  language: 'ja',
  setLanguage: () => {},
  t: (key, vars) => (vars ? formatTemplate(key, vars) : key),
});

export function TranslationProvider({ children, initialLanguage = 'ja' }) {
  const [language, setLanguage] = useState(() => (dictionaries[initialLanguage] ? initialLanguage : 'ja'));

  const value = useMemo(() => {
    const activeDict = dictionaries[language] || dictionaries.ja || {};
    const fallbackDict = dictionaries.ja || {};
    const translate = (key, vars) => {
      const template = activeDict[key] ?? fallbackDict[key] ?? key;
      return formatTemplate(template, vars);
    };
    return { language, setLanguage, t: translate };
  }, [language]);

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  return useContext(TranslationContext);
}

export const SUPPORTED_LANGUAGES = Object.keys(dictionaries);

export function getDefaultLanguage() {
  if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return 'ja';
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale || 'ja';
    const lang = locale.split('-')[0];
    if (SUPPORTED_LANGUAGES.includes(lang)) return lang;
    return 'ja';
  } catch (err) {
    return 'ja';
  }
}
