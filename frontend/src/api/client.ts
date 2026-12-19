/**
 * Typed wrappers around the Spring API. Every call goes to a relative `/api/...` URL: in development Vite
 * proxies it to the backend on port 8080, and in a production build both are served from the same origin.
 */
import type { AiStatus, ChatReply, ChatTurn, Content, Story } from '../types';

/** A failed API call. `status` is 0 for network failures (server down, offline). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The server's copy of the progress document. `data` is null until the first save; `revision` is then 0. */
export interface ProgressDocument {
  data: unknown | null;
  revision: number;
  updatedAt: string | null;
}

/**
 * Sends a JSON request and parses the JSON reply. Errors come back from Spring as problem details
 * (`{status, title, detail}`); `detail` is written for people, so it becomes the error message.
 */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the Hanbit server. Is it running?');
  }
  const data: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    const detail = (data as { detail?: string } | undefined)?.detail;
    throw new ApiError(res.status, detail || `Request failed (${res.status})`, data);
  }
  return data as T;
}

export const api = {
  /** All course content in one request (about 200 KB, cached by the browser for 10 minutes). */
  content: () => request<Content>('GET', '/api/content'),

  getProgress: () => request<ProgressDocument>('GET', '/api/progress'),
  /** Saves the whole document. Throws `ApiError` 409 with `body.current` if `baseRevision` is stale. */
  putProgress: (data: unknown, baseRevision: number) => request<ProgressDocument>('PUT', '/api/progress', { data, baseRevision }),

  aiStatus: () => request<AiStatus>('GET', '/api/ai/status'),
  aiChat: (body: { scenario: string; level: string; history: ChatTurn[]; knownWords: string[]; weakWords: string[]; grammar: string[] }) => request<ChatReply>('POST', '/api/ai/chat', body),
  aiStory: (body: { level: string; topic: string; knownWords: string[] }) => request<Story>('POST', '/api/ai/story', body),
  aiExplain: (sentence: string, focus?: string) => request<{ text: string }>('POST', '/api/ai/explain', { sentence, focus }),
  aiExamples: (title: string, pattern: string) => request<{ examples: [string, string][] }>('POST', '/api/ai/examples', { title, pattern })
};

export type Api = typeof api;
