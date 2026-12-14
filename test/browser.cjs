'use strict'

// Exercise only locally built pages. The browser and the test never request network access.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {campaign} = require('./career.cjs')
const {game} = require('./simulation.cjs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {names, digest} = require('../scripts/build.cjs')
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../dist')

async function check(browser, edition) {
  const page = await browser.newPage({
    viewport: {width: 1280, height: 800}, offline: true, locale: 'zh-CN',
    reducedMotion: 'reduce', serviceWorkers: 'block'
  })
  const problems = []
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text().slice(0, 240)) })
  page.on('request', r => { if (/^https?:/i.test(r.url())) problems.push('Network access: ' + r.url()) })
  page.setDefaultTimeout(20000)
  try {
    const html = fs.readFileSync(path.join(root, names[edition]), 'utf8')
    await page.goto(pathToFileURL(path.join(root, names[edition])).href)
    if (edition === 'classic') {
      await page.waitForFunction(() => window.document.querySelector('#auto') && typeof ready !== 'undefined' && ready)
      await page.locator('#auto').click()
      await page.waitForFunction(() => mode === 'aim' && flight.kind === 'arrive')
      await page.locator('#launch').click()
      await page.locator('#receipt').waitFor({state: 'visible'})
      assert.equal(await page.locator('#postcard').evaluate(c => c.width), 1600)
      console.log('Classic: route found, launched, postcard shown')
    } else {
      await page.waitForSelector('#startScreen.done', {state: 'attached'})
      assert.equal(await page.locator('#space').evaluate(c => !!c.getContext('webgl2')), true)
      // Exercise the offline release via public controls, using a legitimate,
      // reproducible first clear for the backup and purchase checks.
      const find = selector => page.locator(selector)
      const key = code => page.keyboard.press(code)
      const click = selector => find(selector).click()
      const content = selector => find(selector).textContent()
      const notCovered = async selector => assert.ok(await find(selector).evaluate(el => {
        const r = el.getBoundingClientRect()
        return r.top >= 0 && r.bottom <= innerHeight && r.height >= 30 &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }), selector + ' must be on-screen and operable')
      const mission = async level => {
        const expected = game.numbers(level + 1) + ' · ' + game.missions[level].name
        await page.waitForFunction(name => document.querySelector('#missionName').textContent === name, expected)
        await find('#shell.escorting #escortTask').waitFor({state: 'visible'})
      }
      const ready = () => find('#startScreen.done').waitFor({state: 'attached'})
      const profile = campaign({until: 1})
      assert.equal(await content('#escortStage'), '01 ' + game.missions[0].name)
      await key('KeyG')
      await find('#port').waitFor({state: 'visible'})
      assert.equal(await find('[data-item]').count(), 3)
      assert.ok(await find('#buy').isDisabled())
      assert.match(await content('#loadout'), /信燕/)
      await click('[data-item="2"]')
      assert.equal(await content('#frameName'), '鲸舟')
      assert.match(await content('#loadout'), /信燕/)
      assert.ok(await find('#equip').isDisabled())
      await click('#turnR')
      await click('#resetView')
      await click('button[data-tab="gear"]')
      await click('[data-item="1"]')
      assert.ok(await find('#buy').isDisabled())
      assert.match(await content('.missing'), /星币 340/)
      await key('Escape')
      await key('KeyL')
      assert.equal(await find('[data-level]').count(), 15)
      assert.equal(await find('.routeRow .chief').count(), 3)
      await click('[data-level="14"]')
      assert.ok(await find('#launch').isDisabled())
      await key('KeyB')
      assert.ok(await find('#port').isVisible())
      await click('button[data-tab="save"]')
      const load = raw => find('#importPilot').setInputFiles({
        name:'flight.json', mimeType:'application/json', buffer:Buffer.from(raw)
      })
      await load('{}')
      await page.waitForFunction(() => document.querySelector('#portNote').textContent.includes('JSON'))
      await load(profile.raw)
      await find('#confirmImport').waitFor({state: 'visible'})
      await click('#decline')
      assert.match(await content('.pilotInfo'), /已送达 0 关/)
      await load(profile.raw)
      await click('#confirmImport')
      assert.match(await content('.pilotInfo'), /已送达 1 关/)
      await click('button[data-tab="gear"]')
      await click('[data-item="1"]')
      assert.ok(await find('#buy').isEnabled())
      await click('#buy')
      await key('Escape')
      assert.match(await content('#loadout'), /星脉/)
      await click('#buy')
      await click('#confirmBuy')
      assert.match(await content('#loadout'), /棱光 1 级/)
      assert.equal(Number(await content('#funds .walletToken:first-child b')), profile.pilot.credits - 340)
      await click('[data-item="0"]')
      await click('#equip')
      assert.match(await content('#loadout'), /星脉/)
      await click('[data-item="1"]')
      await click('#equip')
      await click('button[data-tab="save"]')
      const promise = page.waitForEvent('download')
      await click('#exportPilot')
      const file = await promise
      const restored = game.unpack(fs.readFileSync(await file.path(), 'utf8'))
      assert.equal(restored.weapon, 1)
      assert.equal(restored.cleared, 1)
      await page.reload()
      await ready()
      assert.equal(await content('#escortStage'), '02 ' + game.missions[1].name)
      await key('KeyG')
      assert.match(await content('#loadout'), /棱光 1 级/)
      for (const [width,height] of [[844,390],[390,844],[320,553],[568,320]]) {
        await page.setViewportSize({width,height})
        await click('button[data-tab="gear"]')
        await notCovered('#buy')
        await notCovered('#launch')
      }
      await key('Escape')
      await page.setViewportSize({width:1280,height:800})
      await key('Digit3')
      await page.waitForFunction(() => document.querySelector('[data-zone="2"]').getAttribute('aria-pressed')==='true')
      assert.equal(await content('#escortStage'), '02 ' + game.missions[1].name)
      console.log('Flight: selection, all three hangar previews, progression, backup, restore and tour isolation')
      await key('KeyB')
      await mission(1)
      await page.keyboard.down('KeyJ')
      try {
        await page.waitForFunction(() => /[1-9]/.test(document.querySelector('#fireLabel').textContent))
      } finally {
        await page.keyboard.up('KeyJ')
      }
      await key('KeyC')
      await find('#shell[data-cam="1"]').waitFor({state:'attached'})
      await key('KeyH')
      assert.ok(await find('#ui').evaluate(el => el.inert && el.classList.contains('clean')))
      await key('KeyH')
      await key('KeyP')
      await find('#veil.show').waitFor({state:'visible'})
      await key('KeyR')
      await find('#veil').waitFor({state:'hidden'})
      await mission(1)
      await page.waitForFunction(() => document.querySelector('#score').textContent === '000000')
      await page.setViewportSize({width:568,height:320})
      await key('KeyP')
      await find('#veil.show').waitFor({state:'visible'})
      await notCovered('#menuMain')
      await notCovered('#menuAlt')
      await click('#menuHangar')
      await click('button[data-tab="map"]')
      await click('[data-level="0"]')
      await click('#launch')
      await mission(0)
      await key('KeyV')
      await page.setViewportSize({width:1280,height:800})
      await find('#escortTask').waitFor({state:'hidden'})
      assert.equal(await content('#escortStage'), '01 ' + game.missions[0].name)
      console.log('Flight: fire, cockpit, HUD, checkpoint retry, map launch and small screens')
      await page.keyboard.press('KeyX')
      await page.locator('#remaining').waitFor({state: 'visible'})
      await page.waitForFunction(() => !document.querySelector('#rewind').disabled)
      await page.keyboard.press('KeyT')
      await page.waitForFunction(() => document.querySelector('#rewind').disabled)
      await page.setViewportSize({width: 390, height: 844})
      await page.waitForFunction(() => document.querySelector('#space').clientWidth === innerWidth)
      console.log('Flight: WebGL 2, express mode, rewind and portrait resize')
    }
    assert.deepEqual(problems, [])
    console.log('Offline pass:', digest(html))
  } finally {
    await page.close()
  }
}

async function main() {
  const executablePath = process.env.BROWSER_PATH
  const browser = await chromium.launch({
    ...(executablePath ? {executablePath} : {channel: process.env.BROWSER_CHANNEL || 'msedge'}),
    headless: true,
    args: ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions']
  })
  try {
    console.log('Chromium', browser.version())
    for (const name of ['flight', 'classic']) await check(browser, name)
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
