import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { createQuotePlugin } from '@shelamkoff/rector-plugin-quote'

test('pasting a quotation extracts attribution without removing the source citation', t => {
  const { window } = new JSDOM('<blockquote><b>Word</b><cite>Lee</cite></blockquote>' +
    '<figure><blockquote>Wind</blockquote><figcaption><i>Mo</i></figcaption></figure>')
  t.after(() => window.close())
  const { htmlImport } = createQuotePlugin().capabilities
  const context = { serializeRichText: node => node.innerHTML }
  const [quote, figure] = window.document.body.children
  assert.ok(htmlImport.matchesRoot(quote))
  assert.deepEqual(htmlImport.importRoot(quote, context), { text: '<b>Word</b>', caption: 'Lee' })
  assert.equal(quote.querySelector('cite').textContent, 'Lee')
  assert.ok(htmlImport.matchesRoot(figure))
  assert.deepEqual(htmlImport.importRoot(figure, context), { text: 'Wind', caption: '<i>Mo</i>' })
  assert.equal(htmlImport.matchesRoot(figure.querySelector('figcaption')), false)
})

test('selection across text and caption keeps both residuals and no empty formatting at the edges', () => {
  const { selectionSlice } = createQuotePlugin().capabilities
  const data = Object.freeze({ text: 'North', caption: 'South' })
  const start = { fieldKey: 'text', offset: 2 }
  const end = { fieldKey: 'caption', offset: 3 }
  const context = {
    sliceField(key, { start, end }) {
      const text = data[key]
      return {
        before: text.slice(0, start) || '<i></i>', selected: text.slice(start, end),
        after: text.slice(end) || '<b></b>', length: text.length,
      }
    },
  }
  assert.deepEqual(selectionSlice.slice(data, start, end, context), {
    before: { text: 'No', caption: '' },
    selected: { kind: 'rich-text', data: { text: 'rth<br>Sou' } },
    after: { text: '', caption: 'th' },
  })
  assert.deepEqual(selectionSlice.slice(data, { ...start, offset: 0 }, { ...end, offset: 5 }, context), {
    before: null, selected: { kind: 'rich-text', data: { text: 'North<br>South' } }, after: null,
  })
  assert.equal(selectionSlice.slice(data, end, start, context), null)
  assert.equal(selectionSlice.slice(data, start, end, { sliceField: () => null }), null)
})
