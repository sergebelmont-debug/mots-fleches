// Image de partage d'un résultat, dessinée dans le navigateur (canvas), aux couleurs du jeu.
// - « post » : carré 1080×1080, pour une publication Facebook ;
// - « story » : vertical 1080×1920, pour une story Facebook ;
// - « apercu » : 1200×630, l'aperçu affiché par Facebook quand on partage l'adresse du jeu (public/partage.jpg).

import { formaterDuree } from '../progression/statistiques';

export type Format = 'post' | 'story' | 'apercu';

export type Resultat =
  | { type: 'grille'; titre: string; etiquette: string; secondes: number; etoiles: number; indices: number }
  | { type: 'classement'; rang: number; etoiles: number; grilles: number; pseudo: string }
  | { type: 'jeu' };

export const ADRESSE_AFFICHEE = 'sergebelmont.com/mots-fleches';

export const TAILLES: Record<Format, { l: number; h: number }> = {
  post: { l: 1080, h: 1080 },
  story: { l: 1080, h: 1920 },
  apercu: { l: 1200, h: 630 },
};

const C = { nuit: '#17111c', nuit2: '#2a1a17', braise: '#4a2a12', papier: '#fff8e8', or: '#f2b63c', orClair: '#ffdc7c', orFonce: '#b9770f', mot: '#ffe9ae' };
const SCRIPT = '"Kaushan Script", "Brush Script MT", cursive';
const TEXTE = 'Nunito, "Trebuchet MS", Verdana, sans-serif';

/** « 1er », « 2e », « 12e ». */
export const rangEnLettres = (rang: number) => `${rang}${rang === 1 ? 'er' : 'e'}`;

/** Les lignes de texte de l'image (sans le titre du jeu ni l'adresse). */
export function lignes(r: Resultat): { titre: string; details: string[]; etoiles: number | null } {
  if (r.type === 'grille')
    return {
      titre: `« ${r.titre} » terminé !`,
      details: [`${r.etiquette} · ${formaterDuree(r.secondes)}`, r.indices === 0 ? 'Sans aucun indice' : `Avec ${r.indices} indice${r.indices > 1 ? 's' : ''}`],
      etoiles: r.etoiles,
    };
  if (r.type === 'classement')
    return {
      titre: `${rangEnLettres(r.rang)} au classement !`,
      details: [`${r.pseudo} · ${r.etoiles.toLocaleString('fr-FR')} étoiles`, `${r.grilles} grille${r.grilles > 1 ? 's' : ''} terminée${r.grilles > 1 ? 's' : ''}`],
      etoiles: null,
    };
  return { titre: 'Un vrai jeu de mots fléchés', details: ['Des grilles, un défi chaque jour', 'et l’univers Serge Belmont'], etoiles: null };
}

/** Le texte qui accompagne l'image (repris par Messenger, WhatsApp… ; Facebook, lui, ne garde que l'image). */
export function texteDuPartage(r: Resultat): string {
  const l = lignes(r);
  return `${l.titre} ${l.details.join(' · ')} — Les Mots Fléchés. Et toi, tu ferais mieux ?`;
}

// ---- Dessin ----

function chargerImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null); // sans portrait, l'image reste lisible
    img.src = src;
  });
}

async function polices() {
  try {
    await Promise.all([document.fonts.load(`400 80px ${SCRIPT}`), document.fonts.load(`900 60px ${TEXTE}`), document.fonts.load(`700 40px ${TEXTE}`)]);
  } catch {
    // police de secours
  }
}

/** Écrit un texte centré, en réduisant la taille s'il est trop large. */
function texteCentre(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, taille: number, largeurMax: number, police: string, poids: number) {
  let t = taille;
  ctx.font = `${poids} ${t}px ${police}`;
  while (ctx.measureText(texte).width > largeurMax && t > 20) {
    t -= 2;
    ctx.font = `${poids} ${t}px ${police}`;
  }
  ctx.fillText(texte, x, y);
}

function etoile(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, pleine: boolean) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
  if (pleine) {
    const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, C.orClair);
    g.addColorStop(1, C.or);
    ctx.fillStyle = g;
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 220, 124, 0.12)';
    ctx.fill();
  }
  ctx.lineWidth = r * 0.12;
  ctx.strokeStyle = pleine ? C.orFonce : 'rgba(255, 220, 124, 0.45)';
  ctx.stroke();
}

function portrait(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, cx: number, cy: number, r: number) {
  const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.9);
  halo.addColorStop(0, 'rgba(245, 169, 59, 0.45)');
  halo.addColorStop(1, 'rgba(245, 169, 59, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = C.braise;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (img) ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = r * 0.05;
  ctx.strokeStyle = C.or;
  ctx.stroke();
}

