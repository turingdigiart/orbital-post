'use strict'

// Exercise only locally built pages. The browser and the test never request network access.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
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
    await page.setContent(html)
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
      // Exercise the delivered payload exclusively through public controls.
      const stage = page.locator('#escortStage')
      const mission = page.locator('#missionName')
      const assertChoice = async n => {
        assert.equal(await page.locator('#chapters button[aria-pressed="true"]').count(), 1)
        assert.equal(await page.locator('#chapters button').nth(n - 1).getAttribute('aria-pressed'), 'true')
        assert.ok((await stage.textContent()).startsWith('0' + n + ' '))
        return (await stage.textContent()).slice(3)
      }
      const checkMission = async name => {
        await page.waitForFunction(expected => document.querySelector('#missionName').textContent === expected, name)
        await page.locator('#shell.escorting #escortTask').waitFor({state: 'visible'})
        assert.equal(await mission.textContent(), name)
      }
      const first = await assertChoice(1)
      await page.keyboard.press('KeyB')
      await checkMission(first)
      await page.keyboard.down('KeyJ')
      try {
        await page.waitForFunction(() => /[1-9]/.test(document.querySelector('#fireLabel').textContent))
      } finally {
        await page.keyboard.up('KeyJ')
      }
      await page.keyboard.press('KeyC')
      await page.locator('#shell[data-cam="1"]').waitFor({state: 'attached'})
      await page.keyboard.press('KeyH')
      assert.ok(await page.locator('#ui').evaluate(el => el.inert && el.classList.contains('clean')))
      await page.keyboard.press('KeyH')
      await page.keyboard.press('KeyP')
      await page.locator('#veil.show').waitFor({state: 'visible'})
      await page.keyboard.press('KeyR')
      await page.locator('#veil').waitFor({state: 'hidden'})
      await checkMission(first)
      await page.waitForFunction(() => document.querySelector('#score').textContent === '000000')
      await page.keyboard.press('KeyV')
      await page.locator('#chapters button').nth(1).click()
      await assertChoice(2)
      await page.keyboard.press('Digit3')
      const third = await assertChoice(3)
      await page.locator('#escort').click()
      await checkMission(third)
      await page.setViewportSize({width: 568, height: 320})
      await page.keyboard.press('KeyP')
      await page.locator('#veil.show').waitFor({state: 'visible'})
      for (const selector of ['#menuMain', '#menuAlt']) {
        assert.ok(await page.locator(selector).evaluate(el => {
          const r = el.getBoundingClientRect()
          return r.top >= 0 && r.bottom <= innerHeight && r.height >= 40 &&
            el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        }))
      }
      await page.locator('#menuMain').click()
      await page.keyboard.press('KeyV')
      await page.setViewportSize({width: 1280, height: 800})
      await page.locator('#escortTask').waitFor({state: 'hidden'})
      await assertChoice(3)
      console.log('Flight: escort selection, fire, cockpit, HUD, retry and small-screen controls')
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
