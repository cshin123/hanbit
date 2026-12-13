/**
 * Smoke test for the whole app: boot with a faked server, then navigate between screens.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { api } from './api/client';
import { store } from './state/store';
import { content } from './test/fixtures';

beforeEach(() => {
  store.reset();
  vi.spyOn(api, 'content').mockResolvedValue(content);
  vi.spyOn(api, 'aiStatus').mockResolvedValue({ enabled: false, model: 'claude-sonnet-5-5' });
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

  it('shows a helpful error when the server is unreachable and nothing is cached', async () => {
    vi.spyOn(api, 'content').mockRejectedValue(new Error('Cannot reach the Hanbit server. Is it running?'));
    render(<App />);
    expect(await screen.findByText("Can't load the course")).toBeInTheDocument();
  });
});
