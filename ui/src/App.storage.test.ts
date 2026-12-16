import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./lib/wasm', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lib/wasm')>()),
  loadWasm: vi.fn(async () => {}),
  getInitWarnings: vi.fn(() => []),
}));

import { render } from '@testing-library/svelte';
import App from './App.svelte';

const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('App with blocked localStorage', () => {
  it('still shows the workspace when storage reads throw', async () => {
    const rejections: unknown[] = [];
    const onRejection = (reason: unknown) => rejections.push(reason);
    process.on('unhandledRejection', onRejection);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    try {
      const { container } = render(App);
      await settle();
      expect(container.querySelector('.layout')).not.toBeNull();
      expect(rejections).toEqual([]);
    } finally {
      process.off('unhandledRejection', onRejection);
    }
  });

  it('still shows the workspace when storage writes throw', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    const { container } = render(App);
    await settle();
    expect(container.querySelector('.layout')).not.toBeNull();
  });
});
