import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
export const uploadDirectory = path.resolve(serverDirectory, '..', '..', process.env.UPLOAD_DIR || 'uploads');

const extensionForMime = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

export const localImageStorage = {
  async save(file) {
    const extension = extensionForMime[file.mimetype];
    if (!extension) throw Object.assign(new Error('Unsupported image format.'), { status: 400 });
    await mkdir(uploadDirectory, { recursive: true });
    const fileName = `${randomUUID()}${extension}`;
    await writeFile(path.join(uploadDirectory, fileName), file.buffer, { flag: 'wx' });
    return {
      url: `/uploads/${fileName}`,
      fileName: file.originalname.slice(0, 255),
      mimeType: file.mimetype,
      fileSize: file.size,
    };
  },
  async remove(url) {
    if (!url?.startsWith('/uploads/')) return;
    const fileName = path.basename(decodeURIComponent(url.slice('/uploads/'.length)));
    if (!fileName || fileName !== url.slice('/uploads/'.length)) return;
    try {
      await unlink(path.join(uploadDirectory, fileName));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  },
};
