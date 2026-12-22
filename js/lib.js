// Preact + htm tek dosyada (build adımı gerektirmez)
// Sürüm: htm 3.1.1 (preact içinde). Dosya sitede durur; dış CDN kapansa da site açılır.
export * from '../vendor/preact-htm.js';
import { html as raw } from '../vendor/preact-htm.js';
import { template } from './i18n.js';

// Dil Türkçe değilse şablon çizilmeden önce çevrilir
export const html = (strings, ...values) => (template.on ? template.on(raw, strings, values) : raw(strings, ...values));
