import { useEffect, useMemo, useRef, useState } from 'react';
import { BELMONT, GRILLES, IDS, IDS_BELMONT, POCHETTES } from '../grilles';
import { partieCompatible, type Partie } from '../engine/partie';
import { cleDefi, grilleDuDefi, terminerGrille } from '../progression/defi';
import { grilleAJouer, grilleSuivante } from '../progression/progression';
import { nouvellesRecompenses, recompenses } from '../progression/recompenses';
import { dateDuJour, enregistrerJour } from '../progression/statistiques';
import { charger, enregistrer, sauvegardeVide, stockageNavigateur, type Sauvegarde } from '../storage/sauvegarde';
import { synchroniser } from '../en-ligne/classement';
import { statistiques } from '../en-ligne/statistiques';
import { cibleMusique, lecteur } from '../musique/pistes';
import { Accueil } from './Accueil';
import { Classement } from './Classement';
import { Collection } from './Collection';
import { Jeu } from './Jeu';
import { Parcours } from './Parcours';
import { Reglages } from './Reglages';
import { Statistiques } from './Statistiques';

type Ecran = { nom: 'accueil' } | { nom: 'parcours' } | { nom: 'univers' } | { nom: 'stats' } | { nom: 'collection' } | { nom: 'jeu'; id: string } | { nom: 'defi' } | { nom: 'classement' };

