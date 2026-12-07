import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enSidebar from './locales/en/sidebar.json';
import hiSidebar from './locales/hi/sidebar.json';
import bnSidebar from './locales/bn/sidebar.json';
import teSidebar from './locales/te/sidebar.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: enSidebar
      },
      hi: {
        translation: hiSidebar
      },
      bn: {
        translation: bnSidebar
      },
      te: {
        translation: teSidebar
      }
    },
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false // React already protects against XSS
    }
  });

export default i18n;
