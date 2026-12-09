// OYUN KAYDI — yeni oyun eklemek için: js/games/ altına modül yaz ve buraya ekle.
// Modül arayüzü için README'deki "Yeni oyun ekleme" bölümüne bak.
import spy from './spy.js';
import clue from './clue.js';
import agents from './agents.js';
// Ekran oyunları (moderatör bilgisayar/TV olmalı)
import fib from './fib.js';
import who from './who.js';
import bomb from './bomb.js';
import derby from './derby.js';
import stock from './stock.js';
import draw from './draw.js';

export const GAMES = [spy, clue, agents, fib, who, bomb, derby, stock, draw];
export const PHONE_GAMES = GAMES.filter((g) => !g.screen);
export const SCREEN_GAMES = GAMES.filter((g) => g.screen);
export const getGame = (id) => GAMES.find((g) => g.id === id) || GAMES[0];
