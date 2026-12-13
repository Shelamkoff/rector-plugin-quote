import type {} from './locale/keys.js'
/**
 * Create the immutable Quote v2 definition with stable rich-text fields.
 * @param {{injectStyles?: boolean, css?: string}} [config]
 * @returns {import('@shelamkoff/rector-model/plugin-kit/types').BlockPluginDefinition<{text:string, caption:string}>}
 */
export function createQuotePlugin(config?: {
    injectStyles?: boolean;
    css?: string;
}): import("@shelamkoff/rector-model/plugin-kit/types.js").BlockPluginDefinition<{
    text: string;
    caption: string;
}>;
