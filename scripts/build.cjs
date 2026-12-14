'use strict'

const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')

const project = path.resolve(__dirname, '..')
const source = path.join(project, 'src')
const names = {flight: '引力邮局-深空飞行3D.html', classic: '引力邮局.html'}
const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n')
const digest = data => createHash('sha256').update(data).digest('hex')

function classic() {
  const dir = path.join(source, 'classic')
  const asset = name => 'data:image/webp;base64,' +
    fs.readFileSync(path.join(dir, name + '.webp')).toString('base64')
  const planets = Object.fromEntries(Array.from({length: 6}, (_, i) => ['world' + i, asset('world' + i)]))
  const style = read(dir, 'style.css').replace('@sky', asset('sky')).replace('@paper', asset('paper'))
  const code = ['orbit', 'paint', 'stage', 'mail', 'control'].map(name => read(dir, name + '.js'))
    .join('\n').replace('/*--pictures--*/{}', JSON.stringify(planets))
  return read(dir, 'base.html').replace('/*--css--*/', () => style).replace('/*--js--*/', () => code)
}

function flight() {
  const dir = path.join(source, 'flight')
  // Resolve dependencies relative to this checkout or an explicitly supplied NODE_PATH.
  const three = path.resolve(path.dirname(require.resolve('three')), '..')
  const output = require('esbuild').buildSync({
    absWorkingDir: dir,
    stdin: {contents: read(dir, 'game.js'), resolveDir: dir, sourcefile: 'game.js', loader: 'js'},
    nodePaths: [path.dirname(three)],
    platform: 'browser', target: ['es2020'], format: 'iife',
    bundle: true, write: false, minify: true, legalComments: 'none'
  })
  const license = '/*! ' + read(three, 'LICENSE') + '*/\n'
  const code = output.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  return read(dir, 'shell.html')
    .replace('/*CSS*/', () => read(dir, 'ui.css'))
    .replace('/*JS*/', () => license + code)
}

module.exports = {classic, flight, digest, names}
if (require.main === module) {
  const selection = process.argv[2] || 'all'
  if (!['all', 'flight', 'classic'].includes(selection)) throw Error('Expected all, flight or classic')
  const target = path.join(project, 'dist')
  fs.mkdirSync(target, {recursive: true})
  for (const [key, build] of Object.entries({flight, classic})) {
    if (selection !== 'all' && selection !== key) continue
    const output = build()
    fs.writeFileSync(path.join(target, names[key]), output)
    console.log(digest(output), names[key], Buffer.byteLength(output), 'bytes')
  }
}
