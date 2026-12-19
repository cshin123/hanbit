import { api, csrfToken } from './client';

describe('API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('reads the CSRF cookie', () => {
    document.cookie = 'XSRF-TOKEN=abc%2D123; path=/';
    expect(csrfToken()).toBe('abc-123');
  });

  it('sends the CSRF token on writes but not on reads', async () => {
    document.cookie = 'XSRF-TOKEN=tok; path=/';
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ id: 'u1', email: 'a@b.c' }), { status: 200 }));
    await api.login('a@b.c', 'pw');
    await api.me();
    const [, write] = fetchMock.mock.calls[0];
    const [, read] = fetchMock.mock.calls[1];
    expect((write!.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok');
    expect((read!.headers as Record<string, string>)['X-XSRF-TOKEN']).toBeUndefined();
  });
});
