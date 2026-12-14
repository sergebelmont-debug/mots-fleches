import { expect, test, type Page } from '@playwright/test';
import { attendreJeu, bouton, grille, resoudre, surveiller, victoire } from './aide';

const g1 = grille('001');

/** Joue la grille 1 jusqu'à l'écran de victoire. */
async function terminerGrille1(page: Page) {
  await page.goto('/');
  await bouton(page, 'Jouer').click();
  await attendreJeu(page);
  await resoudre(page, g1);
  await expect(victoire(page)).toBeVisible();
  await expect(victoire(page)).toContainText('Partagez votre résultat sur Facebook');
  // Les deux images sont préparées dès l'affichage de la victoire.
  await expect(page.locator('.bouton-facebook[data-pret="oui"]')).toHaveCount(2);
}

test('téléphone : publication et story partagent une image du résultat aux bons formats', async ({ page }) => {
  const erreurs = surveiller(page);
  // Faux menu de partage du téléphone : on garde ce qui lui est envoyé.
  await page.addInitScript(() => {
    const w = window as unknown as { partages: { nom: string; type: string; l: number; h: number; texte: string }[] };
    w.partages = [];
    Object.defineProperty(navigator, 'canShare', { value: (d: ShareData) => !!d.files?.length, configurable: true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        const f = d.files![0];
        const img = await createImageBitmap(f);
        w.partages.push({ nom: f.name, type: f.type, l: img.width, h: img.height, texte: d.text ?? '' });
      },
    });
  });
  await terminerGrille1(page);

  await bouton(page, 'Publication').click();
  await expect(victoire(page)).toContainText('Merci pour le partage');
  await bouton(page, 'Story').click();
  const lire = () => page.evaluate(() => (window as unknown as { partages: unknown[] }).partages);
  await expect.poll(async () => (await lire()).length).toBe(2);
  expect(await lire()).toEqual([
    { nom: 'mots-fleches-post.jpg', type: 'image/jpeg', l: 1080, h: 1080, texte: expect.stringContaining(`« ${g1.titre} » terminé !`) },
    { nom: 'mots-fleches-story.jpg', type: 'image/jpeg', l: 1080, h: 1920, texte: expect.stringContaining('Niveau 1') },
  ]);
  expect(erreurs).toEqual([]);
});

test('ordinateur : l’image est enregistrée et Facebook s’ouvre avec l’adresse du jeu', async ({ page, context }) => {
  const erreurs = surveiller(page);
  await context.route('https://www.facebook.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>Facebook</p>' }));
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }));
  await terminerGrille1(page);

  const [telechargement, fenetre] = await Promise.all([page.waitForEvent('download'), page.waitForEvent('popup'), bouton(page, 'Publication').click()]);
  expect(telechargement.suggestedFilename()).toBe('mots-fleches-post.jpg');
  expect(fenetre.url()).toContain('https://www.facebook.com/sharer/sharer.php?u=');
  expect(decodeURIComponent(fenetre.url())).toContain('?src=partage');
  await expect(victoire(page)).toContainText('ajoutez-la à votre publication Facebook');

  // Story : l'image est enregistrée (les stories se publient depuis l'application du téléphone).
  const [story] = await Promise.all([page.waitForEvent('download'), bouton(page, 'Story').click()]);
  expect(story.suggestedFilename()).toBe('mots-fleches-story.jpg');
  await expect(victoire(page)).toContainText('publiez-la en story');
  expect(erreurs).toEqual([]);
});

test('la page annonce une image d’aperçu pour Facebook', async ({ page, request }) => {
  await page.goto('/');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe('https://sergebelmont.com/mots-fleches/partage.jpg');
  const r = await request.get('partage.jpg');
  expect(r.ok()).toBe(true);
  expect(r.headers()['content-type']).toContain('image/jpeg');
});