export function App() {
  const stockage = useMemo(stockageNavigateur, []);
  const aujourdhui = dateDuJour(new Date());
  const [sauvegarde, definir] = useState<Sauvegarde>(() => {
    const s = charger(stockage);
    // On note le jour de jeu et on oublie les défis commencés les jours précédents.
    const enCours = Object.fromEntries(Object.entries(s.enCours).filter(([cle]) => !cle.startsWith('defi:') || cle === cleDefi(aujourdhui)));
    return { ...s, enCours, stats: enregistrerJour(s.stats, aujourdhui) };
  });
  const [ecran, setEcran] = useState<Ecran>({ nom: 'accueil' });
  const [reglagesOuverts, setReglagesOuverts] = useState(false);
  const [nouvelles, setNouvelles] = useState<string[]>([]);

  // Chaque changement est écrit tout de suite dans le navigateur, sans attendre le prochain affichage :
  // même si la page est fermée aussitôt après une frappe, rien n'est perdu.
  const courante = useRef(sauvegarde);
  const premiere = useRef(true);
  if (premiere.current) {
    premiere.current = false;
    enregistrer(stockage, sauvegarde);
  }
  const setSauvegarde = (f: (s: Sauvegarde) => Sauvegarde) => {
    const suivante = f(courante.current);
    courante.current = suivante;
    enregistrer(stockage, suivante);
    definir(suivante);
  };

  // Statistiques anonymes : démarrage une seule fois.
  useEffect(() => statistiques.demarrer(), []);

  /** Numéro mesuré : 1 à 99 = parcours, 100 + n = univers Serge Belmont, 0 = défi du jour. */
  const numeroMesure = (e: Ecran): number | null => {
    if (e.nom === 'defi') return 0;
    if (e.nom !== 'jeu') return null;
    const i = IDS.indexOf(e.id);
    if (i >= 0) return i + 1;
    const b = IDS_BELMONT.indexOf(e.id);
    return b >= 0 ? 100 + b + 1 : null;
  };

  const aller = (e: Ecran) => {
    setNouvelles([]);
    // Grille quittée avant la fin : comptée comme abandonnée.
    statistiques.finGrille('quit');
    const n = numeroMesure(e);
    if (n !== null) statistiques.debutGrille(n);
    if (e.nom === 'collection' || e.nom === 'stats' || e.nom === 'univers') statistiques.noter(e.nom);
    if (e.nom === 'classement') statistiques.noter('board');
    setEcran(e);
  };
  const accueil = () => aller({ nom: 'accueil' });
  const idDefi = grilleDuDefi(IDS, aujourdhui);

  // Musique : celle du niveau en jeu, sinon celle du menu (qui continue sans recommencer d'un écran à l'autre).
  const niveauEnJeu =
    ecran.nom === 'defi' ? { id: idDefi, cle: cleDefi(aujourdhui) } : ecran.nom === 'jeu' && (IDS.includes(ecran.id) || IDS_BELMONT.includes(ecran.id)) ? { id: ecran.id, cle: ecran.id } : null;
  const cible = cibleMusique(niveauEnJeu);
  const musiqueActive = sauvegarde.reglages.musique;
  const volume = sauvegarde.reglages.volume;
  useEffect(() => lecteur().regler(volume), [volume]);
  useEffect(() => {
    lecteur().activer(musiqueActive);
    lecteur().jouer(cible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cible.type, cible.piste, cible.type === 'niveau' ? cible.cle : '', musiqueActive]);

  let contenu;
  if (ecran.nom === 'jeu' || ecran.nom === 'defi') {
    const enDefi = ecran.nom === 'defi';
    const id = enDefi ? idDefi : ecran.id;
    const special = !enDefi && IDS_BELMONT.includes(id);
    const liste = special ? IDS_BELMONT : IDS;
    const grille = [...GRILLES, ...BELMONT].find((g) => g.id === id)!;
    const cle = enDefi ? cleDefi(aujourdhui) : id;
    const sauvee = sauvegarde.enCours[cle];
    const suivante = enDefi ? null : grilleSuivante(liste, id);
    contenu = (
      <Jeu
        key={cle}
        grille={grille}
        etiquette={enDefi ? 'Défi du jour' : special ? `Serge Belmont ${liste.indexOf(id) + 1}` : `Niveau ${liste.indexOf(id) + 1}`}
        partieInitiale={partieCompatible(grille, sauvee) ? sauvee : null}
        agrandir={sauvegarde.reglages.agrandirGrilles}
        enPause={reglagesOuverts}
        aSuivante={suivante !== null}
        nouvellesRecompenses={nouvelles}
        surPartie={(p: Partie) => setSauvegarde((s) => ({ ...s, enCours: { ...s.enCours, [cle]: p } }))}
        surTerminee={(indices, secondes) => {
          const fin = { cle, idGrille: id, defiDuJour: enDefi ? aujourdhui : null, indices, secondes };
          statistiques.finGrille('won', indices, secondes);
          const avant = courante.current;
          setNouvelles(
            nouvellesRecompenses(recompenses(avant, GRILLES, aujourdhui, IDS_BELMONT), recompenses(terminerGrille(avant, fin), GRILLES, aujourdhui, IDS_BELMONT)),
          );
          setSauvegarde((s) => terminerGrille(s, fin));
          // Envoi au classement en ligne (si un pseudo a été choisi), sans bloquer le jeu.
          void synchroniser(courante.current.progression);
        }}
        surRetour={() => aller(enDefi ? { nom: 'accueil' } : special ? { nom: 'univers' } : { nom: 'parcours' })}
        surSuivante={() => suivante && aller({ nom: 'jeu', id: suivante })}
        surMenu={() => setReglagesOuverts(true)}
      />
    );
  } else if (ecran.nom === 'parcours') {
    contenu = (
      <Parcours
        titre="Parcours"
        note="D'autres grilles arrivent bientôt."
        grilles={GRILLES}
        progression={sauvegarde.progression}
        enCours={Object.keys(sauvegarde.enCours)}
        surJouer={(id) => aller({ nom: 'jeu', id })}
        surRetour={accueil}
      />
    );
  } else if (ecran.nom === 'univers') {
    contenu = (
      <Parcours
        titre="Serge Belmont"
        note="Des grilles autour de ses chansons."
        grilles={BELMONT}
        images={POCHETTES}
        progression={sauvegarde.progression}
        enCours={Object.keys(sauvegarde.enCours)}
        surJouer={(id) => aller({ nom: 'jeu', id })}
        surRetour={accueil}
      />
    );
  } else if (ecran.nom === 'classement') {
    contenu = <Classement progression={sauvegarde.progression} surRetour={accueil} />;
  } else if (ecran.nom === 'stats') {
    contenu = <Statistiques sauvegarde={sauvegarde} ids={IDS} aujourdhui={aujourdhui} surRetour={accueil} />;
  } else if (ecran.nom === 'collection') {
    contenu = <Collection recompenses={recompenses(sauvegarde, GRILLES, aujourdhui, IDS_BELMONT)} surRetour={accueil} />;
  } else {
    contenu = (
      <Accueil
        ids={IDS}
        progression={sauvegarde.progression}
        partieEnCours={Object.keys(sauvegarde.enCours).some((cle) => IDS.includes(cle))}
        belmont={{ faites: IDS_BELMONT.filter((id) => sauvegarde.progression.terminees[id]).length, total: IDS_BELMONT.length }}
        surUnivers={() => aller({ nom: 'univers' })}
        defiReussi={!!sauvegarde.defis[aujourdhui]}
        surJouer={() => aller({ nom: 'jeu', id: grilleAJouer(IDS, sauvegarde.progression) })}
        surDefi={() => aller({ nom: 'defi' })}
        surParcours={() => aller({ nom: 'parcours' })}
        surStats={() => aller({ nom: 'stats' })}
        surClassement={() => aller({ nom: 'classement' })}
        surCollection={() => aller({ nom: 'collection' })}
        surReglages={() => setReglagesOuverts(true)}
      />
    );
  }

  return (
    <div className="app">
      {contenu}
      {reglagesOuverts && (
        <Reglages
          reglages={sauvegarde.reglages}
          surChange={(reglages) => setSauvegarde((s) => ({ ...s, reglages }))}
          surReinitialiser={() => {
            const vide = sauvegardeVide();
            setSauvegarde((s) => ({ ...vide, reglages: s.reglages, stats: enregistrerJour(vide.stats, aujourdhui) }));
            aller({ nom: 'accueil' });
            setReglagesOuverts(false);
          }}
          surFermer={() => setReglagesOuverts(false)}
        />
      )}
    </div>
  );
}
