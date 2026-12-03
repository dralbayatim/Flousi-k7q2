// f1-v5 — التدقيق الثاني للحسابات: سيناريوهات عشوائية (بذرة ثابتة) تخلط كل العمليات الجديدة والقديمة، ثم تتحقق من ثوابت لا تتغير:
// (1) الهوية الدفترية  (2) جسر صافي الثروة لكل شهر  (3) فحص السلامة  (4) السيولة = مجموع أرصدة حسابات السيولة  (5) المتاح = السيولة − المخصص − المستحق
// (6) الجمعية بعد اكتمالها: الصافي صفر  (7) التخصيص لا يغيّر الثروة  (8) فشل أي عملية لا يترك أثراً
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const R = process.argv[2] || '/home/claude/repo', RUNS = +(process.argv[3] || 40);
global.FE = require(R + '/engine.js'); global.FL = require(R + '/logic.js'); global.FB = { status: () => ({ level: 'ok' }) }; global.FPL = require(R + '/plan.js');
const E = FE, L = FL, P = FPL; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; if (fail < 25) console.log('✗', m); } };
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
for (let run = 0; run < RUNS; run++) {
  let today = '2026-06-01'; L.today = () => today;
  const S = L.init(E.create()); L.setRate(S, '2026-06-01', 15000000); L.setPrices(S, '2026-06-01', { G: 300000, S: 3500 });
  L.opening(S, '2026-06-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: ri(1, 30) * 1000000 }, { name: 'فيزا', type: 'visa', cur: 'IQD', amount: ri(0, 10) * 500000 }]);
  const acc = ['نقد', 'فيزا'].map(n => Object.values(S.acc).find(a => a.name === n).id);
  const inc = P.incNew(S, { name: 'راتب', amount: ri(10, 40) * 100000, acct: pick(acc), day: ri(1, 28), salary: true });
  const n = ri(3, 12), me = ri(0, n - 1), mem = Array.from({ length: n }, (_, i) => ({ name: 'م' + i, sh: i === me ? pick([1, 0.5, 2]) : 1, ...(i === me ? { partner: 'ش' } : {}) }));
  const jam = P.jamNew2(S, { name: 'جمعية', s: ri(1, 10) * 50000, members: mem, me, start: '2026-06', pre: [] });
  const g = [P.goalNew2(S, { t: 'open', name: 'مفتوح', monthly: ri(1, 5) * 50000 }), P.goalNew2(S, { t: 'target', name: 'هدف', purpose: 'سيارة', target: ri(5, 50) * 100000, months: ri(3, 18) })];
  const q = P.instNew(S, { name: 'قسط', place: 'محل', kind: pick(['m', 'y']), amount: ri(1, 8) * 25000, n: pick([null, ri(2, 12)]), start: '2026-06-' + String(ri(1, 28)).padStart(2, '0'), pre: [] });
  for (let m = 0; m < 30; m++) { const k = P.mAdd('2026-06', m);
    for (let d of [2, 9, 16, 23]) { today = k + '-' + String(d).padStart(2, '0'); const op = rnd(), snap0 = JSON.stringify([S.tx.length, S.goals.length, S.x]);
      const nw0 = L.panel(S, today).nw;
      try {
        if (op < 0.35) L.expense(S, { date: today, acct: pick(acc), cat: pick(['c_food', 'c_bills', 'c_trans']), amount: ri(1, 40) * 5000 });
        else if (op < 0.45) L.transfer(S, { date: today, from: acc[0], to: acc[1], amount: ri(1, 20) * 10000 });
        else if (op < 0.6) { const V = P.incView(S, today).find(x => x.id === inc); if (!V.got && !S.x.round) { P.roundStart(S, { inc, amount: S.x.incs[0].amount, date: today, acct: S.x.incs[0].acct }); const pl = P.roundPlan(S, today);
            const sur = Math.max(0, pl.surplus), al = pl.closeNeed && sur > 0 ? { [pick(g)]: Math.floor(sur * rnd() / 1000) * 1000 } : {};
            const before = L.panel(S, today).nw, liq0 = E.snap(S).liq;
            P.roundCommit(S, { recon: rnd() < 0.3 ? { [acc[0]]: { counted: Math.max(0, E.bal(S, acc[0]) - ri(0, 5) * 1000), how: pick(['khurda', 'exp']) } } : {}, close: { alloc: al }, items: Object.fromEntries(pl.items.map(x => [x.key, { do: rnd() < 0.8 ? 'pay' : 'skip' }])) });
            ok(S.x.round === null, 'run ' + run + ': انتهت الجولة'); } }
        else if (op < 0.7) { const I = P.jamInfo(S, S.x.jams[0], today); if (I.owe.length) P.jamPay2(S, { id: jam, slot: I.owe[0].i, acct: pick(acc), date: today }); else if (I.recvNow) P.jamRecv2(S, { id: jam, slot: I.cur.i, acct: pick(acc), date: today }); }
        else if (op < 0.78) { const I = P.instInfo(S, S.x.insts[0], today); if (I.owe.length) P.instPay(S, { id: q, m: I.owe[0], acct: pick(acc), date: today }); }
        else if (op < 0.86) { const gi = pick(g), a = ri(1, 10) * 10000; L.goalMove(S, { id: gi, amount: a, date: today }); ok(L.panel(S, today).nw === nw0, 'run ' + run + ': التخصيص لا يغيّر الثروة'); }
        else if (op < 0.9) { const gi = pick(g), have = P.gAlloc(S, gi); if (have > 0) L.goalMove(S, { id: gi, amount: Math.min(have, ri(1, 5) * 10000), release: true, date: today }); }
        else if (op < 0.95) L.expense(S, { date: today, acct: acc[0], cat: 'c_food', amount: 999999999999 }); // كبير جداً: قد يجعل الرصيد سالباً (مسموح)
        else { const j = S.x.jams[0]; P.jamEdit2(S, jam, { s: j.s + pick([-1, 1]) * 10000 > 0 ? j.s + pick([-1, 1]) * 10000 : j.s }); }
      } catch (e) { ok(JSON.stringify([S.tx.length, S.goals.length, S.x]) === snap0 || /الرصيد|أقل|غير/.test(e.message), 'run ' + run + ': فشل بلا أثر: ' + e.message); }
      const s = E.snap(S), liqSum = Object.values(S.acc).filter(a => a.kind === 'asset' && a.liquid).reduce((t, a) => t + (a.cur === 'USD' ? E.usdToIqd(E.bal(S, a.id), S.rate) : E.bal(S, a.id)), 0);
      ok(E.identity(s), 'run ' + run + ' ' + today + ': الهوية'); ok(s.liq === liqSum, 'run ' + run + ': السيولة = مجموع الحسابات');
      const A = P.avail(S, today); ok(A.avail === s.liq - S.goals.reduce((t, x) => t + x.amount, 0) - P.dueSum(S, today), 'run ' + run + ': المتاح للصرف'); } }
  today = '2028-12-28'; for (let k = '2026-06'; k <= '2028-12'; k = P.mAdd(k, 1)) ok(L.monthReport(S, k).bridgeOk, 'run ' + run + ': جسر ' + k); const bad = L.integrity(S, today); ok(!bad.length, 'run ' + run + ': السلامة ' + bad.slice(0, 3).join(' | '));
  // الجمعية: بعد سداد كل الأشهر والاستلام، الصافي (مصروف الجمعية − قبضها) صفر
  const I = P.jamInfo(S, S.x.jams[0], today); I.owe.forEach(x => P.jamPay2(S, { id: jam, slot: x.i, acct: acc[0], date: today })); const I2 = P.jamInfo(S, S.x.jams[0], today);
  I2.mine.filter(x => !x.done).forEach(x => P.jamRecv2(S, { id: jam, slot: x.i, acct: acc[0], date: today }));
  const flow = S.post.filter(p => !S.tx[p.tx - 1].voided && !S.tx[p.tx - 1].reverses && (p.a === 'c_jam' || p.a === 'inc_jam')).reduce((t, p) => t + p.iqd, 0); ok(flow === 0, 'run ' + run + ': الجمعية صافيها صفر (' + flow + ')');
}
console.log('PASS', pass, ' FAIL', fail); process.exit(fail ? 1 : 0);
