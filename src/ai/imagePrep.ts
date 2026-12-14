import { Platform } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';

export interface PreparedMealImage {
  /** Persistent local thumbnail URI (or data URI on web) */
  thumbnailUri: string;
  /** data:image/jpeg;base64,... ready for OpenAI-compatible Vision API */
  dataUri: string;
}

/**
 * Compresses a captured/picked meal photo to max width 1024px (JPEG 0.72),
 * produces a base64 data URI for Vision AI, and saves a lightweight thumbnail
 * in app storage so the user can view meal photos later.
 */
export async function prepareMealImage(
  sourceUri: string,
  fallbackBase64?: string | null
): Promise<PreparedMealImage> {
  if (Platform.OS === 'web') {
    if (fallbackBase64) {
      const dataUri = fallbackBase64.startsWith('data:')
        ? fallbackBase64
        : `data:image/jpeg;base64,${fallbackBase64}`;
      return { thumbnailUri: dataUri, dataUri };
    }
    return { thumbnailUri: sourceUri, dataUri: sourceUri };
  }

  // Resize and compress with SDK 58 ImageManipulator API
  const context = ImageManipulator.manipulate(sourceUri);
  context.resize({ width: 1024 });
  const rendered = await context.renderAsync();
  const compressed = await rendered.saveAsync({
    compress: 0.72,
    format: SaveFormat.JPEG,
    base64: true,
  });

  const base64 = compressed.base64 ?? fallbackBase64 ?? '';
  if (!base64) {
    throw new Error('无法读取压缩后的图片数据');
  }
  const dataUri = `data:image/jpeg;base64,${base64}`;

  // Save a compact thumbnail copy into persistent document storage
  let thumbnailUri = compressed.uri;
  try {
    const thumbCtx = ImageManipulator.manipulate(compressed.uri);
    thumbCtx.resize({ width: 420 });
    const thumbRendered = await thumbCtx.renderAsync();
    const thumbSaved = await thumbRendered.saveAsync({
      compress: 0.65,
      format: SaveFormat.JPEG,
    });

    const photoDir = new Directory(Paths.document, 'meal_photos');
    if (!photoDir.exists) {
      photoDir.create({ intermediates: true, idempotent: true });
    }
    const destFile = new File(photoDir, `meal_${Date.now()}.jpg`);
    const srcFile = new File(thumbSaved.uri);
    srcFile.copy(destFile);
    thumbnailUri = destFile.uri;
  } catch {
    // Fallback to compressed cache URI if copying fails
  }

  return { thumbnailUri, dataUri };
}
