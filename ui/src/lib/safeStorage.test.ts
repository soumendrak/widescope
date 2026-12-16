import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStored, writeStored } from './safeStorage';

const blocked = () => new DOMException('blocked', 'SecurityError');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('safeStorage', () => {
  it('reads and writes through localStorage', () => {
    writeStored('widescope:probe', 'dark');
    expect(localStorage.getItem('widescope:probe')).toBe('dark');
    expect(readStored('widescope:probe')).toBe('dark');
    expect(readStored('widescope:missing')).toBeNull();
  });

  it('returns null when reading throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw blocked();
    });
    expect(readStored('widescope:theme')).toBeNull();
  });

  it('returns null when localStorage itself is blocked', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', { configurable: true, get: blocked });
    try {
      expect(readStored('widescope:theme')).toBeNull();
      expect(() => writeStored('widescope:theme', 'dark')).not.toThrow();
    } finally {
      if (descriptor) Object.defineProperty(window, 'localStorage', descriptor);
    }
  });

  it('ignores a write that throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    expect(() => writeStored('widescope:theme', 'dark')).not.toThrow();
  });
});
