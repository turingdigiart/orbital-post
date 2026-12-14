'use strict'

// Run the actual voice graph at a controlled sample clock. The proxy forwards
// Web Audio construction and rendering to Chromium, including scheduled stops.
const assert = require('node:assert/strict')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright-core')
const {buildSync} = require('esbuild')
const {names} = require('../scripts/build.cjs')

async function renderChecks() {
  const audio = window.GameMix
  const insist = (ok, msg) => { if (!ok) throw Error(msg) }
  const rate = 44100
  async function render(edition, callback, length = 3, mono = false) {
    let clock = 0, opened = 0
    const offline = new OfflineAudioContext(2, rate * length, rate)
    const studio = audio.createStudio(edition, () => {
      opened++
      return new Proxy(offline, {get(o, key) {
        if (key === 'currentTime') return clock
        if (key === 'state') return 'running'
        if (mono && key === 'createStereoPanner') return undefined
        const val = o[key]
        return typeof val === 'function' ? val.bind(o) : val
      }})
    })
    studio.effect('on')
    studio.frame({})
    insist(opened === 0 && !studio.enabled, 'cold pages must be silent')
    insist(studio.toggle(true), 'manual activation')
    for (let i = 0; i < length * 60; i++) {
      clock = i / 60
      callback(studio, i)
    }
    const stats = studio.stats()
    insist(opened === 1 && stats.peak <= stats.cap && !stats.error, 'voice or context budget')
    const output = await offline.startRendering()
    const a = output.getChannelData(0), b = output.getChannelData(1)
    function scan(from = 0, to = length) {
      let sum = 0, side = 0, peak = 0
      for (let i = Math.round(from * rate); i < to * rate; i++) {
        peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
        sum += a[i] ** 2 + b[i] ** 2
        side += (a[i] - b[i]) ** 2
      }
      return {peak, rms: Math.sqrt(sum / (2 * rate * (to - from))), side}
    }
    const {peak} = scan()
    insist(Number.isFinite(peak) && peak < .96, 'peak and finite sample check')
    return {a, b, stats, scan}
  }
  const base = {zone: 2, bank: -.37, speed: 105, hot: .7, camera: 0, setup: {frame: 1, weapon: 1}}
  const engines = []
  for (let id = 0; id < 3; id++) {
    const result = await render('flight', (s, i) => {
      if (i === 0) {
        s.setLevel('music', 0)
        // A first tap in the hangar can precede the next requestAnimationFrame.
        s.effect('preview', {frame: id})
      }
      s.frame({mode: 'hangar', frame: id})
    }, 2)
    const check = result.scan(.19, .65)
    insist(check.rms > .016 && check.side > .01, 'first preview, stereo and audible engine')
    engines.push(check.rms)
  }
  insist(new Set(engines.map(v => v.toFixed(4))).size === 3, 'one engine per frame')
  const music = async noisy => render('flight', (s, i) => {
    if (!i) { s.setLevel('effects', 0); s.setLevel('engine', 0) }
    if (noisy) {
      s.effect('hit', {hull: true})
      s.effect('warn')
      s.effect('shot', {weapon: i % 3})
      s.effect('boost')
    }
    s.frame(base)
  })
  const alone = await music(false), under = await music(true)
  insist(alone.scan().rms > .01, 'music-only mix')
  const delta = alone.a.reduce((v, x, i) => Math.max(v, Math.abs(x - under.a[i])), 0)
  const noise = Math.sqrt(alone.a.reduce((v, x, i) => v + (x - under.a[i]) ** 2, 0) / alone.a.length)
  // Chromium may sum concurrent nodes in a slightly different float order.
  insist(delta < .0003 && noise < .00002, 'music isolation ' + JSON.stringify({delta, noise, a: alone.scan(), b: under.scan()}))
  insist(alone.stats.planned === under.stats.planned, 'muted groups must not steal voices')
  const modal = await render('flight', (s, i) => {
    if (!i) {
      s.setLevel('music', 0)
      s.setLevel('engine', 0)
      s.effect('warp')
    }
    if (i === 11) s.preview(true)
    if (i === 118) s.effect('preview', {gear: true, weapon: 2})
    if (i === 129) s.preview(false)
    s.frame(i >= 11 && i < 129 ? {mode: 'hangar'} : base)
  })
  insist(modal.scan(.4, 1.92).peak < .0001 && modal.scan(2.4).peak < .0001, 'no old warp or preview tails')
  insist(modal.scan(2, 2.14).rms > .015, 'gear still audible in mixer')
  const search = await render('classic', (s, i) => {
    if (i === 0) {
      s.setLevel('music', 0)
      s.setLevel('engine', 0)
      s.effect('scan')
    }
    if (i === 9) s.preview(true)
    if (i === 31) insist(!s.effect('found'), 'the asynchronous solver must not play inside the mixer')
    if (i === 51) s.effect('stamp', {preview: true})
    if (i === 60) s.effect('letter', {preview: true})
    if (i === 75) s.preview(false)
    s.frame({mode: 'aim', index: 2, speed: 180})
  }, 2)
  insist(search.scan(.42, .83).peak < .0001 && search.scan(1.56).peak < .0001, 'no search or preview bleed')
  insist(search.scan(.86, 1.2).rms > .01, 'Classic samples in the mixer')
  for (const edition of ['flight', 'classic']) {
    const test = await render(edition, (s, i) => {
      if (i === 30) s.freeze(true)
      if (i === 60) s.freeze(false)
      if (i === 90) s.sleep(true)
      if (i === 120) s.sleep(false)
      if (i === 150) s.toggle(false)
      if (i === 180) s.toggle(true)
      if (i === 207) {
        s.setLevel('master', 0)
        insist(!s.enabled, 'zero master')
        s.toggle(true)
        insist(s.stats().levels.master > 0, 'master recovery')
      }
      const data = edition === 'flight' ? base : {mode: 'fly', index: 4, speed: 220, near: .7, x: -.3}
      s.frame(data)
      if (i % 6 === 0) s.effect(edition === 'flight' ? 'destroy' : 'stamp', {pan: .64, chief: 'crown'})
    }, 4)
    for (const t of [.75, 1.75, 2.75]) insist(test.scan(t, t + .21).peak < .0001, 'silent pause / blur / mute')
    for (const t of [.2, 1.2, 2.2, 3.2]) insist(test.scan(t, t + .24).rms > .01, 'resume without reloading')
    insist(test.stats.loops === (edition === 'flight' ? 9 : 6), 'fixed loop count')
  }
  const stress = await render('flight', (s, i) => {
    s.frame({...base, combat: {enemies: [{chief: true, type: 'crown', guard: i % 2 === 0}], vent: i % 7}})
    if (i % 3 === 0) s.effect('destroy', {chief: 'halo', type: 'halo', pan: -.63})
    if (i % 4 === 0) s.effect('shot', {weapon: i % 3, id: i})
    if (i % 20 === 0) s.effect('hit')
  })
  insist(stress.stats.evicted > 0 && stress.stats.peak === stress.stats.cap, 'exercise bounded priority eviction')
  const fallback = await render('classic', (s, i) => {
    if (!i) s.effect('launch')
    s.frame({mode: 'fly', index: 5, speed: 140, x: .8, near: .32})
  }, 1, true)
  insist(fallback.scan().rms > .01 && fallback.scan().side < 1e-5, 'centre fallback')
  const failed = audio.createStudio('classic', () => { throw Error('audio unavailable') })
  insist(!failed.toggle(true) && !failed.enabled && failed.stats().error, 'unavailable context')
  return {engines, music: alone.scan(), delta, noise, stress: stress.stats, peak: stress.scan().peak}
}

