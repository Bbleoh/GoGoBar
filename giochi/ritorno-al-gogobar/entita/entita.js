/* ════════════════════════════════════════════════════════════════
   ENTITA: il genitore di tutto quel che vive nel mondo e che chi gioca deve poter vedere sempre
   (Vito, gli uccelli, i loquitos, i manichini, i veicoli, i personaggi come il venditore di mazamorra).
   Ogni Entita, appena nasce, si iscrive da sola al registro; chi disegna davanti al gioco (le piante del
   primo piano) chiede al registro cosa non deve coprire: Entita.daNonCoprire().
   Un nemico nuovo non deve fare altro che nascere come Entita:
     class Iguana extends Entita { ... }          oppure, per un oggetto semplice,   new Entita({ x, y, w, h, ... })
   Di base si tiene in vista il corpo (x al centro, y ai piedi, w × h; "alto" se il disegno è più alto della
   scatola per i colpi). Chi ha altro da mostrare (il segno a terra del gallinazo, la linea del perico) estende sagome().
   Quando un'entità sparisce dal mondo: e.togli(). Il registro tiene riferimenti deboli: quelle buttate via
   (le prove del simulatore, i veicoli usciti) non restano in memoria.
════════════════════════════════════════════════════════════════ */
export class Entita {
  static #vive = new Set();                  // WeakRef alle entità iscritte
  static #nate = 0;
  constructor(campi = {}) {
    Object.assign(this, campi);
    if (this.importante === undefined) this.importante = true;   // false: si può coprire (per le cose di contorno)
    Entita.#vive.add(new WeakRef(this));
    if (++Entita.#nate % 256 === 0) Entita.#pulisci();
  }
  /* i rettangoli nel mondo da tenere in vista */
  sagome() {
    const w = Math.max(this.w || 8, 8) / 2 + 3, h = Math.max(this.h || 8, this.alto || 0);
    return [{ x0: this.x - w, x1: this.x + w, y0: this.y - h - 3, y1: this.y + 2 }];
  }
  togli() { for (const r of Entita.#vive) if (r.deref() === this) Entita.#vive.delete(r); }
  static #pulisci() { for (const r of Entita.#vive) if (!r.deref()) Entita.#vive.delete(r); }
  /* tutte le sagome da non coprire, nel mondo */
  static daNonCoprire() {
    const out = [];
    for (const r of Entita.#vive) {
      const e = r.deref();
      if (!e) { Entita.#vive.delete(r); continue; }
      if (e.importante) for (const s of e.sagome()) out.push(s);
    }
    return out;
  }
}
