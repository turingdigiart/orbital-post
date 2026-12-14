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
