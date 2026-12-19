/**
 * Smoke test for the whole app: boot with a faked server, then navigate between screens.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { ApiError, api } from './api/client';
import { OWNER_KEY } from './state/account';
import { store } from './state/store';
import { content } from './test/fixtures';

beforeEach(() => {
  store.reset();
  vi.spyOn(api, 'content').mockResolvedValue(content);
  vi.spyOn(api, 'aiStatus').mockResolvedValue({ enabled: false, model: 'claude-sonnet-5-5' });
  vi.spyOn(api, 'me').mockResolvedValue({ id: 'u1', email: 'me@example.com' });
  vi.spyOn(api, 'getProgress').mockResolvedValue({ data: null, revision: 0, updatedAt: null });
  vi.spyOn(api, 'putProgress').mockImplementation(async (data) => ({ data, revision: 1, updatedAt: new Date().toISOString() }));
  window.location.hash = '#/home';
});
afterEach(() => vi.restoreAllMocks());

describe('App', () => {
  it('boots, shows the welcome dialog, and navigates between screens', async () => {
    render(<App />);
    expect(await screen.findByText('환영합니다! Welcome to Hanbit')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'I can already read Hangul' }));
    expect(store.progress.welcomed).toBe(true);
    expect(await screen.findByText('NEW WORD')).toBeInTheDocument();

    for (const [label, heading] of [['Hangul', 'Hangul'], ['Stories', 'Stories'], ['Talk', 'Conversations'], ['Grammar', 'Grammar'], ['Words', 'Words'], ['Settings', 'Settings'], ['Home', 'Learning path']]) {
      await userEvent.click(screen.getByRole('link', { name: new RegExp(label) }));
      expect(await screen.findByRole('heading', { name: new RegExp(heading) })).toBeInTheDocument();
    }
  });

  it('asks a signed-out visitor to sign in, then opens the app', async () => {
    vi.spyOn(api, 'me').mockRejectedValue(new ApiError(401, 'Request failed (401)'));
    const login = vi.spyOn(api, 'login').mockResolvedValue({ id: 'u1', email: 'me@example.com' });
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Sign in to Hanbit' })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(login).toHaveBeenCalledWith('me@example.com', 'correct horse');
    expect(await screen.findByText('환영합니다! Welcome to Hanbit')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(OWNER_KEY)!).id).toBe('u1');
  });

  it('shows the server\'s message when sign-up fails', async () => {
    vi.spyOn(api, 'me').mockRejectedValue(new ApiError(401, 'Request failed (401)'));
    vi.spyOn(api, 'register').mockRejectedValue(new ApiError(409, 'An account with that email already exists. Sign in instead.'));
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
    await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
  });

  it('works offline on this browser\'s copy when the server is down', async () => {
    localStorage.setItem(OWNER_KEY, JSON.stringify({ id: 'u1', email: 'me@example.com' }));
    vi.spyOn(api, 'me').mockRejectedValue(new ApiError(0, 'Cannot reach the Hanbit server. Is it running?'));
    store.update((p) => (p.welcomed = true));
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Learning path/ })).toBeInTheDocument();
  });

  it('shows a helpful error when the server is unreachable and nothing is cached', async () => {
    vi.spyOn(api, 'content').mockRejectedValue(new Error('Cannot reach the Hanbit server. Is it running?'));
    render(<App />);
    expect(await screen.findByText("Can't load the course")).toBeInTheDocument();
  });
});
