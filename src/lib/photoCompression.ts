// ============================================
// PHOTO COMPRESSION UTILITY
// Compresses photos to max 200KB for Supabase free tier
// ============================================

export interface CompressedPhoto {
  file: File;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
  quality: number;
}

/**
 * Compress an image file to target size (max 200KB)
 * Uses canvas to resize and compress with iterative quality adjustment
 */
export async function compressPhoto(
  file: File,
  maxSizeKB: number = 200,
  maxDimension: number = 1024
): Promise<CompressedPhoto> {
  const maxSizeBytes = maxSizeKB * 1024;

  // Return early if already small enough
  if (file.size <= maxSizeBytes) {
    const dimensions = await getImageDimensions(file);
    return {
      file,
      width: dimensions.width,
      height: dimensions.height,
      originalSize: file.size,
      compressedSize: file.size,
      quality: 1.0,
    };
  }

  // Load image
  const img = await loadImage(file);
  const originalWidth = img.naturalWidth;
  const originalHeight = img.naturalHeight;

  // Calculate new dimensions maintaining aspect ratio
  let { width, height } = calculateDimensions(originalWidth, originalHeight, maxDimension);

  // Iterative compression: try different quality levels
  let quality = 0.85;
  let compressedBlob: Blob | null = null;
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Draw with smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    // Convert to blob with current quality
    compressedBlob = await canvasToBlob(canvas, 'image/jpeg', quality);

    if (compressedBlob && compressedBlob.size <= maxSizeBytes) {
      break; // Good enough
    }

    // Reduce quality for next attempt
    quality -= 0.1;
    if (quality < 0.2) {
      // If still too large at low quality, reduce dimensions
      width = Math.floor(width * 0.9);
      height = Math.floor(height * 0.9);
      quality = 0.7; // Reset quality a bit
    }
    attempts++;
  }

  // If still too large after all attempts, force resize more aggressively
  if (compressedBlob && compressedBlob.size > maxSizeBytes) {
    const scale = Math.sqrt(maxSizeBytes / compressedBlob.size);
    width = Math.floor(width * scale * 0.95);
    height = Math.floor(height * scale * 0.95);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    compressedBlob = await canvasToBlob(canvas, 'image/jpeg', 0.6);
  }

  const finalBlob = compressedBlob!;
  const compressedFile = new File([finalBlob], file.name.replace(/\.[^.]+$/, '.jpg'), {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });

  return {
    file: compressedFile,
    width,
    height,
    originalSize: file.size,
    compressedSize: compressedFile.size,
    quality,
  };
}

/**
 * Load image from file
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Get image dimensions without loading full image
 */
function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Calculate new dimensions maintaining aspect ratio
 */
function calculateDimensions(
  originalWidth: number,
  originalHeight: number,
  maxDimension: number
): { width: number; height: number } {
  if (originalWidth <= maxDimension && originalHeight <= maxDimension) {
    return { width: originalWidth, height: originalHeight };
  }

  const ratio = Math.min(maxDimension / originalWidth, maxDimension / originalHeight);
  return {
    width: Math.floor(originalWidth * ratio),
    height: Math.floor(originalHeight * ratio),
  };
}

/**
 * Convert canvas to blob
 */
function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

/**
 * Create a thumbnail for quick preview
 */
export async function createThumbnail(file: File, size: number = 150): Promise<string> {
  const img = await loadImage(file);
  const ratio = Math.min(size / img.naturalWidth, size / img.naturalHeight);
  const width = Math.floor(img.naturalWidth * ratio);
  const height = Math.floor(img.naturalHeight * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', 0.6);
}

/**
 * Validate file is an image
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
  const maxSizeMB = 10; // 10MB max original

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Please use JPG, PNG, WebP, or HEIC.' };
  }

  if (file.size > maxSizeMB * 1024 * 1024) {
    return { valid: false, error: `File too large. Maximum size is ${maxSizeMB}MB.` };
  }

  return { valid: true };
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}