async function controls(browser, edition) {
  const page = await browser.newPage({
    offline: true, viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce'
  })
  const issues = []
  page.on('pageerror', error => issues.push(error.message))
  page.on('request', request => { if (/^https?:/i.test(request.url())) issues.push('network') })
  const get = css => page.locator(css)
  const flight = edition === 'flight'
  const launch = flight ? '#portMix' : '#mixOpen'
  const quick = get(flight ? '#audio' : '#sound')
  const saved = () => page.evaluate(() => Object.keys(localStorage).filter(k => !k.startsWith('orbital-post.mix.')))
  try {
    await page.goto(pathToFileURL(path.join(__dirname, '../dist', names[edition])).href)
    await get('#mixOpen').waitFor()
    assert.equal(await quick.getAttribute('aria-pressed'), 'false')
    const before = await saved()
    if (flight) await page.keyboard.press('KeyG')
    await get(launch).tap()
    await get('[data-listen]').first().tap()
    assert.equal(await quick.getAttribute('aria-pressed'), 'true')
    const slider = get('#mixMusic')
    await slider.focus()
    const initial = +(await slider.inputValue())
    await page.keyboard.press('ArrowLeft')
    assert.equal(+(await slider.inputValue()), initial - 1)
    await page.keyboard.press('Escape')
    await get('#mixPanel').waitFor({state: 'hidden'})
    assert.ok(await get(launch).evaluate(el => document.activeElement === el))
    await page.keyboard.press('KeyM')
    assert.equal(await quick.getAttribute('aria-pressed'), 'false')
    assert.deepEqual(await saved(), before)
    await page.reload()
    await get('#mixOpen').tap()
    assert.equal(+(await slider.inputValue()), initial - 1)
    assert.equal(await quick.getAttribute('aria-pressed'), 'false')
    assert.deepEqual(issues, [])
  } finally { await page.close() }
}

async function main() {
  const executablePath = process.env.BROWSER_PATH
  const browser = await chromium.launch({
    ...(executablePath ? {executablePath} : {channel: process.env.BROWSER_CHANNEL || 'msedge'}),
    headless: true, args: ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions']
  })
  try {
    const page = await browser.newPage({offline: true})
    const script = buildSync({
      entryPoints: [path.resolve(__dirname, '../src/sound/studio.js')],
      bundle: true, write: false, format: 'iife', globalName: 'GameMix', platform: 'browser', target: 'es2020'
    }).outputFiles[0].text
    await page.addScriptTag({content: script})
    console.log('Offline render', await page.evaluate(renderChecks))
    await page.close()
    for (const edition of ['flight', 'classic']) await controls(browser, edition)
    console.log('Audio controls, keyboard focus, gesture, separate mix storage and reload passed.')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
