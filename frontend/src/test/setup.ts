/**
 * Vitest setup, run before every test file.
 * - Adds DOM matchers such as `toBeInTheDocument()`.
 * - Unmounts React trees after each test.
 * - Clears localStorage so tests cannot leak progress into each other.
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
});
