import { api, type CloudinarySignature } from './api';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export async function uploadImage(file: File, token: string | null) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem.');
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('A imagem deve ter no máximo 5 MB.');
  }

  const signed = await api<CloudinarySignature>(
    '/uploads/signature',
    { method: 'POST' },
    token,
  );
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signed.apiKey);
  formData.append('timestamp', String(signed.timestamp));
  formData.append('signature', signed.signature);
  formData.append('folder', signed.folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`,
    { method: 'POST', body: formData },
  );
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'object' &&
      result.error !== null &&
      'message' in result.error &&
      typeof result.error.message === 'string'
        ? result.error.message
        : `Falha no upload da imagem (${response.status}).`;
    throw new Error(message);
  }
  if (
    typeof result !== 'object' ||
    result === null ||
    !('secure_url' in result) ||
    typeof result.secure_url !== 'string'
  ) {
    throw new Error('O serviço de imagens não retornou o endereço do arquivo.');
  }

  return result.secure_url;
}
