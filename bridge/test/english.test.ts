import { describe, expect, it } from 'vitest';
import { speech } from '../src/apple/parse';
import { inEnglish } from '../src/spotify/answers';

describe('asking in English', () => {
  it('uses the English that a country of Apple Music has', () => {
    expect(speech({ defaultLanguageTag: 'es-MX', supportedLanguageTags: ['es-MX', 'en-GB'] })).toBe('en-GB');
    expect(speech({ defaultLanguageTag: 'en-US', supportedLanguageTags: ['en-US', 'es-MX'] })).toBe('');
    expect(speech({ defaultLanguageTag: 'xx', supportedLanguageTags: ['xx'] })).toBe('');
    expect(speech(undefined)).toBe('');
  });
  it('changes one header of Spotify\'s own questions and nothing else', () => {
    const how = { method: 'POST', body: '{"a":1}', headers: { 'accept-language': 'es', 'app-platform': 'WebPlayer' } };
    const got = inEnglish('https://api-partner.spotify.com/pathfinder/v2/query', how)!;
    expect(Object.fromEntries(new Headers(got.headers))).toEqual({ 'accept-language': 'en', 'app-platform': 'WebPlayer' });
    expect([got.method, got.body, how.headers['accept-language']]).toEqual(['POST', '{"a":1}', 'es']);
    for (const other of ['https://spclient.wg.spotify.com/x', 'https://example.org/pathfinder/v2', 'not an address:']) expect(inEnglish(other, how)).toBe(how);
    expect(inEnglish('https://api-partner.spotify.com/pathfinder/v2/query', undefined)).toBeUndefined();
  });
});
