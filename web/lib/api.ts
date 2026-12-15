export const API =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export type UserRole = 'ADMIN' | 'EDITOR' | 'USER';

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type Entry = {
  id: string;
  type: string;
  title: string;
  org: string | null;
  description: string | null;
  url: string | null;
  imageUrl: string | null;
  tags: string;
  startDate: string | null;
  endDate: string | null;
  published: boolean;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  readingMinutes: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
  likeCount: number;
};

export type BlogComment = {
  id: string;
  content: string;
  createdAt: string;
  author: { name: string };
};

export type CloudinarySignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API}${path}`, {
    ...options,
    cache: 'no-store',
    headers,
  });

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data
        ? data.message
        : undefined;
    const text = Array.isArray(message)
      ? message.join(', ')
      : typeof message === 'string'
        ? message
        : 'Erro inesperado';
    throw new ApiError(text, res.status);
  }

  return data as T;
}
