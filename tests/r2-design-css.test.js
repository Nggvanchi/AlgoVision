import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { parseStylesheet, woff2Tags } from './helpers/css-tokens.js'
const css = readFileSync(new URL('../src/lessons/styles.css', import.meta.url), 'utf8')
test('Light and code panel tokens match the reference contract',()=>{
  for(const [name,value] of Object.entries({bg:'#FAF9F6',surface:'#FFFFFF',text:'#201F36',muted:'#59647B',primary:'#6237BE',border:'#D6D8E5',code:'#191B33',narration:'#F0ECF9',active:'#463A2B','active-edge':'#FFD17C'}))assert(css.includes(`--r2-${name}:${value}`),name)
  assert.doesNotMatch(css,/@import|url\(\s*['"]?https?:/i)
})
test('Layout, focus and reflow constraints are declared',()=>{
  for(const pattern of [/646fr\).*664fr\)/,/812fr\).*495fr\)/,/min-height:377px/,/border-radius:17px/,/min-height:46px/,/outline:3px solid var\(--r2-focus\)/,/@media\(max-width:1000px\)/,/@media\(prefers-reduced-motion:reduce\)/])assert.match(css,pattern)
})
test('Desktop lesson geometry retains intrinsic growth and native focus with narrow reflow', () => {
  const rules = parseStylesheet(css).rules
  const declarations = (selector, media = null) => Object.fromEntries(rules
    .filter(rule => rule.media === media && rule.selectors.includes(selector))
    .flatMap(rule => rule.declarations.map(({ property, value }) => [property, value])))
  const wide = '@media(min-width:1151px)'
  const narrow = '@media(max-width:1150px)'
  assert.equal(declarations('.r2-tabs-bar').height, '56px')
  assert.equal(declarations('.r2-page').padding, '16px 56px 20px')
  assert.equal(declarations('.r2-knowledge-left')['grid-template-rows'], 'minmax(239px,auto) minmax(246px,auto)')
  assert.equal(declarations('.r2-complexity')['min-height'], '504px')
  assert.equal(declarations('.r2-definition', wide).padding, '20px 27px 6px')
  assert.equal(declarations('.r2-definition > p', wide)['min-height'], '62px')
  assert.equal(declarations('.r2-definition h2', wide)['line-height'], '34px')
  assert.equal(declarations('.r2-idea h3', wide)['line-height'], '23px')
  assert.equal(declarations('.r2-shell .r2-footnote')['line-height'], '24px')
  assert.equal(declarations('.r2-example button', wide)['max-width'], '100%')
  assert.equal(declarations('.r2-step-count', wide)['padding-left'], '41px')
  assert.equal(declarations('.r2-slider')['min-height'], '44px')
  assert.equal(declarations('.r2-slider')['accent-color'], 'var(--r2-primary)')
  assert.equal(declarations('.r2-shell :focus-visible').outline, '3px solid var(--r2-focus)')
  assert.equal(declarations('.r2-tabs-bar', narrow).height, '55px')
  assert.equal(declarations('.r2-knowledge-left', '@media(max-width:1000px)')['grid-template-rows'], 'auto auto')
  for (const selector of ['.r2-shell', '.r2-page', '.r2-definition', '.r2-example', '.r2-complexity', '.r2-knowledge-left']) {
    for (const rule of rules.filter(rule => rule.selectors.includes(selector))) {
      for (const { property, value } of rule.declarations) {
        if (/^overflow(?:-[xy])?$/.test(property)) assert.doesNotMatch(value, /\b(?:hidden|clip)\b/)
      }
    }
  }
})
test('Supplementary workspaces use the same light tokens and code colors without overriding semantic cues',()=>{
  assert.match(css,/:root\.r2-enabled\s*\{[^}]*--av-bg:#FAF9F6/)
  assert.match(css,/--av-primary:#6237BE/)
  assert.match(css,/\.r2-enabled \.app-layout \.learning-block pre \{ background:#191B33/)
  assert.match(css,/\.r2-enabled \.app-layout \.pseudocode-line\.is-active \{ background:#463A2B; color:#FFF2CF; border-left-color:#FFD17C/)
  assert.doesNotMatch(css,/--(?:av-success|av-danger|av-warning|state-active|bar-cue)\s*:/)
})

// Oracle: exact pinned Fontsource commit 8d43b4d24a9be5cb5e958cb21cc0345df7bb542f.
const pinnedAssets = [
  {
    "path": "public/fonts/inter-latin-variable.woff2",
    "bytes": 48256,
    "sha256": "3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62",
    "gitBlobSha1": "d15208de03cd1ad7c5199f0a0ce915fe841e4722"
  },
  {
    "path": "public/fonts/inter-vietnamese-variable.woff2",
    "bytes": 10252,
    "sha256": "5c66f9e07e90c6d4ac4922cc68d60de26c17b1858e677fb5e603fce3952b3ff2",
    "gitBlobSha1": "a40c4699cb23a398332b639e0cb2291499943e11"
  },
  {
    "path": "public/fonts/noto-sans-mono-latin-variable.woff2",
    "bytes": 32108,
    "sha256": "71f6c22d5dd256eaa9e48347bda6ac2c65f58980dd372ed5780fbdaca1186331",
    "gitBlobSha1": "76c9c2638f11357175fa60117cb90113050b32d4"
  },
  {
    "path": "public/fonts/noto-sans-mono-vietnamese-variable.woff2",
    "bytes": 8468,
    "sha256": "3075bd69d52719d6f573da7d02a83d881f50801311a13e91dc2931f1fb46d251",
    "gitBlobSha1": "749085f7cd33c537dbdd354d79820f9b949dcf9f"
  },
  {
    "path": "public/fonts/OFL-Inter.txt",
    "bytes": 4477,
    "sha256": "3b0a5fca3d17942cde889069889dedbbbd075e9b599968c82a95f4d944e9b345",
    "gitBlobSha1": "40589daa9de8bc96606292ea0be712ff0f0626eb"
  },
  {
    "path": "public/fonts/OFL-NotoSansMono.txt",
    "bytes": 4394,
    "sha256": "9e73c367ca79c54f9bce96d879b7a7f7fa279119ed4b3e61299f061b34f361cb",
    "gitBlobSha1": "50107b8ca0da539ead979cec46450638f1ecc50a"
  }
]
for (const asset of pinnedAssets) {
  test(`Pinned font asset ${asset.path} retains exact bytes`, () => {
    const bytes = readFileSync(new URL('../' + asset.path, import.meta.url))
    assert.equal(bytes.length, asset.bytes)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256)
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), asset.gitBlobSha1)
    if (asset.path.endsWith('.woff2')) assert.ok(woff2Tags(bytes).includes('fvar'))
    else assert.match(bytes.toString('utf8'), /SIL OPEN FONT LICENSE/i)
  })
}
test('Exactly four local lesson font faces preserve variable weights and Vietnamese ranges', () => {
  const faces = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(match => match[1])
  assert.equal(faces.length, 4)
  for (const [slug, family] of [['inter', 'Inter'], ['noto-sans-mono', 'Noto Sans Mono']]) {
    for (const subset of ['latin', 'vietnamese']) {
      const face = faces.find(item => item.includes(`/fonts/${slug}-${subset}-variable.woff2`))
      assert.ok(face)
      assert.ok(face.includes(`font-family:'${family}'`))
      assert.match(face, /font-weight:100 900/)
      assert.match(face, /font-display:swap/)
      assert.match(face, /font-style:normal/)
      assert.ok(face.includes(subset === 'latin' ? 'U+0000-00FF' : 'U+1EA0-1EF9'))
    }
  }
})
