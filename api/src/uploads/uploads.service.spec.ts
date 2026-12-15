import { createHash } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import { UploadsService } from './uploads.service';

describe('UploadsService', () => {
  const service = new UploadsService();
  const savedEnv = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };

  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = 'demo-key';
    process.env.CLOUDINARY_API_SECRET = 'demo-secret';
  });

  afterAll(() => {
    if (savedEnv.cloudName === undefined) {
      delete process.env.CLOUDINARY_CLOUD_NAME;
    } else {
      process.env.CLOUDINARY_CLOUD_NAME = savedEnv.cloudName;
    }
    if (savedEnv.apiKey === undefined) {
      delete process.env.CLOUDINARY_API_KEY;
    } else {
      process.env.CLOUDINARY_API_KEY = savedEnv.apiKey;
    }
    if (savedEnv.apiSecret === undefined) {
      delete process.env.CLOUDINARY_API_SECRET;
    } else {
      process.env.CLOUDINARY_API_SECRET = savedEnv.apiSecret;
    }
  });

  it('creates a short-lived signed upload without returning the secret', () => {
    const signed = service.createSignature();
    const expected = createHash('sha1')
      .update(`folder=portfolio&timestamp=${signed.timestamp}demo-secret`)
      .digest('hex');

    expect(signed.timestamp).toEqual(expect.any(Number));
    expect(signed).toEqual({
      cloudName: 'demo-cloud',
      apiKey: 'demo-key',
      timestamp: signed.timestamp,
      signature: expected,
      folder: 'portfolio',
    });
    expect(signed).not.toHaveProperty('apiSecret');
  });

  it('reports a clear error if Cloudinary is not configured', () => {
    delete process.env.CLOUDINARY_API_SECRET;

    expect(() => service.createSignature()).toThrow(
      ServiceUnavailableException,
    );
  });
});
