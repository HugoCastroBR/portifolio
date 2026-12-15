import { estimateReadingMinutes, sanitizePostContent } from './blog.controller';

jest.mock('../auth/auth.guard', () => ({
  AuthGuard: class AuthGuard {},
}));

describe('blog content helpers', () => {
  it('removes unsafe markup while preserving rich text and secure images', () => {
    const clean = sanitizePostContent(
      '<p><strong>Olá</strong><script>alert(1)</script><img src="https://res.cloudinary.com/demo/a.webp" onerror="alert(1)"></p>',
    );

    expect(clean).toContain('<strong>Olá</strong>');
    expect(clean).toContain('https://res.cloudinary.com/demo/a.webp');
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onerror');
  });

  it('estimates reading time at 200 words per minute with a one-minute minimum', () => {
    expect(estimateReadingMinutes('<p>curto</p>')).toBe(1);
    expect(estimateReadingMinutes(`<p>${'palavra '.repeat(200)}</p>`)).toBe(1);
    expect(estimateReadingMinutes(`<p>${'palavra '.repeat(201)}</p>`)).toBe(2);
  });
});
