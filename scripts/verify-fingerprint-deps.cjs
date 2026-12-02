// Check installed Expo fingerprint consumers after scoped security overrides.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const entry = path.resolve(__dirname, '../node_modules/@expo/fingerprint/build/utils/Path.js');
const scoped = createRequire(entry);
assert.equal(scoped('glob/package.json').version, '14.0.6');
assert.equal(scoped('minimatch/package.json').version, '11.0.10');
const matcher = require(entry);
assert(matcher.isIgnoredPath('src/generated/test.ts',['src/generated/**']));
assert(!matcher.isIgnoredPath('src/kept.ts',['src/generated/**']));
assert(!matcher.isIgnoredPath('src/generated/keep.ts',['src/generated/**','!src/generated/keep.ts']));
assert(matcher.isIgnoredPath('../node_modules/example/index.js',['**/node_modules/**']));
const files = scoped('glob').globSync('*.cjs',{cwd:__dirname,nodir:true,ignore:['not-a-fixture/**']});
assert(files.includes('verify-fingerprint-deps.cjs'));
console.log('Expo fingerprint patched dependencies: glob traversal and path ignore/negation passed.');
