import { createHash } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';

@Injectable()
export class UploadsService {
  createSignature() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Upload de imagens não configurado. Configure o Cloudinary no serviço da API.',
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'portfolio';
    const signedParams = `folder=${folder}&timestamp=${timestamp}`;
    const signature = createHash('sha1')
      .update(`${signedParams}${apiSecret}`)
      .digest('hex');

    return { cloudName, apiKey, timestamp, signature, folder };
  }
}
