const test = require('node:test');
const assert = require('node:assert/strict');

const { resolveNavigationInput } = require('../../dist/navigation/resolve-input.js');

const cases = [
  ['https://github.com', {
    kind: 'url',
    url: 'https://github.com/'
  }],

  ['http://example.com/path', {
    kind: 'url',
    url: 'http://example.com/path'
  }],

  ['github.com', {
    kind: 'url',
    url: 'https://github.com/'
  }],

  ['www.google.com', {
    kind: 'url',
    url: 'https://www.google.com/'
  }],

  ['example.com:443', {
    kind: 'url',
    url: 'https://example.com/'
  }],

  ['localhost:3000', {
    kind: 'url',
    url: 'https://localhost:3000/'
  }],

  ['127.0.0.1:8080', {
    kind: 'url',
    url: 'https://127.0.0.1:8080/'
  }],

  ['[::1]:3000', {
    kind: 'url',
    url: 'https://[::1]:3000/'
  }],

  ['youtube', {
    kind: 'search',
    query: 'youtube',
    url: 'https://www.google.com/search?q=youtube'
  }],

  ['rust ownership', {
    kind: 'search',
    query: 'rust ownership',
    url: 'https://www.google.com/search?q=rust+ownership'
  }],

  ['cats & dogs', {
    kind: 'search',
    query: 'cats & dogs',
    url: 'https://www.google.com/search?q=cats+%26+dogs'
  }],

  ['file:///etc/passwd', null],
  ['javascript:alert(1)', null],
  ['javascript:123', null],
  ['ftp://example.com', null],
  ['', null],
  ['   ', null],
  [null, null],
  [123, null]
];

for (const [input, expected] of cases) {
  test(`resolveNavigationInput(${JSON.stringify(input)})`, () => {
    const actual = resolveNavigationInput(input);
    assert.deepStrictEqual(actual, expected);
  });
}
