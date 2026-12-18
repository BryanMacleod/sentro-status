// Historique present mais illisible : la verification echoue au lieu de
// repartir d'un historique vide (16 dec. 2026). node --test tests/*.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dossier = await mkdtemp(join(tmpdir(), 'sentro-status-lecture-'));
process.env.DONNEES_DIR = dossier;
process.env.SIMULATION = '1';
process.env.SENTRO_URL = 'http://127.0.0.1:9';
const { executer, COMPOSANTS } = await import('../verifier/verifier.mjs');
after(() => rm(dossier, { recursive: true, force: true }));

test('historique.json illisible : erreur, et le fichier reste tel quel', async () => {
  await writeFile(join(dossier, 'historique.json'), '{"jours":{"2026-10-11"');
  const ok = Object.fromEntries(COMPOSANTS.map(c => [c.id, { statut: 'operationnel' }]));
  console.log = () => {};
  await assert.rejects(() => executer(ok));
  assert.equal(await readFile(join(dossier, 'historique.json'), 'utf8'), '{"jours":{"2026-10-11"');
});
