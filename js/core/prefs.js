// Erişilebilirlik ve dil tercihleri (yalnız bu cihazda)
import { store } from './util.js';

const KEY = 'larrp.access';
export const SIZES = [['1', 'Normal'], ['1.15', 'Büyük'], ['1.3', 'Çok büyük']];
export const access = () => ({ size: '1', marks: false, contrast: false, zoom: false, ...(store.get(KEY) || {}) });
export function setAccess(p) {
  store.set(KEY, { ...access(), ...p });
  applyAccess();
}
export function applyAccess() {
  const a = access(), d = document.documentElement;
  d.style.fontSize = a.size === '1' ? '' : `${+a.size * 100}%`;
  d.toggleAttribute('data-marks', !!a.marks);
  d.toggleAttribute('data-contrast', !!a.contrast);
  d.toggleAttribute('data-zoom', !!a.zoom);
  // oyunda yanlışlıkla yakınlaşmasın diye varsayılan kapalı; isteyen açar
  const m = document.querySelector('meta[name=viewport]');
  if (m) m.content = 'width=device-width, initial-scale=1, ' + (a.zoom ? '' : 'maximum-scale=1, ') + 'viewport-fit=cover';
}
export const lang = () => (store.get('larrp.lang') === 'en' ? 'en' : 'tr');
