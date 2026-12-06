# Backend crypto for push notifications

These two files are pasted into the Apps Script backend (they contain no
secrets — keys live only in the deployed script, never in this repo):

- `wplib.js` — `elliptic` + `bn.js` + `hash.js` bundled with esbuild
  (IIFE, global `WPLIB`, target es2017, no BigInt — Apps Script's V8
  has no BigInt support). MIT-licensed, see the npm packages.
- `webpush.js` — the web-push engine: RFC 8292 VAPID (ES256) +
  RFC 8291/8188 aes128gcm with a 32-bit-word GHASH. Tested in Node
  against the official RFC 8291 Appendix A vector (33 tests).

Rebuild: `npm i elliptic esbuild` then
`esbuild entry.js --bundle --format=iife --global-name=WPLIB --minify --platform=neutral --main-fields=main --target=es2017`
with `entry.js` exporting `{ ec: new (require('elliptic').ec)('p256'), BN: require('bn.js'), hash: require('hash.js') }`.
