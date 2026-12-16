import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./lib/wasm', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lib/wasm')>()),
  loadWasm: vi.fn(async () => {}),
  getInitWarnings: vi.fn(() => []),
}));

import { render } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { activeView } from './stores/selection';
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

describe('App persistence', () => {
  beforeEach(() => {
    activeView.set('waterfall');
  });

  afterEach(() => {
    localStorage.clear();
    activeView.set('waterfall');
  });

  it('restores the stored theme and view on mount', async () => {
    localStorage.setItem('widescope:theme', 'light');
    localStorage.setItem('widescope:view', 'flame');
    const { container } = render(App);
    await settle();
    expect(container.querySelector('.app')?.getAttribute('data-theme')).toBe('light');
    expect(get(activeView)).toBe('flame');
    expect(localStorage.getItem('widescope:view')).toBe('flame');
  });

  it('writes the theme under widescope:theme and the view under widescope:view', async () => {
    localStorage.setItem('widescope:theme', 'light');
    localStorage.setItem('widescope:view', 'flame');
    const { container } = render(App);
    await settle();
    expect(localStorage.getItem('widescope:theme')).toBe('light');
    expect(localStorage.getItem('widescope:view')).toBe('flame');
    (container.querySelector('.theme-btn') as HTMLButtonElement).click();
    await settle();
    expect(container.querySelector('.app')?.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('widescope:theme')).toBe('dark');
    expect(localStorage.getItem('widescope:view')).toBe('flame');
  });
});
