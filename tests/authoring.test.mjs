import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { createEditor } from '@shelamkoff/rector-core'
import { createQuotePlugin } from '@shelamkoff/rector-plugin-quote'

test('clearing attribution leaves the quotation intact through a read-only round trip', t => {
  const { window } = new JSDOM('<main></main>', { url: 'https://example.test/', pretendToBeVisual: true })
  const holder = window.document.querySelector('main')
  const plugin = createQuotePlugin({ injectStyles: false })
  const block = { id: 'one', type: plugin.type, dataVersion: plugin.schema.currentVersion, data: { text: '<b>Time</b>', caption: '<i>Lee</i>' } }
  const editor = createEditor({
    holder, plugins: [plugin], injectStyles: false,
    locale: { 'plugin.quote.title': 'Quote' },
    data: { version: '2.0.0', blocks: [block] },
  })
  t.after(() => { editor.destroy(); window.close() })
  const data = () => editor.save().blocks[0].data
  editor.blocks.update('one', ({ data }) => ({ data: { ...data, caption: '' } }))
  assert.equal(holder.querySelector('blockquote b').textContent, 'Time')
  assert.equal(holder.querySelector('cite').textContent, '')
  editor.setReadOnly(true)
  assert.equal(holder.querySelector('cite').contentEditable, 'false')
  editor.setReadOnly(false)
  assert.equal(editor.undo(), true)
  assert.equal(holder.querySelector('cite i').textContent, 'Lee')
  assert.deepEqual(data(), block.data)
})
