// Partage d'un résultat sur Facebook, en publication ou en story.
// - Téléphone : l'image est envoyée au menu de partage du téléphone, où le joueur choisit
//   Facebook (publication) ou Facebook Stories.
// - Ordinateur (pas de partage de fichier) : l'image est enregistrée, et Facebook s'ouvre avec
//   l'adresse du jeu ; le joueur y ajoute l'image. Facebook n'accepte aucun texte pré-rempli.
import { texteDuPartage, type Format, type Resultat } from './carte';

export type Issue = 'partage' | 'enregistre' | 'annule';

/**
 * Adresse publique du jeu (celle que Facebook présente avec son aperçu), marquée ?src=partage :
 * les statistiques comptent ces visiteurs comme venus d'un partage (même valeur que Bubble Nostalgia).
 */
export const adresseDuJeu = () => `${location.origin}${location.pathname}?src=partage`;

export const lienFacebook = (adresse: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(adresse)}`;

export async function partagerImage(image: Blob, format: Format, r: Resultat): Promise<Issue> {
  const fichier = new File([image], `mots-fleches-${format}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], text: `${texteDuPartage(r)} ${adresseDuJeu()}` });
      return 'partage';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'annule'; // le joueur a fermé le menu
      // Autre refus du navigateur : on passe à l'enregistrement de l'image.
    }
  }
  const url = URL.createObjectURL(image);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = fichier.name;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  if (format === 'post') window.open(lienFacebook(adresseDuJeu()), '_blank', 'noopener,width=640,height=640');
  return 'enregistre';
}