function pastille(ctx: CanvasRenderingContext2D, texte: string, cx: number, cy: number, taille: number) {
  ctx.font = `900 ${taille}px ${TEXTE}`;
  const l = ctx.measureText(texte).width + taille * 1.6;
  const h = taille * 2;
  const x = cx - l / 2;
  const y = cy - h / 2;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, C.orClair);
  g.addColorStop(0.55, C.or);
  g.addColorStop(1, '#e2971d');
  ctx.beginPath();
  ctx.roundRect(x, y, l, h, h / 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = taille * 0.1;
  ctx.strokeStyle = C.orFonce;
  ctx.stroke();
  ctx.fillStyle = '#3a2305';
  ctx.fillText(texte, cx, cy + taille * 0.36);
}

function titreDuJeu(ctx: CanvasRenderingContext2D, x: number, y: number, taille: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.shadowColor = 'rgba(245, 169, 59, 0.55)';
  ctx.shadowBlur = taille * 0.35;
  ctx.fillStyle = C.orClair;
  ctx.font = `400 ${taille}px ${SCRIPT}`;
  ctx.fillText('Les Mots Fléchés', 0, 0);
  ctx.restore();
}

/** Dessine l'image de partage et la renvoie en JPEG. */
export async function creerImage(format: Format, r: Resultat): Promise<Blob> {
  const { l: L, h: H } = TAILLES[format];
  const [img] = await Promise.all([chargerImage('serge/accueil.webp'), polices()]);
  const canvas = document.createElement('canvas');
  canvas.width = L;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textAlign = 'center';

  // Fond : nuit chaude, lueur dorée.
  const fond = ctx.createLinearGradient(0, 0, 0, H);
  fond.addColorStop(0, C.nuit2);
  fond.addColorStop(1, C.nuit);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, L, H);
  const lueur = ctx.createRadialGradient(L / 2, H * 0.1, 0, L / 2, H * 0.1, Math.max(L, H) * 0.8);
  lueur.addColorStop(0, 'rgba(242, 182, 60, 0.22)');
  lueur.addColorStop(1, 'rgba(242, 182, 60, 0)');
  ctx.fillStyle = lueur;
  ctx.fillRect(0, 0, L, H);
  ctx.strokeStyle = 'rgba(242, 182, 60, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, L - 48, H - 48);

  const t = lignes(r);
  if (format === 'apercu') {
    portrait(ctx, img, 300, H / 2, 205);
    const x = 810;
    titreDuJeu(ctx, x, 190, 92);
    ctx.fillStyle = C.mot;
    texteCentre(ctx, t.titre, x, 315, 46, 640, TEXTE, 900);
    ctx.fillStyle = C.papier;
    t.details.forEach((d, i) => texteCentre(ctx, d, x, 378 + i * 50, 36, 640, TEXTE, 700));
    pastille(ctx, ADRESSE_AFFICHEE, x, 530, 32);
  } else {
    // Positions (en pixels pour 1080 de large) : la story a plus de place que le post.
    const story = format === 'story';
    const P = story
      ? { titre: 300, cy: 740, r: 235, ligne1: 1110, details: 1200, ecart: 66, etoiles: 1390, cta: 1590, adresse: 1700 }
      : { titre: 130, cy: 375, r: 150, ligne1: 615, details: 685, ecart: 54, etoiles: 835, cta: 935, adresse: 1007 };
    titreDuJeu(ctx, L / 2, P.titre, story ? 130 : 104);
    portrait(ctx, img, L / 2, P.cy, P.r);
    ctx.fillStyle = C.mot;
    texteCentre(ctx, t.titre, L / 2, P.ligne1, story ? 76 : 62, L - 140, TEXTE, 900);
    ctx.fillStyle = C.papier;
    t.details.forEach((d, i) => texteCentre(ctx, d, L / 2, P.details + i * P.ecart, story ? 50 : 42, L - 160, TEXTE, 700));
    let ctaY = P.cta;
    if (t.etoiles !== null) {
      const re = story ? 70 : 52;
      for (let i = 0; i < 3; i++) etoile(ctx, L / 2 + (i - 1) * re * 2.4, P.etoiles - re * 0.3, re, i < t.etoiles);
    } else ctaY = P.cta - (story ? 150 : 70); // pas d'étoiles : on remonte la fin
    ctx.fillStyle = C.orClair;
    texteCentre(ctx, 'Et toi, tu ferais mieux ?', L / 2, ctaY, story ? 60 : 46, L - 140, TEXTE, 900);
    pastille(ctx, ADRESSE_AFFICHEE, L / 2, ctaY + (story ? 110 : 80), story ? 44 : 36);
  }

  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error('Image impossible à créer'))), 'image/jpeg', 0.9));
}
