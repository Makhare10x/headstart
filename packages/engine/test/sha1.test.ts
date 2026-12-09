import { describe, expect, it } from 'vitest';
import { sha1 } from '../src/sha1';
import { hashBlob } from '../src/index';

describe('sha1', () => {
  it('matches the standard test vectors', () => {
    expect(sha1('')).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
    expect(sha1('abc')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(sha1('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '84983e441c3bd26ebaae4aa1f95129e5e54670f1',
    );
    expect(sha1('a'.repeat(1000))).toBe('291e9a6c66994949b57ba5e650361e98fc36b1ba');
  });
});

describe('hashBlob', () => {
  it('gives the same ids as `git hash-object`', () => {
    expect(hashBlob('hello\n')).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
    expect(hashBlob('')).toBe('e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
  });

  it('counts UTF-8 bytes, so Georgian text hashes like real Git', () => {
    expect(hashBlob('გამარჯობა\n')).toBe('c2c289ebfbc49b3d0abac40fc50c15cde00f542c');
  });
});
