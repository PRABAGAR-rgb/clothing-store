import { adminService } from '@/services/adminService';

export const MAX_SECTION_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ACCEPTED_SECTION_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

export const ACCEPTED_SECTION_IMAGE_ACCEPT =
  '.jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif';

export interface SectionImageUploadResult {
  previewUrl: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  storageMode: 'saved' | 'remote';
  notice: string;
}

const ALLOWED_EXTENSION_PATTERN = /\.(jpe?g|png|webp|avif)$/i;

export function formatFileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates that a chosen file is a supported raster image (JPG, PNG, WebP, AVIF)
 * and within the size limit. Returns an error message or null when valid.
 */
export function validateSectionImageFile(file: File | null | undefined): string | null {
  if (!file) {
    return 'No image file was selected.';
  }

  const normalizedType = file.type.toLowerCase();
  const hasAllowedMime = (ACCEPTED_SECTION_IMAGE_TYPES as readonly string[]).includes(
    normalizedType,
  );
  const hasAllowedExtension = ALLOWED_EXTENSION_PATTERN.test(file.name);

  if (!hasAllowedMime && !(normalizedType === '' && hasAllowedExtension)) {
    return `Unsupported file type (${file.type || file.name}). Please choose a JPG, PNG, WebP, or AVIF image.`;
  }

  if (file.size <= 0) {
    return `"${file.name}" appears to be empty. Please choose a valid image file.`;
  }

  if (file.size > MAX_SECTION_IMAGE_BYTES) {
    return `"${file.name}" is ${formatFileSizeLabel(file.size)}, which exceeds the 2 MB limit. Choose a smaller or compressed image.`;
  }

  return null;
}

export const sectionMediaService = {
  async prepareSectionImage(file: File): Promise<SectionImageUploadResult> {
    const validationError = validateSectionImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    const uploaded = await adminService.uploadImage(file);
    return {
      previewUrl: uploaded.url,
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: uploaded.mimeType,
      storageMode: 'saved',
      notice: 'Uploaded to local development image storage.',
    };
  },

  async prepareProductImage(
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<SectionImageUploadResult> {
    const validationError = validateSectionImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    onProgress?.(15);
    const uploaded = await adminService.uploadImage(file);
    onProgress?.(100);
    return {
      previewUrl: uploaded.url,
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: uploaded.mimeType,
      storageMode: 'saved',
      notice: 'Uploaded to local development image storage.',
    };
  },
};

