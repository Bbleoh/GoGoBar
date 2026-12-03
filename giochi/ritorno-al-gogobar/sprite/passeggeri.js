/* ════════════════════════════════════════════════════════════════
   PASSEGGERI del Metro: lo stesso rig di Vito con altri colori e altre teste (la signora col vestito fucsia,
   lo studente, il nonno), seduti o in piedi. Usati nel vagone del prologo e nella scena iniziale.
════════════════════════════════════════════════════════════════ */
import { framePosa } from './vito.js';

export const SEDUTO = { lean: 4, y: 8, anca: 80, ginocchio: 80, piede: 0, anca2: 76, ginocchio2: 76, piede2: 0, spalla: 20, gomito: 60, spalla2: 10, gomito2: 50 };
export const IN_PIEDI = { lean: 1, y: 1, anca: 4, ginocchio: 6, anca2: -3, ginocchio2: 8, piede: 2, piede2: 5, spalla: 150, gomito: 10, spalla2: -6, gomito2: 18 };
export const SIGNORA = { colori: { capelli: '#2a1a14', capelliLuce: '#4a3024', pelle: '#c99070', pelleOmbra: '#a8664c', barba: '#c99070', maglia: '#c8327a', magliaOmbra: '#8e2458', pantalone: '#3a3e5a', pantaloneLuce: '#4a4e6a', pantaloneOmbra: '#2a2e44' },
  rampe: { capelli: ['#140c0a', '#1e1410', '#2a1a14', '#4a3024'], barba: ['#7a4638', '#a8664c', '#c99070', '#e8b08a'], maglia: ['#5a1430', '#8e2458', '#c8327a', '#e85aa0'], pantalone: ['#1a1e30', '#2a2e44', '#3a3e5a', '#4a4e6a'] },
  testa: ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '.h.ss..'] };
export const STUDENTE = { colori: { capelli: '#141418', capelliLuce: '#2a2a32', pelle: '#e8b896', pelleOmbra: '#c88a6c', barba: '#e8b896', maglia: '#3a8a5a', magliaOmbra: '#2a6a44', pantalone: '#4a5a8a', pantaloneLuce: '#5a6a9a', pantaloneOmbra: '#3a4a7a' },
  rampe: { capelli: ['#08080c', '#101014', '#141418', '#2a2a32'], barba: ['#a8664c', '#c88a6c', '#e8b896', '#f8d0b0'], maglia: ['#1a4a30', '#2a6a44', '#3a8a5a', '#5aae78'], pantalone: ['#2a3a6a', '#3a4a7a', '#4a5a8a', '#5a6a9a'] },
  testa: ['.hhhh..', 'hhhhhhh', 'hhhhsss', 'hhhsses', 'hhhssss', 'hhhssss', '..sss..'] };
export const NONNO = { colori: { capelli: '#c8c8c8', capelliLuce: '#e8e8e8', pelle: '#d8a080', pelleOmbra: '#b07a60', barba: '#d0d0d0', maglia: '#e8e0c8', magliaOmbra: '#b8b098', pantalone: '#6a5a4a', pantaloneLuce: '#7a6a5a', pantaloneOmbra: '#5a4a3a' },
  rampe: { capelli: ['#8a8a8a', '#a8a8a8', '#c8c8c8', '#e8e8e8'], pelle: ['#8a5040', '#b07a60', '#d8a080', '#f0c0a0'], barba: ['#909090', '#b0b0b0', '#d0d0d0', '#eeeeee'], maglia: ['#887e68', '#b8b098', '#e8e0c8', '#ffffff'], pantalone: ['#3a2a1a', '#5a4a3a', '#6a5a4a', '#7a6a5a'] },
  testa: ['.hhhh..', 'h....h.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhbbbbs', '.hbbbb.'] };
export function passeggero(pg, posa, specchio = false) {
  const img = framePosa(posa, { personaggio: pg, luce: 'sole', specchio });
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0);
  if (!specchio) return c;
  const s = document.createElement('canvas'); s.width = c.width; s.height = c.height;
  const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s;
}

