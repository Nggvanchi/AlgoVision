import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createR2Lesson, englishPseudocodeLine, supportedLessonIds } from '../src/lessons/lesson-traces.js'
import { createHash } from 'node:crypto'
import { parseStylesheet, woff2Tags } from './helpers/css-tokens.js'
import { Window } from 'happy-dom'
import { template } from './helpers/app-dom.js'
import { mountR2Shell } from '../src/lessons/shell.js'

// R2 preservation.
{
  const accentedLatin = /[À-ÖØ-öø-ɏ\u1e00-\u1eff]/u

  test('All existing pseudocode exports can be rendered in English without changing line counts', async () => {
    const algorithms = new URL('../src/algorithms/', import.meta.url)
    let checked = 0
    for (const name of readdirSync(algorithms).filter(name => name.endsWith('.js'))) {
      const module = await import(new URL(name, algorithms))
      for (const [key, code] of Object.entries(module)) {
        if (!key.endsWith('Pseudocode') || !Array.isArray(code)) continue
        const lines = code.map(englishPseudocodeLine)
        assert.equal(lines.length, code.length)
        assert(lines.every(line => !accentedLatin.test(line)), `${name}/${key}: ${lines.join('\n')}`)
        checked++
      }
    }
    assert(checked > 20)
    for (const id of supportedLessonIds) assert(createR2Lesson(id).code.every(line => !accentedLatin.test(line)), id)
    assert.equal(englishPseudocodeLine('while Q không rỗng:'), 'while Q is not empty:')
    assert.equal(englishPseudocodeLine('    thay z bằng con duy nhất của z'), '    replace z with its only child')
  })

  test('Reference outputs have independent expected values, counters, topology and traversal order', () => {
    const last = id => createR2Lesson(id).steps.at(-1)
    for (const id of ['bubble-sort','selection-sort','insertion-sort']) assert.deepEqual(last(id).array,[12,24,30,36,42,48,54,60])
    assert.equal(last('linear-search').foundIndex,2);assert.equal(last('binary-search').foundIndex,6)
    const bst=last('bst');assert.equal(bst.tree.nodes[bst.foundId].value,30);assert.equal(bst.comparisons,3)
    const hash=last('hash-table');assert.deepEqual(hash.table.buckets[2].map(e=>e.key),[2,7,12]);assert.equal(hash.comparisons,2)
    assert.deepEqual(last('graph').outputIds,['v2','v3'])
    const bfs = last('bfs'), dfs = last('dfs')
    assert.deepEqual(bfs.distance,{v1:0,v2:1,v3:1,v4:2,v5:2})
    assert.deepEqual(bfs.orderIds,['v1','v2','v3','v4','v5'])
    assert.deepEqual(dfs.visitedIds,['v1','v2','v4','v3','v5'])
    assert.deepEqual(dfs.discovery,{v1:1,v2:2,v3:6,v4:3,v5:7})
  })

  test('Lesson routing distinguishes Graph, BFS, DFS and ignores unrelated routes', async () => {
    const { resolveLessonId } = await import('../src/lessons/shell.js')
    assert.equal(typeof resolveLessonId, 'function')
    for (const [spec, operation, expected] of [
      ['structure:graph', 'neighbors', 'graph'], ['structure:graph', 'bfs', 'bfs'],
      ['structure:graph', 'dfs', 'dfs'], ['structure:graph', 'has-edge', 'graph'],
      ['structure:array', 'dfs', 'array'], ['sorting:bubble', null, 'bubble-sort'],
      ['searching:binary', null, 'binary-search'], [null, null, null],
      ['unknown:array', null, null], ['structure:unknown', null, null],
    ]) assert.equal(resolveLessonId(spec, operation), expected)
  })

  // A small view-port double tests writes without requiring layout or replacing DOM acceptance.
  test('Lesson view updates lesson metadata only on lesson changes and keeps playback live', async () => {
    const { updateLessonView } = await import('../src/lessons/lesson-view.js')
    const { createR2LessonController } = await import('../src/lessons/lesson-controller.js')
    const node = () => ({
      writes: 0, value: '', attrs: {}, children: [], dataset: {},
      set textContent(value) { this.value = value; this.writes++ },
      get textContent() { return this.value },
      setAttribute(key, value) { this.attrs[key] = value },
      removeAttribute(key) { delete this.attrs[key] },
      append(...children) { this.children.push(...children) },
      replaceChildren(...children) { this.children = children },
      classList: { toggle() {} },
    })
    const ui = Object.fromEntries(['title', 'subtitle', 'breadcrumb', 'exampleNumber', 'run', 'know', 'scene', 'code', 'line', 'message', 'stepCount', 'slider'].map(key => [key, node()]))
    ui.code.ownerDocument = { createElement: node }
    ui.tabs = { run: node(), know: node() }
    ui.buttons = { previous: node(), next: node(), toggle: node() }
    ui.knowledge = Object.fromEntries(['definition', 'idea', 'example', 'time', 'space', 'condition'].map(key => [key, node()]))
    ui.topicButtons = new Map([['array', node()], ['queue', node()]])
    let rendered = 0
    const controller = createR2LessonController({ onChange: snapshot => updateLessonView(ui, snapshot, { renderScene() { rendered++ } }) })
    controller.open('array', { reference: false })
    assert.equal(ui.title.textContent, 'Array (Legacy)')
    assert.equal(ui.title.writes, 1)
    const codeRows = ui.code.children
    controller.command('next')
    assert.equal(ui.title.writes, 1)
    assert.equal(ui.code.children, codeRows)
    assert.equal(ui.stepCount.textContent, `Bước 2 / ${controller.getSnapshot().stepCount}`)
    assert.equal(rendered, 2)
    controller.selectTab('know')
    assert.equal(ui.run.hidden, true)
    assert.equal(ui.know.hidden, false)
    assert.equal(ui.knowledge.definition.writes, 1)
    controller.open('queue')
    assert.equal(ui.title.textContent, 'Queue')
    assert.equal(ui.title.writes, 2)
    assert.equal(ui.topicButtons.get('queue').attrs['aria-current'], 'page')
    assert.equal(ui.topicButtons.get('array').attrs['aria-current'], undefined)
    assert.notEqual(ui.code.children, codeRows)
    controller.dispose()
  })
}

