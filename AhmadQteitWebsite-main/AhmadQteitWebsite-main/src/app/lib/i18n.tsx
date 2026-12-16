import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadContent, useContent } from './content';

export type Lang = 'en' | 'ar';

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** t('English text', 'النص العربي'): returns the string for the active language. */
  t: (en: string, ar: string) => string;
}

const LangCtx = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (en) => en });
export const useLang = () => useContext(LangCtx);

const KEY = 'aq-lang';

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    /* storage blocked */
  }
  return 'en';
}

/** Holds the language, flips <html lang/dir>, and remembers the choice. */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  const content = useContent();
  useEffect(() => { loadContent(); }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* storage blocked */
    }
  }, []);
  useEffect(() => {
    const h = document.documentElement;
    h.lang = lang;
    h.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      // An edit made in the admin panel (keyed by the English source text) wins over the built-in text.
      t: (en, ar) => {
        const o = content.text[en];
        return lang === 'ar' ? (o?.ar || ar) : (o?.en || en);
      },
    }),
    [lang, setLang, content],
  );
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}
