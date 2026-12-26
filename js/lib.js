// Preact + htm tek dosyada (build adımı gerektirmez)
// Sürüm: htm 3.1.1 (preact içinde). Dosya sitede durur; dış CDN kapansa da site açılır.
export * from '../vendor/preact-htm.js';
import { html as raw } from '../vendor/preact-htm.js';
import { renderSigns } from './icons.js';
import { template } from './i18n.js';

// SVG işaretlerini, iki dilde de metnin son hâliyle eşleştir.
export const html = (strings, ...values) => renderSigns(template.on ? template.on(raw, strings, values) : raw(strings, ...values));
