import { useEffect, useState } from 'react';
import { creerImage, type Format, type Resultat } from '../partage/carte';
import { partagerImage } from '../partage/partager';

interface Props {
  resultat: Resultat;
  titre?: string;
}

const MESSAGES: Record<Format, string> = {
  post: 'Image enregistrée : ajoutez-la à votre publication Facebook.',
  story: 'Image enregistrée : publiez-la en story depuis l’application Facebook de votre téléphone.',
  apercu: '',
};

/**
 * Deux boutons : publication et story Facebook.
 * Les images sont préparées dès l'affichage : au toucher, le partage part tout de suite
 * (Safari refuse d'ouvrir le menu de partage si on le fait attendre).
 */
export function PartageFacebook({ resultat, titre = 'Partager sur Facebook' }: Props) {
  const [images, setImages] = useState<Partial<Record<Format, Blob>>>({});
  const [message, setMessage] = useState('');
  const cle = JSON.stringify(resultat);

  useEffect(() => {
    let actif = true;
    setImages({});
    for (const f of ['post', 'story'] as const)
      creerImage(f, resultat).then(
        (b) => actif && setImages((i) => ({ ...i, [f]: b })),
        () => undefined,
      );
    return () => {
      actif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  const partager = async (format: 'post' | 'story') => {
    const image = images[format] ?? (await creerImage(format, resultat));
    setMessage('');
    const issue = await partagerImage(image, format, resultat);
    if (issue === 'annule') return;
    setMessage(issue === 'partage' ? 'Merci pour le partage !' : MESSAGES[format]);
  };

  return (
    <div className="partage-facebook">
      <p className="partage-titre">{titre}</p>
      <div className="rangee-boutons">
        <button className="bouton-facebook" onClick={() => void partager('post')} data-pret={images.post ? 'oui' : 'non'}>
          Publication
        </button>
        <button className="bouton-facebook" onClick={() => void partager('story')} data-pret={images.story ? 'oui' : 'non'}>
          Story
        </button>
      </div>
      {message && (
        <p className="detail" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  );
}
