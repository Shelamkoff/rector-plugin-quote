// @ts-check
import { createPairedTextCapabilities } from '@shelamkoff/rector-model/plugins/shared/textClipboardSlice.js'
import { definitionStyles } from '@shelamkoff/rector-model/plugins/shared/definitionStyles.js'
import { createRichTextFields } from '@shelamkoff/rector-model/plugins/shared/richTextFields.js'
import { quoteDataSchema } from '@shelamkoff/rector-model/shared/blockSchemas/quote.js'
import { createPairedTextConversion } from '@shelamkoff/rector-model/plugins/shared/textConversion.js'
import { createTextSelectionSlice } from '@shelamkoff/rector-model/plugins/shared/textSelectionSlice.js'
import { mergeRichText } from '@shelamkoff/rector-model/plugins/shared/mergeRichText.js'

const editorStyles = new URL('./quote.css?no-inline', import.meta.url).href
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M9 5a2 2 0 0 1 2 2v6c0 3.13 -1.65 5.193 -4.757 5.97a1 1 0 1 1 -.486 -1.94c2.227 -.557 3.243 -1.827 3.243 -4.03v-1h-3a2 2 0 0 1 -1.995 -1.85l-.005 -.15v-3a2 2 0 0 1 2 -2z"/><path d="M18 5a2 2 0 0 1 2 2v6c0 3.13 -1.65 5.193 -4.757 5.97a1 1 0 1 1 -.486 -1.94c2.227 -.557 3.243 -1.827 3.243 -4.03v-1h-3a2 2 0 0 1 -1.995 -1.85l-.005 -.15v-3a2 2 0 0 1 2 -2z"/></svg>'

function mergeField(left, right, separator = '') {
  if (!left) return right
  if (!right) return left
  return left + separator + right
}

/**
 * Create the immutable Quote v2 definition with stable rich-text fields.
 * @param {{injectStyles?: boolean, css?: string}} [config]
 * @returns {import('@shelamkoff/rector-model/plugin-kit/types').BlockPluginDefinition<{text:string, caption:string}>}
 */
export function createQuotePlugin(config = {}) {
  /** @type {import('@shelamkoff/rector-model/plugin-kit/types').BlockCapabilities<{text:string,caption:string}>} */
  const capabilities=Object.freeze({
    selectionSlice:createTextSelectionSlice(quoteDataSchema),
    formatting:Object.freeze({inlineTools:true}),
    ...createPairedTextCapabilities('Quote','text','caption'),
    merge:Object.freeze({
      merge(target,source,context){
        return {
          text:mergeField(target.text,source.text),
          caption:mergeRichText(target.caption,source.caption,context),
        }
      },
    }),
    shortcuts:Object.freeze(/** @type {import('@shelamkoff/rector-model/plugin-kit/types').ShortcutCapability<any>} */ ({
      handle(input){
        if(input.key!=='Tab')return null
        if(!input.shiftKey&&input.fieldKey==='text')return {kind:'focus',target:{fieldKey:'caption',offset:'start'}}
        if(input.shiftKey&&input.fieldKey==='caption')return {kind:'focus',target:{fieldKey:'text',offset:'end'}}
        return null
      },
    })),
    conversion:createPairedTextConversion('text','caption',text=>({text,caption:''}),'per-block'),
    htmlImport:Object.freeze({
      matchesRoot(element){
        return element.tagName==='BLOCKQUOTE'
          ||(element.tagName==='FIGURE'&&!!element.querySelector(':scope > blockquote'))
      },
      importRoot(element,context){
        // A figure can contain multiple quotations and introductory text.
        // Extract the attribution on a copy and serialize the remaining root.
        const root=/** @type {Element} */(element.cloneNode(true))
        const figure=root.tagName==='FIGURE'
        const quote=figure?root.querySelector(':scope > blockquote'):root
        if(!quote)throw new TypeError('Quote HTML root is missing blockquote content')
        const caption=(figure?root.querySelector(':scope > figcaption, :scope > cite'):null)
          ??quote.querySelector('cite, footer, figcaption')
        caption?.remove()
        const text=figure&&[...root.childNodes].some(node=>node!==quote
          &&(node.nodeType===1||node.textContent?.trim()))?root:quote
        return {
          text:context.serializeRichText(text),
          caption:caption?context.serializeRichText(caption):'',
        }
      },
    }),
  })

  return Object.freeze({
    type:'quote',
    label:Object.freeze({key:'title',fallback:'Quote'}),
    icon:ICON,
    styles: definitionStyles(config, [editorStyles]),
    schema:quoteDataSchema,
    capabilities,
    setup(runtimeContext){
      let destroyed=false
      return {
        create(initial,context){
          if(destroyed) throw new Error('Quote runtime is destroyed')
          const document=context.ownerDocument
          const wrapper=document.createElement('div')
          wrapper.className='oe-quote'
          const text=document.createElement('blockquote')
          text.className='oe-quote__text'
          text.dataset.placeholder=runtimeContext.t('textPlaceholder','Quote')
          const caption=document.createElement('cite')
          caption.className='oe-quote__caption'
          caption.dataset.placeholder=runtimeContext.t('captionPlaceholder','Caption')
          wrapper.append(text,caption)

          const fields = createRichTextFields({ text, caption }, initial)
          let readOnly=context.isReadOnly()
          fields.setReadOnly(readOnly)
          let instanceDestroyed=false

          return {
            element:wrapper,
            read:fields.read,
            editableFields:fields.editableFields,
            update(next,previous){
              if(instanceDestroyed)return
              fields.update(next,previous)
            },
            setReadOnly(value){
              readOnly=value
              fields.setReadOnly(value)
            },
            focus(target){
              if(instanceDestroyed||readOnly) return
              ;(target?.fieldKey==='caption'?caption:text).focus()
            },
            destroy(){instanceDestroyed=true},
          }
        },
        destroy(){destroyed=true},
      }
    },
  })
}
