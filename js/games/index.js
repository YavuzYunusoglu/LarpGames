// OYUN KAYDI — yeni oyun eklemek için: js/games/ altına modül yaz ve buraya ekle.
// Modül arayüzü için README'deki "Yeni oyun ekleme" bölümüne bak.
import spy from './spy.js';
import clue from './clue.js';
import agents from './agents.js';

export const GAMES = [spy, clue, agents];
export const getGame = (id) => GAMES.find((g) => g.id === id) || GAMES[0];
