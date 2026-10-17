import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
];
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const ALLOWED_MIME_TYPES = [...ALLOWED_IMAGE_MIME_TYPES, ...ALLOWED_VIDEO_MIME_TYPES];

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

export type MediaFolder = 'recipes' | 'steps' | 'avatars' | 'general';

export interface UploadMediaResponse {
  url: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  folder: MediaFolder;
  isPublic: boolean;
  uploadedAt: string;
}

export const uploadMediaFolderSchema = z.enum(['recipes', 'steps', 'avatars', 'general']).default('recipes');
