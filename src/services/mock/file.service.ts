import type { FileService } from '../contracts';
import { readAsDataUrl, uid } from '@/lib/utils';

export const fileService: FileService = {
  maxBytes: 1024 * 1024, // localStorage is small
  async upload(file) {
    return {
      id: uid('file'),
      name: file.name,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      url: await readAsDataUrl(file),
    };
  },
};