import { api } from './http';
import type { FileService } from '../contracts';
import type { ApplicationFile } from '@/types';

// The backend checks type, content and size again. This limit only saves a pointless upload,
// so keep it equal to app.files.max-size on the server.
const MAX_BYTES = 5 * 1024 * 1024;

export const fileService: FileService = {
  maxBytes: MAX_BYTES,
  upload(file) {
    const form = new FormData();
    form.append('file', file);
    // The backend returns { id, name, size, mimeType, url }, the shape ApplicationFile already has.
    // The url is a signed link that stops working after about 30 minutes.
    return api<ApplicationFile>('/api/v1/files', { method: 'POST', body: form });
  },
};