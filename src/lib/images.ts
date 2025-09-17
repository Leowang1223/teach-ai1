/**
 * Image generation utility for vocabulary items
 */

// Cache for image URLs to avoid repeated API calls
const imageCache = new Map<string, string>();

export interface ImageGenerationOptions {
  quality?: 'standard' | 'high';
  useCache?: boolean;
}

export interface ImageResult {
  success: boolean;
  imageUrl?: string;
  source?: 'cached' | 'fallback' | 'dall-e-2' | 'dall-e-3' | 'placeholder';
  error?: string;
}

/**
 * Generate or retrieve an image for a Chinese vocabulary word
 */
export async function generateVocabularyImage(
  word: string, 
  translation?: string,
  options: ImageGenerationOptions = {}
): Promise<ImageResult> {
  const { quality = 'standard', useCache = true } = options;
  const cacheKey = `${word}-${quality}`;

  // Check cache first if enabled
  if (useCache && imageCache.has(cacheKey)) {
    return {
      success: true,
      imageUrl: imageCache.get(cacheKey),
      source: 'cached'
    };
  }

  try {
    const response = await fetch('/api/gen/image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        word: word.trim(),
        translation,
        quality
      })
    });

    if (!response.ok) {
      throw new Error(`Image generation failed: ${response.status}`);
    }

    const result = await response.json();

    if (result.success && result.imageUrl) {
      // Cache the result
      if (useCache) {
        imageCache.set(cacheKey, result.imageUrl);
      }

      return {
        success: true,
        imageUrl: result.imageUrl,
        source: result.source
      };
    } else {
      return {
        success: false,
        error: result.error || 'Unknown error'
      };
    }
  } catch (error) {
    console.error('Image generation error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Preload images for a list of vocabulary words
 */
export async function preloadVocabularyImages(
  words: string[],
  translations?: Record<string, string>,
  options: ImageGenerationOptions = {}
): Promise<Record<string, ImageResult>> {
  const results: Record<string, ImageResult> = {};

  // Process images in batches to avoid overwhelming the API
  const batchSize = 3;
  for (let i = 0; i < words.length; i += batchSize) {
    const batch = words.slice(i, i + batchSize);
    
    const batchPromises = batch.map(async (word) => {
      const translation = translations?.[word];
      const result = await generateVocabularyImage(word, translation, options);
      return { word, result };
    });

    const batchResults = await Promise.all(batchPromises);
    
    batchResults.forEach(({ word, result }) => {
      results[word] = result;
    });

    // Small delay between batches to be respectful to the API
    if (i + batchSize < words.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return results;
}

/**
 * Clear the image cache
 */
export function clearImageCache(): void {
  imageCache.clear();
}

/**
 * Get cached image URL if available
 */
export function getCachedImage(word: string, quality: 'standard' | 'high' = 'standard'): string | null {
  const cacheKey = `${word}-${quality}`;
  return imageCache.get(cacheKey) || null;
}
