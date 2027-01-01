import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPost } from '../src/lib/guards.mjs';
import { buildLock, verifyPost } from '../src/lib/approval.mjs';
import { selectDue, pendingMarks } from '../src/lib/due.mjs';

const brand = {
  platforms: ['facebook', 'instagram'],
  rules: {
    maxCaptionLength: 2200, maxHashtags: 30,
    forbidden: [
      { pattern: 'masipets\\.com', platforms: ['facebook'], reason: 'no enlaces masipets.com en texto de Facebook (límite mensual)' },
      { pattern: '\\b(dona(r|ciones)?|yapea|plinea|transfiere)\\b', reason: 'no pedir dinero ni donaciones' },
    ],
  },
};
const ok = { id: 'ej-01', when: '2027-01-02T10:00:00-05:00', platforms: ['facebook', 'instagram'], image: 'assets/a.jpg', status: 'approved' };

test('guardias: texto válido pasa', () => assert.deepEqual(checkPost(ok, brand, 'Hola 🐾 #MASI'), []));
test('guardias: enlace masipets.com bloqueado solo en Facebook', () => {
  assert.equal(checkPost(ok, brand, 'entra a masipets.com').length, 1);
  assert.deepEqual(checkPost({ ...ok, platforms: ['instagram'] }, brand, 'entra a masipets.com'), []);
});
test('guardias: donaciones bloqueadas', () => assert.equal(checkPost(ok, brand, 'Dona hoy').length, 1));
test('guardias: imagen PNG rechazada y ruta con ..', () => {
  assert.ok(checkPost({ ...ok, image: 'assets/a.png' }, brand, 'x').length);
  assert.ok(checkPost({ ...ok, image: '../secreto.jpg' }, brand, 'x').length);
});
test('guardias: plataforma no permitida', () => assert.ok(checkPost({ ...ok, platforms: ['tiktok'] }, brand, 'x').length));

function repo() {
  const root = mkdtempSync(join(tmpdir(), 'sp-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'assets/a.jpg'), 'imagen-1');
  return root;
}
test('aprobación: cambiar la imagen o el texto invalida la huella', () => {
  const root = repo();
  const post = { ...ok, caption: 'texto original' };
  const lock = buildLock(root, { brand: 'x', posts: [post] });
  assert.equal(verifyPost(root, post, lock), null);
  assert.ok(verifyPost(root, { ...post, caption: 'texto cambiado' }, lock));
  writeFileSync(join(root, 'assets/a.jpg'), 'imagen-2');
  assert.ok(verifyPost(root, post, lock));
  assert.ok(verifyPost(root, { ...post, when: '2027-01-02T11:00:00-05:00' }, lock));
});
test('aprobación: sin entrada en el lock no se publica', () => assert.ok(verifyPost(repo(), ok, { posts: {} })));

test('vencidas: dentro de ventana, aprobadas y sin estado', () => {
  const now = Date.parse('2027-01-02T10:20:00-05:00');
  assert.equal(selectDue([ok], now, {}).length, 1);
  assert.equal(selectDue([{ ...ok, status: 'draft' }], now, {}).length, 0);
  assert.equal(selectDue([ok], Date.parse('2027-01-02T09:59:00-05:00'), {}).length, 0); // aún no
  assert.equal(selectDue([ok], Date.parse('2027-01-02T14:00:00-05:00'), {}).length, 0); // fuera de ventana
});
test('vencidas: no repite plataformas ya publicadas', () => {
  const now = Date.parse('2027-01-02T10:20:00-05:00');
  const r = selectDue([ok], now, { 'ej-01': { facebook: { status: 'published' } } });
  assert.deepEqual(r[0].platforms, ['instagram']);
});
test('pendientes: detecta intentos sin confirmar', () => assert.deepEqual(pendingMarks({ a: { instagram: { status: 'pending' } } }), ['a/instagram']));