// R2 design css.
{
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

  // Oracle: expanded Latin subsets and combined Inter OFL notices; unchanged Vietnamese and Noto license assets from pinned Fontsource commit 8d43b4d24a9be5cb5e958cb21cc0345df7bb542f.
  const pinnedAssets = [
    {
      "path": "public/fonts/inter-latin-variable.woff2",
      "bytes": 48496,
      "sha256": "fed25046769f1e24de5e9f9953ae0ba98fb5bad59458f97297153f4e246aeb35",
      "gitBlobSha1": "527057c43fb479d8f159014b7d7a2896a0d1160c"
    },
    {
      "path": "public/fonts/inter-vietnamese-variable.woff2",
      "bytes": 10252,
      "sha256": "5c66f9e07e90c6d4ac4922cc68d60de26c17b1858e677fb5e603fce3952b3ff2",
      "gitBlobSha1": "a40c4699cb23a398332b639e0cb2291499943e11"
    },
    {
      "path": "public/fonts/noto-sans-mono-latin-variable.woff2",
      "bytes": 32240,
      "sha256": "75149395c7d7560fd28e5cd781fe717922ef6fabd155404343463dcbf64a4367",
      "gitBlobSha1": "df85da70d1bc879198e3e35f415a523c7a4da6d3"
    },
    {
      "path": "public/fonts/noto-sans-mono-vietnamese-variable.woff2",
      "bytes": 8468,
      "sha256": "3075bd69d52719d6f573da7d02a83d881f50801311a13e91dc2931f1fb46d251",
      "gitBlobSha1": "749085f7cd33c537dbdd354d79820f9b949dcf9f"
    },
    {
      "path": "public/fonts/OFL-Inter.txt",
      "bytes": 4550,
      "sha256": "0231d429c37e84545903441475df4e2259d9951ed8c2e0d7180cf86257e15318",
      "gitBlobSha1": "9757a30f5708fdf3b97ccf324e4437f1849ff8c4"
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
}

// R2 a11y.
{
  test('R2 tabs are labelled, keyboard operable, and share a single narration region', async () => {
    const window=new Window(), document=window.document
    document.body.innerHTML = template
    let shell
    try {
      shell=mountR2Shell(document.body,{initialTopic:'dfs'})
      const run=document.getElementById('r2-run-tab'), know=document.getElementById('r2-know-tab')
      assert.equal(run.getAttribute('aria-selected'),'true')
      assert.equal(document.querySelectorAll('.r2-shell [aria-live="polite"]').length,1)
      assert.equal(document.getElementById(run.getAttribute('aria-controls')).getAttribute('aria-labelledby'),run.id)
      run.focus();run.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
      assert.equal(know.getAttribute('aria-selected'),'true');assert.equal(document.activeElement.id,know.id)
      assert.equal(run.tabIndex,-1);assert.equal(know.tabIndex,0)
      assert.equal(document.querySelector('.r2-slider').getAttribute('aria-label'),'Tua đến bước')
    } finally {shell?.unmount();await window.happyDOM.close()}
  })
}
