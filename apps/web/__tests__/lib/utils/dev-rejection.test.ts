import { describe, expect, it } from '@jest/globals';
import { isBenignLocalDevRejection } from '../../../lib/utils/dev-rejection';

describe('isBenignLocalDevRejection', () => {
  it('treats string timeout rejections as benign', () => {
    expect(isBenignLocalDevRejection('timeout')).toBe(true);
  });

  it('treats AbortError as benign', () => {
    const error = new Error('The user aborted a request.');
    error.name = 'AbortError';
    expect(isBenignLocalDevRejection(error)).toBe(true);
  });

  it('ignores unrelated errors', () => {
    expect(isBenignLocalDevRejection(new Error('Validation failed'))).toBe(false);
  });
});
