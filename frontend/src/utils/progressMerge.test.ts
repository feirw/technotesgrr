import { describe, expect, test } from 'bun:test';
import { resolveRemoteProgress } from './progressMerge';

describe('resolveRemoteProgress', () => {
  test('keeps a local edit that happened while the account was loading', () => {
    expect(resolveRemoteProgress({ remote: { n: 1 }, local: { n: 2 }, dirty: true })).toEqual({
      value: { n: 2 },
      uploadLocal: false,
    });
  });

  test('uses the account copy when the device has not changed it', () => {
    expect(resolveRemoteProgress({ remote: { n: 1 }, local: { n: 0 }, dirty: false })).toEqual({
      value: { n: 1 },
      uploadLocal: false,
    });
  });

  test('uploads the device copy when the account has nothing stored', () => {
    expect(resolveRemoteProgress({ remote: null, local: { n: 3 }, dirty: false })).toEqual({
      value: { n: 3 },
      uploadLocal: true,
    });
  });
});
