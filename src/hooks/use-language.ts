import { useTranslation } from 'react-i18next';

export const useLanguage = () => {
    const { i18n } = useTranslation();

    const changeLanguage = async (lng) => {
        try {
            await i18n.changeLanguage(lng);
        } catch (error) {
            console.error('Error changing language:', error);
        }
    };

    const currentLanguage = i18n.language;

    return {
        changeLanguage,
        currentLanguage,
        availableLanguages: ['en', 'ru']
    };
};