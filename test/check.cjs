'use strict'

const assert = require('node:assert/strict')
const vm = require('node:vm')
const build = require('../scripts/build.cjs')
// Preserve the earlier release fingerprints and verify both standalone editions.
const flightV001 = 'bf4f93b2699176a903ef369da18b5be3ca486a8545da81b2475e615cbf3fa6d9'
const flightV002 = 'be9a4272f4170a6294cec353f1213825d3d59777f8ac0e173e4595820f55c0b1'
const v003 = {
  flight: 'deb91e59a66816b943d91c6f17f1dbf9f3d54d8cf6dcfe85a565b1d3328db632',
  classic: '25150a73db3c81dfa17f760fc9b38c4a4c4b816d43c994a34e6ed1937515c1bb'
}
const v004 = {
  flight: '2f1cee701f40ba630b18432aab2ab22f984622b0aed035f429b73d96f3a2291a',
  classic: 'f764d745b98713cea465f29ed66e49c050912b214ac28393468c0efdda60359d'
}
const baseline = {
  flight: '6d8d297a0d16eb6f14d0dcfb55ca582747fab43ea4f7cc658b7a88d0cf37e1b0',
  classic: v004.classic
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
    if (name === 'flight') assert.ok(![flightV001, flightV002, v004.flight].includes(hash), 'Expected the v005 fleet and defense systems')
    assert.notEqual(hash, v003[name], 'Expected the v004 sound redesign')
    assert.equal(hash, baseline[name], 'Current offline build differs: ' + name)
  }
}
