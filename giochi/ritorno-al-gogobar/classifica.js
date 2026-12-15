/* ════════════════════════════════════════════════════════════════
   CLASSIFICA DI RITORNO AL GOGOBAR: la speedrun
   Script classico (niente module): definisce window.RitornoClassifica.
   Usa risorse/js/database.js, da caricare prima di questo file.
   Lo usano sia il gioco sia la homepage del sito (lo scontrino delle classifiche).

   attiva                → true se il database è configurato
   carica(limite)        → Promise<[{ nome, punti, data }]>, punti = secondi dalla partita nuova al decollo,
                           ordinata dal tempo più BASSO; [] se qualcosa va storto (non lancia mai)
   salva(nome, secondi)  → Promise<void>: tiene il tempo migliore (più basso) per ogni nome

   Conta solo una partita intera: dal titolo (partita nuova) al decollo da Las Palmas, senza ricominciare un livello e
   senza partire dal menu dei livelli (gioco.js). Il tempo è quello di gioco: niente pause, scene, dialoghi.
   Database: Firebase Realtime Database, percorso PERCORSO (regole in firebase/regole.json: si scrive solo un tempo
   più basso del precedente).
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var DB = window.GoGoDB || { URL: '' };
  var DB_URL = DB.URL;
  var PERCORSO = 'ritornoclassifica';
  var NEGATO = 'Non posso salvare con questo nome (è di un account GoGoBar, o le regole del database non sono ancora aggiornate).';

  function carica(limite) {
    limite = limite || 10;
    if (!DB_URL) return Promise.resolve([]);
    return DB.richiesta(DB_URL + '/' + PERCORSO + '.json', undefined, NEGATO).then(function (dati) {
      if (!dati || typeof dati !== 'object') return [];
      return Object.keys(dati).map(function (k) {
        var r = dati[k] || {};
        return { nome: String(r.nome || k).slice(0, 20), punti: Math.floor(Number(r.punti)) || 0, data: typeof r.data === 'string' ? r.data : null };
      }).filter(function (r) { return r.punti > 0; })
        .sort(function (a, b) { return a.punti - b.punti; }).slice(0, limite);
    }).catch(function () { return []; });
  }

  function salva(nome, secondi) {
    nome = String(nome || '').trim();
    secondi = Math.floor(Number(secondi));
    if (!DB_URL) return Promise.reject(new Error('La classifica online non è attiva.'));
    if (!nome) return Promise.reject(new Error('Nome vuoto.'));
    if (!isFinite(secondi) || secondi <= 0) return Promise.reject(new Error('Tempo non valido.'));
    var url = DB_URL + '/' + PERCORSO + '/' + encodeURIComponent(DB.chiave(nome)) + '.json';
    return DB.richiesta(url, undefined, NEGATO).then(function (attuale) {
      if (attuale && Number(attuale.punti) > 0 && Number(attuale.punti) <= secondi) return;   // tiene il tempo migliore
      return DB.richiesta(url, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nome.slice(0, 20), punti: secondi, data: new Date().toISOString() })
      }, NEGATO);
    }).then(function () {});
  }

  window.RitornoClassifica = { attiva: !!DB_URL, carica: carica, salva: salva };
})();
