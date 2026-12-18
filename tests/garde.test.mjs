// Essais de la garde de publication de l'historique : node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refusPublication, JOURS_GARDES } from '../verifier/garde.mjs';

const c = (n) => ({ portail: { operationnel: n, degrade: 0, panne: 0, inconnu: 0 } });
const jours = (debut, n, valeur = 288) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const d = new Date(Date.UTC(2026, 9, debut + i)).toISOString().slice(0, 10);
  return [d, c(valeur)];
}));

test('premier depart : rien avant, publication permise', () => {
  assert.equal(refusPublication(null, { jours: jours(11, 1, 1) }), null);
  assert.equal(refusPublication({ jours: {} }, { jours: jours(11, 1, 1) }), null);
});

test('historique vide publie par-dessus 66 jours : refuse (16 dec. 2026)', () => {
  const avant = { jours: jours(11, 66) };
  assert.match(refusPublication(avant, { jours: {} }), /vide/);
  assert.match(refusPublication(avant, { jours: { '2026-12-15': c(1) } }), /disparaitrait/);
});

test('verification normale : une mesure de plus, permise', () => {
  const avant = { jours: jours(11, 66) };
  const apres = { jours: { ...jours(11, 66), '2026-12-16': c(1) } };
  apres.jours['2026-10-11'] = c(289);
  assert.equal(refusPublication(avant, apres), null);
});

test('compteur qui recule : refuse', () => {
  const avant = { jours: jours(11, 3) };
  const apres = { jours: { ...jours(11, 3) } };
  apres.jours['2026-10-12'] = c(10);
  assert.match(refusPublication(avant, apres), /reculerait/);
});

test('90 jours pleins : la plus vieille journee peut sortir par le bas', () => {
  const avant = { jours: jours(1, JOURS_GARDES) };
  const apres = { jours: { ...jours(2, JOURS_GARDES - 1), [new Date(Date.UTC(2026, 9, 1 + JOURS_GARDES)).toISOString().slice(0, 10)]: c(1) } };
  assert.equal(refusPublication(avant, apres), null);
});
