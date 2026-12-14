import { describe, expect, it } from 'vitest';
import { lignes, rangEnLettres, texteDuPartage } from '../src/partage/carte';
import { lienFacebook } from '../src/partage/partager';

describe('partage du résultat sur Facebook', () => {
  it('une grille terminée : titre, niveau, temps, indices et étoiles', () => {
    const l = lignes({ type: 'grille', titre: 'Le Bal', etiquette: 'Serge Belmont 9', secondes: 412, etoiles: 2, indices: 1 });
    expect(l).toEqual({ titre: '« Le Bal » terminé !', details: ['Serge Belmont 9 · 6 min 52', 'Avec 1 indice'], etoiles: 2 });
    expect(lignes({ type: 'grille', titre: 'X', etiquette: 'Niveau 1', secondes: 5, etoiles: 3, indices: 0 }).details).toEqual(['Niveau 1 · 5 s', 'Sans aucun indice']);
  });
  it('le classement : rang, pseudo, étoiles et grilles', () => {
    expect(rangEnLettres(1)).toBe('1er');
    expect(rangEnLettres(12)).toBe('12e');
    const l = lignes({ type: 'classement', rang: 3, etoiles: 1234, grilles: 1, pseudo: 'Jojo' });
    expect(l.titre).toBe('3e au classement !');
    expect(l.details[1]).toBe('1 grille terminée');
    expect(l.etoiles).toBeNull();
  });
  it('le texte invite les amis à jouer', () => {
    expect(texteDuPartage({ type: 'jeu' })).toContain('Et toi, tu ferais mieux ?');
  });
  it('le lien Facebook partage l’adresse du jeu', () => {
    expect(lienFacebook('https://sergebelmont.com/mots-fleches/')).toBe(
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fsergebelmont.com%2Fmots-fleches%2F',
    );
  });
});
