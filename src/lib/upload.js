import imageCompression from 'browser-image-compression';
import { supabase } from './supabase';
import { getStoragePathFromUrl } from './utils';

export const PORTFOLIO_BUCKET = 'portfolio-assets';
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_PDF_TYPE = 'application/pdf';
export const MAX_PDF_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_RAW_BYTES = 15 * 1024 * 1024;

export async function compressImageFile(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are allowed.');
  }
  if (file.size > MAX_IMAGE_RAW_BYTES) {
    throw new Error('Image is too large (max 15MB before compression).');
  }

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.48,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    fileType: 'image/webp',
    initialQuality: 0.84,
  });

  if (compressed.size > 500 * 1024) {
    return imageCompression(compressed, {
      maxSizeMB: 0.4,
      maxWidthOrHeight: 1280,
      useWebWorker: true,
      fileType: 'image/webp',
      initialQuality: 0.72,
    });
  }

  return compressed;
}

export async function uploadImageAsset(file, folder) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!['avatars', 'certificates'].includes(folder)) {
    throw new Error('Invalid upload folder.');
  }

  const compressed = await compressImageFile(file);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;

  const { error } = await supabase.storage
    .from(PORTFOLIO_BUCKET)
    .upload(path, compressed, {
      contentType: compressed.type || 'image/webp',
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(PORTFOLIO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadPdfAsset(file) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (file.type !== ALLOWED_PDF_TYPE) {
    throw new Error('CV file must be a PDF (application/pdf).');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('CV PDF must be 5MB or smaller.');
  }

  const path = `cv/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;

  const { error } = await supabase.storage
    .from(PORTFOLIO_BUCKET)
    .upload(path, file, {
      contentType: ALLOWED_PDF_TYPE,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(PORTFOLIO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function removePortfolioFile(publicUrl) {
  if (!supabase || !publicUrl) return;
  const path = getStoragePathFromUrl(publicUrl, PORTFOLIO_BUCKET);
  if (!path) return;
  // Best-effort cleanup of orphaned files in Storage
  await supabase.storage.from(PORTFOLIO_BUCKET).remove([path]);
}
