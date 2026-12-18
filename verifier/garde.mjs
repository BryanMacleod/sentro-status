// Garde de publication de l'historique (status.groupesentro.ca).
//
// Le 16 decembre 2026 (00 h 20 UTC), la lecture de la branche « donnees » a
// echoue en silence : la verification est repartie d'un historique vide et
// l'a publie par-dessus 66 jours de mesures. Cette garde compare l'historique
// a publier avec celui qui a ete lu au debut de la verification et refuse la
// publication si une journee encore gardee (90 derniers jours) disparait ou
// si un compteur recule.
//
//   node verifier/garde.mjs <historique-avant.json> <historique-apres.json>
//
// Code de sortie 1 : publication refusee (la verification echoue, rien n'est
// ecrit sur la branche « donnees »).
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const JOURS_GARDES = 90;

const total = (compteurs) => Object.values(compteurs ?? {}).reduce((s, n) => s + (Number(n) || 0), 0);

/** Raison du refus, ou null si l'historique peut etre publie. */
export function refusPublication(avant, apres) {
  const joursAvant = Object.keys(avant?.jours ?? {});
  if (joursAvant.length === 0) return null;
  const joursApres = Object.keys(apres?.jours ?? {}).sort();
  if (joursApres.length === 0) return `historique vide a publier alors que ${joursAvant.length} jours etaient enregistres`;
  // Une journee peut sortir seulement par le bas, quand les 90 jours sont pleins.
  const premier = joursApres[0];
  const plein = joursApres.length >= JOURS_GARDES;
  for (const jour of joursAvant.sort()) {
    if (plein && jour < premier) continue;
    const a = avant.jours[jour];
    const b = apres.jours[jour];
    if (!b) return `la journee ${jour} disparaitrait de l'historique`;
    for (const [id, compteurs] of Object.entries(a)) {
      if (total(b[id]) < total(compteurs)) return `le compteur ${id} du ${jour} reculerait (${total(compteurs)} -> ${total(b[id])})`;
    }
  }
  return null;
}

async function lire(chemin) {
  try { return JSON.parse(await readFile(chemin, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [cheminAvant, cheminApres] = process.argv.slice(2);
  const avant = await lire(cheminAvant);
  const apres = await lire(cheminApres);
  const refus = refusPublication(avant, apres);
  if (refus) {
    console.error(`Publication refusee : ${refus}.`);
    process.exit(1);
  }
  console.log(`Historique verifie : ${Object.keys(apres?.jours ?? {}).length} jours.`);
}
