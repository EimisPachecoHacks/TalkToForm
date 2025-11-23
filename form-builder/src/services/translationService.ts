// Translation Service using IBM watsonx.ai
import { API_BASE_URL } from '../config/api';

export interface TranslationResult {
  success: boolean;
  originalText: string;
  translatedText?: string;
  sourceLanguage: string;
  targetLanguage: string;
  context: string;
  error?: string;
}

export interface BatchTranslationResult {
  success: boolean;
  originalTexts: string[];
  translatedTexts?: string[];
  sourceLanguage: string;
  targetLanguage: string;
  context: string;
  error?: string;
}

export type TranslationContext = 'ui' | 'form' | 'error' | 'general';

class TranslationService {
  private cache = new Map<string, string>();
  private pendingTranslations = new Map<string, Promise<string>>();

  // Generate cache key
  private getCacheKey(text: string, targetLang: string, context: TranslationContext): string {
    return `${text}|${targetLang}|${context}`;
  }

  // Check if translation is cached
  getCachedTranslation(text: string, targetLang: string, context: TranslationContext = 'general'): string | null {
    const key = this.getCacheKey(text, targetLang, context);
    return this.cache.get(key) || null;
  }

  // Cache a translation
  private cacheTranslation(text: string, targetLang: string, context: TranslationContext, translation: string): void {
    const key = this.getCacheKey(text, targetLang, context);
    this.cache.set(key, translation);
  }

  // Translate single text
  async translateText(
    text: string, 
    targetLang: string, 
    context: TranslationContext = 'general',
    sourceLanguage: string = 'English'
  ): Promise<string> {
    // Check cache first
    const cached = this.getCachedTranslation(text, targetLang, context);
    if (cached) {
      console.log(`🚀 Using cached translation for: "${text.substring(0, 30)}..."`);
      return cached;
    }

    // Check if translation is already pending to avoid duplicate requests
    const pendingKey = this.getCacheKey(text, targetLang, context);
    if (this.pendingTranslations.has(pendingKey)) {
      console.log(`⏳ Waiting for pending translation: "${text.substring(0, 30)}..."`);
      return this.pendingTranslations.get(pendingKey)!;
    }

    // Create translation promise
    const translationPromise = this.performTranslation(text, targetLang, context, sourceLanguage);
    this.pendingTranslations.set(pendingKey, translationPromise);

    try {
      const result = await translationPromise;
      this.cacheTranslation(text, targetLang, context, result);
      return result;
    } finally {
      this.pendingTranslations.delete(pendingKey);
    }
  }

  // Perform actual translation API call
  private async performTranslation(
    text: string, 
    targetLang: string, 
    context: TranslationContext,
    sourceLanguage: string
  ): Promise<string> {
    try {
      console.log(`🌍 Translating: "${text.substring(0, 50)}..." to ${targetLang}`);

      const response = await fetch(`${API_BASE_URL}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          targetLanguage: targetLang,
          sourceLanguage,
          context
        }),
      });

      const data: TranslationResult = await response.json();

      if (data.success && data.translatedText) {
        console.log(`✅ Translation successful: "${data.translatedText}"`);
        return data.translatedText;
      } else {
        console.error('❌ Translation failed:', data.error);
        return text; // Return original text as fallback
      }

    } catch (error) {
      console.error('❌ Translation error:', error);
      return text; // Return original text as fallback
    }
  }

  // Batch translate multiple texts efficiently
  async translateBatch(
    texts: string[], 
    targetLang: string, 
    context: TranslationContext = 'general',
    sourceLanguage: string = 'English'
  ): Promise<string[]> {
    console.log(`🌍 Batch translating ${texts.length} texts to ${targetLang}`);

    try {
      const response = await fetch(`${API_BASE_URL}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          texts,
          targetLanguage: targetLang,
          sourceLanguage,
          context
        }),
      });

      const data: BatchTranslationResult = await response.json();

      if (data.success && data.translatedTexts) {
        console.log(`✅ Batch translation successful: ${data.translatedTexts.length} translations`);
        
        // Cache all translations
        texts.forEach((text, index) => {
          if (data.translatedTexts && data.translatedTexts[index]) {
            this.cacheTranslation(text, targetLang, context, data.translatedTexts[index]);
          }
        });

        return data.translatedTexts;
      } else {
        console.error('❌ Batch translation failed:', data.error);
        return texts; // Return original texts as fallback
      }

    } catch (error) {
      console.error('❌ Batch translation error:', error);
      return texts; // Return original texts as fallback
    }
  }

  // Clear translation cache
  clearCache(): void {
    this.cache.clear();
    console.log('🗑️ Translation cache cleared');
  }

  // Get cache statistics
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }

  // Preload common UI translations
  async preloadUITranslations(targetLang: string): Promise<void> {
    const commonUITexts = [
      'Generate Form',
      'Next',
      'Previous', 
      'Submit',
      'Cancel',
      'Save',
      'Edit',
      'Delete',
      'Loading...',
      'Content',
      'Design',
      'Share',
      'Results',
      'Quick Start Templates',
      'Create Your Form',
      'Describe what you need and let AI do the rest'
    ];

    console.log(`🚀 Preloading ${commonUITexts.length} UI translations for ${targetLang}`);
    await this.translateBatch(commonUITexts, targetLang, 'ui');
  }
}

// Create singleton instance
export const translationService = new TranslationService();

// Helper function for quick translation
export const t = async (text: string, targetLang: string, context: TranslationContext = 'general'): Promise<string> => {
  return translationService.translateText(text, targetLang, context);
};

// Languages supported
export const SUPPORTED_LANGUAGES = {
  'en': { name: 'English', flag: '🇺🇸' },
  'es': { name: 'Español', flag: '🇪🇸' },
  'fr': { name: 'Français', flag: '🇫🇷' },
  'de': { name: 'Deutsch', flag: '🇩🇪' },
  'it': { name: 'Italiano', flag: '🇮🇹' },
  'pt': { name: 'Português', flag: '🇵🇹' },
  'ja': { name: '日本語', flag: '🇯🇵' },
  'zh': { name: '中文', flag: '🇨🇳' },
  'ar': { name: 'العربية', flag: '🇸🇦' }
};

export type SupportedLanguage = keyof typeof SUPPORTED_LANGUAGES;
