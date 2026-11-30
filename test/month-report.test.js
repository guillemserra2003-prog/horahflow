import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const g = {}; new Function('window', fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8'))(g);
const E = g.HFEngine;
const nf = (d, amt) => ({ from: 'Netflix <info@account.netflix.com>', subject: 'Tu recibo de Netflix', date: d, body: `Plan Estándar. Total: ${amt} €. Suscripción mensual.` });
const ali = (d, amt, n) => ({ from: 'AliExpress <transaction@notice.aliexpress.com>', subject: `Pedido ${n}: pago confirmado`, date: d, body: `Número de pedido: ${n}. Total: €${amt}` });

test('informe mensual: total, suscripciones vs compras, % frente al mes anterior y categorías', () => {
  const mails = [nf('2026-09-05T10:00:00Z', '13,99'), nf('2026-10-05T10:00:00Z', '13,99'), nf('2026-11-05T10:00:00Z', '13,99'),
    ali('2026-10-10T10:00:00Z', '20,00', '1111111111'), ali('2026-11-12T10:00:00Z', '30,00', '2222222222'), ali('2026-11-20T10:00:00Z', '16,01', '3333333333')]
    .map((m, i) => ({ ...m, id: 'x' + i }));
  const now = new Date('2026-12-02T10:00:00');
  const a = E.analyze(mails, { manual: [{ id: 'c', name: 'Préstamo coche', amount: 100, cycle: 'monthly', date: '2026-10-15T12:00:00', cat: 'deudas' }] }, now);
  const r = E.monthReport(a, 2026, 10, now); // noviembre, mes cerrado
  assert.equal(r.partial, false);
  assert.equal(r.total, 160); assert.equal(r.subs, 113.99); assert.equal(r.one, 46.01);
  assert.equal(r.prev.total, 133.99);
  assert.equal(r.delta, 19);
  assert.equal(r.subsShare + r.oneShare, 100);
  assert.ok(r.cats.find(c => c.key === 'deudas').amount === 100);
  assert.equal(r.top[0].merchant, 'Préstamo coche');
  // Mes en curso: se compara con los mismos días del mes anterior
  const d = E.monthReport(a, 2026, 11, now);
  assert.equal(d.partial, true); assert.equal(d.day, 2);
});
