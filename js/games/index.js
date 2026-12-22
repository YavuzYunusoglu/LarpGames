// OYUN KAYDI — yeni oyun eklemek için: js/games/ altına modül yaz ve buraya ekle.
// Modül arayüzü için README'deki "Yeni oyun ekleme" bölümüne bak.
// screen: true  → moderatör bilgisayar/TV olmalı ("Ekran oyunları")
// noLocal: true → tek telefonla oynanamaz
import spy from './spy.js';
import clue from './clue.js';
import agents from './agents.js';
import wolf from './wolf.js';
import mime from './mime.js';
import fake from './fake.js';
import herd from './herd.js';
import fib from './fib.js';
import who from './who.js';
import stock from './stock.js';
import draw from './draw.js';
import quip from './quip.js';
import clash from './clash.js';
import wave from './wave.js';
import bomb from './bomb.js';
import derby from './derby.js';
import tabu from './tabu.js';
import truth from './truth.js';
import city from './city.js';
import head from './head.js';

export const GAMES = [spy, wolf, clue, head, tabu, city, agents, mime, truth, fake, herd, fib, who, stock, draw, quip, clash, wave, bomb, derby];
export const PHONE_GAMES = GAMES.filter((g) => !g.screen);
export const SCREEN_GAMES = GAMES.filter((g) => g.screen);
export const getGame = (id) => GAMES.find((g) => g.id === id) || GAMES[0];
