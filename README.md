# expo-issue-search-params

In Expo SDK 55, passing a `URLSearchParams` instance as `params` to `axios` silently drops the parameters. Passing the same data as a plain object works. This worked on earlier Expo SDKs.

## Environment

- Expo SDK: `~55.0.23`
- React Native: `0.83.6`
- axios: `1.16.0`
- Reproduces on iOS, Android, and Web

## Reproduction

```sh
npx create-expo-app@latest repro --template blank@sdk-55
cd repro
npm install axios
# replace App.js with the one in this repo
npm start
```

`App.js`:

```js
const params = new URLSearchParams();
params.append('foo', 'bar');
params.append('baz', 'qux');

axios.getUri({ url: 'https://example.com/api', params });
// got:      https://example.com/api
// expected: https://example.com/api?foo=bar&baz=qux

axios.getUri({ url: 'https://example.com/api', params: { foo: 'bar', baz: 'qux' } });
// got:      https://example.com/api?foo=bar&baz=qux
```

## Root cause

Expo PR [expo/expo#42706](https://github.com/expo/expo/pull/42706) (merged 2026-01-30) replaced the `URLSearchParams` polyfill from `whatwg-url-without-unicode` to `whatwg-url-minimum`.

The new polyfill's `URLSearchParams` class does not define `Symbol.toStringTag` (see `node_modules/whatwg-url-minimum/dist/whatwg-url-minimum.js` lines 1493–1638). As a result:

```js
Object.prototype.toString.call(new URLSearchParams())
// Expo <55:  "[object URLSearchParams]"
// Expo  55:  "[object Object]"
```

The WHATWG URL spec ([§ URLSearchParams interface](https://url.spec.whatwg.org/#interface-urlsearchparams)) requires `URLSearchParams.prototype[Symbol.toStringTag]` to equal `"URLSearchParams"`. Any consumer that relies on this standard tag — axios is one example — will fail to recognize the instance and silently mishandle it.
