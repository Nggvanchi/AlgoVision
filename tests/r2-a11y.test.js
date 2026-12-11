import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { mountR2Shell } from '../src/lessons/shell.js'

test('R2 tabs are labelled, keyboard operable, and share a single narration region', async () => {
  const window=new Window(), document=window.document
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
