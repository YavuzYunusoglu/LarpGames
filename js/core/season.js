import { NEW_YEAR } from '../../config.js';
import { store } from './util.js';

// 'classic' sadece bu cihazın tercihi. Etkinlik kapanınca kayıtlı rozetler geçerli kalır.
export let winter = NEW_YEAR && store.get('larrp.theme') !== 'classic';
export function applyTheme(on = winter) {
  winter = NEW_YEAR && on;
  document.documentElement.toggleAttribute('data-winter', winter);
  document.querySelector('meta[name="theme-color"]').content = winter ? '#071f27' : '#100f12';
  document.querySelector('link[rel="icon"]').href = winter ? 'img/frost.svg' : 'icon.svg';
}
export function setWinter(on) {
  if (on) store.del('larrp.theme');
  else store.set('larrp.theme', 'classic');
  applyTheme(on);
}
export const SNOW_WAIT = 4000;
export const SNOW_DURATION = 1450;
