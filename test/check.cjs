'use strict'

const assert = require('node:assert/strict')
const vm = require('node:vm')
const build = require('../scripts/build.cjs')
// Reject accidentally serving either earlier edition of the standalone flight game.
const flightV001 = 'bf4f93b2699176a903ef369da18b5be3ca486a8545da81b2475e615cbf3fa6d9'
const flightV002 = 'be9a4272f4170a6294cec353f1213825d3d59777f8ac0e173e4595820f55c0b1'
const baseline = {
  flight: 'deb91e59a66816b943d91c6f17f1dbf9f3d54d8cf6dcfe85a565b1d3328db632',
  classic: '25150a73db3c81dfa17f760fc9b38c4a4c4b816d43c994a34e6ed1937515c1bb'
}
for (const name of Object.keys(baseline)) {
  const html = build[name]()
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
  assert.equal(script.length, 1)
  new vm.Script(script[0][1], {filename: name})
  assert.doesNotMatch(html, /<(?:script|link|img|audio|video)\b[^>]*\b(?:src|href)=["'](?!data:|#)/i)
  assert.doesNotMatch(html, /\/\*(?:--pictures--|--js--|--css--|JS|CSS)\*\/|window\.diag=|window\.test=/)
  if (name === 'classic') assert.equal((html.match(/data:image\/webp;base64,/g) || []).length, 8)
  else assert.match(html, /three\.js authors/i)
  const hash = build.digest(html)
  console.log('Checked', name, hash)
  if (process.argv.includes('--baseline')) {
    if (name === 'flight') assert.ok(![flightV001, flightV002].includes(hash), 'Expected the v003 campaign')
    assert.equal(hash, baseline[name], 'Current offline build differs: ' + name)
  }
}
