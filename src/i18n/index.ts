import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as ru from './ru'
import * as en from './en'

type TLang = 'ru' | 'en';

const resources = {
  ru: {
    translation: ru.translation
  },
  en: {
    translation: en.translation
  },
};

// initialize i18next
i18next.use(initReactI18next).init({
  resources,
  lng: 'ru',
  fallbackLng: 'ru',
  interpolation: { escapeValue: false }
});

// restore persisted language (if any)
// (async () => {
//   try {
//     const v = await storage.load('iat:lang');
//     if (v && typeof v === 'string') {
//       await i18next.changeLanguage(v);
//     }
//   } catch (e) {
//     // ignore
//   }
// })();

export function t(key: string) {
  return i18next.t(key);
}

// export async function setLanguage(lang: Lang) {
//   await i18next.changeLanguage(lang);
//   try {
//     await storage.save('iat:lang', lang);
//   } catch (e) {
//     // ignore
//   }
// }

export function getLanguage(): string {
  return i18next.language || 'ru';
}

export function availableLanguages(): TLang[] {
  return  Object.keys(resources) as TLang[];
}

export default i18next;
