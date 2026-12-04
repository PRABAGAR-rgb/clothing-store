import { localImageStorage } from './local.js';

const providers = {
  local: localImageStorage,
};

const name = process.env.IMAGE_STORAGE_PROVIDER || 'local';
export const imageStorage = providers[name];
if (!imageStorage) {
  throw new Error(`Unsupported IMAGE_STORAGE_PROVIDER "${name}". Add a provider adapter in server/storage.`);
}
