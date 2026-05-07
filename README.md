# expo-issue-search-params

Minimal reproduction: in Expo SDK 55, passing a `URLSearchParams` instance as `params` to `axios` silently drops the parameters. Passing the same data as a plain object works.

## Environment

- Expo SDK: `~55.0.23`
- React Native: `0.83.6`
- React: `19.2.0`
- axios: `1.16.0`
- Tested on: iOS / Android / Web (all reproduce)

## Reproduction

```sh
npx create-expo-app@latest repro --template blank@sdk-55
cd repro
npm install axios
# replace App.js with the one in this repo
npm start
```

The relevant code (see `App.js`):

```js
const params = new URLSearchParams();
params.append('foo', 'bar');
params.append('baz', 'qux');

const withURLSearchParams = axios.getUri({
  url: 'https://example.com/api',
  params,
});

const withPlainObject = axios.getUri({
  url: 'https://example.com/api',
  params: { foo: 'bar', baz: 'qux' },
});
```

## Observed output

```
Passing URLSearchParams:
  https://example.com/api                              ❌ params dropped

Passing plain object:
  https://example.com/api?foo=bar&baz=qux              ✅ works
```

## Expected output

Both calls should produce `https://example.com/api?foo=bar&baz=qux`. This worked in earlier Expo SDKs without changes to user code.

## Root cause

Expo PR [expo/expo#42706](https://github.com/expo/expo/pull/42706) (merged 2026-01-30) replaced the `URL` / `URLSearchParams` polyfill from `whatwg-url-without-unicode` to `whatwg-url-minimum`.

The new polyfill's `URLSearchParams` class **does not define `Symbol.toStringTag`**. See `node_modules/whatwg-url-minimum/dist/whatwg-url-minimum.js`, lines 1493–1638 — the class declaration omits any `[Symbol.toStringTag]` getter or prototype assignment.

This means:

```js
Object.prototype.toString.call(new URLSearchParams())
// Expo <55 (whatwg-url-without-unicode):  "[object URLSearchParams]"
// Expo  55 (whatwg-url-minimum):          "[object Object]"
```

The WHATWG URL spec ([§ URLSearchParams interface](https://url.spec.whatwg.org/#interface-urlsearchparams)) requires `URLSearchParams.prototype[Symbol.toStringTag]` to equal `"URLSearchParams"`. The new polyfill is non-conformant on this point.

## Why this breaks axios (and any spec-compliant consumer)

axios uses the standard, spec-driven detection pattern in `node_modules/axios/lib/utils.js:281`:

```js
const isURLSearchParams = kindOfTest('URLSearchParams');
// where kindOfTest relies on Object.prototype.toString.call(val)
```

When the tag returns `"[object Object]"` instead of `"[object URLSearchParams]"`, axios concludes the value is a plain object, falls back to `new AxiosURLSearchParams(params)`, iterates its enumerable own properties (a `URLSearchParams` has none — its data lives in an internal slot), and produces an empty query string.

axios is not the only library that uses this detection pattern; any code relying on `Object.prototype.toString.call` to identify `URLSearchParams` instances will silently misbehave on Expo 55.
