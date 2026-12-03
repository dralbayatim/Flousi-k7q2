// f1-v5: الترقية من f1-v4.17 المنشور: بيانات حقيقية الشكل (راتب متكرر، مصروف متكرر، ادفع لنفسك أولاً، هدف، جمعية قديمة، دين، ذهب)
// تُحفظ بالإصدار القديم، ثم تُفتح بالإصدار الجديد: لا يضيع رقم، والأرصدة وصافي الثروة كما هي، والترحيل صحيح، والسلامة سليمة.
import { open, seed, T as TT } from './lib.mjs';
const [OLD, NEW, PORT] = [process.argv[2] || '/home/claude/backup/f1-v4.17-orig', process.argv[3] || '/home/claude/repo', +(process.argv[4] || 9700)];
const t = TT(), { ok, eq } = t;
const A = await open(OLD, PORT, { time: '2026-12-03T12:00:00+03:00' });
const before = await A.ev(async () => { await act(() => { S.x.set.featDone = true; L.setRate(S, '2026-08-01', 15000000); L.setPrices(S, '2026-08-01', { G: 300000, S: 3500 });
    L.opening(S, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 3000000 }, { name: 'فيزا', type: 'visa', cur: 'IQD', amount: 1500000 }]); });
  const c = Object.values(S.acc).find(a => a.name === 'نقد').id;
  await act(() => { L.recurNew(S, { kind: 'income', name: 'راتب المستشفى', amount: 2000000, acct: c, src: 'inc_salary', day: 5, remind: 0, salary: true }); L.recurNew(S, { kind: 'expense', name: 'إنترنت', amount: 30000, acct: c, cat: 'c_comm', day: 10, remind: 0 });
    L.recurConfirm(S, { id: S.x.recur[0].id, date: '2026-11-05' }); L.recurConfirm(S, { id: S.x.recur[1].id, date: '2026-11-10' }); S.x.set.pyf = { mode: 'pct', pct: 10, to: c };
    const g = L.goalNew(S, { name: 'طوارئ', target: 6000000, targetDate: '2027-12-01', priority: 1, kind: 'long' }); L.goalMove(S, { id: g, amount: 500000, date: '2026-11-06' });
    const j = L.jamNew(S, { name: 'جمعية قديمة', N: 5, s: 100000, turn: 3, start: '2026-10-01' }); L.jamPay(S, { id: j, from: c, date: '2026-10-02' }); L.jamPay(S, { id: j, from: c, date: '2026-11-02' });
    L.debtNew(S, { date: '2026-10-01', dir: 'lent', person: 'علي', amount: 200000, acct: c });
    L.buyPiece(S, { date: '2026-09-05', metal: 'G', karat: 21, mg: 10000, from: c, paid: 1700000, form: 'jewelry', label: 'سوار', price: 300000, rate: 15000000 }); });
  return { dump: FStore.dump(S), nw: L.panel(S).nw, snap: E.snap(S), bal: Object.fromEntries(Object.keys(S.acc).map(k => [k, E.bal(S, k)])), n: S.tx.length, ver: VER }; });
await A.close(); eq(before.ver, 'f1-v4.17', 'البيانات من الإصدار المنشور');
const B = await open(NEW, PORT + 1, { time: '2026-12-03T12:00:00+03:00' });
await B.ev(async d => { await FStore.replaceAll(BE, d); }, before.dump); await B.boot(); await B.W(500);
const after = await B.ev(() => ({ nw: L.panel(S).nw, snap: E.snap(S), bal: Object.fromEntries(Object.keys(S.acc).map(k => [k, E.bal(S, k)])), n: S.tx.length, ver: VER, incs: S.x.incs, insts: S.x.insts, recur: S.x.recur, goals: S.x.goalsDef, integ: L.integrity(S), jams: S.x.jams.length, ok: E.identity(E.snap(S)) }));
eq(after.ver, 'f1-v5.1', 'يعمل بالإصدار الجديد'); eq(after.n, before.n, 'كل العمليات باقية'); eq(after.nw, before.nw, 'صافي الثروة كما هو'); eq(after.snap.liq, before.snap.liq, 'السيولة كما هي'); eq(after.snap.avail, before.snap.avail, 'السيولة بعد الادخار كما هي');
ok(Object.keys(before.bal).every(k => before.bal[k] === after.bal[k]), 'كل رصيد كما هو'); ok(after.ok && !after.integ.length, 'الهوية والسلامة', after.integ);
eq(after.incs.length, 1, 'الراتب صار بطاقة دخل ثابت'); eq(after.incs[0].last, '2026-11', 'آخر استلام نوفمبر'); eq(after.insts.length, 1, 'المصروف المتكرر صار قسطاً مفتوحاً'); eq(after.recur.length, 0, 'لا متكررات قديمة');
ok(after.goals.some(g => g.t === 'open' && g.name === 'ادفع لنفسك أولاً' && g.monthly === 200000), 'ادفع لنفسك أولاً صار ادخاراً مفتوحاً (10%)'); ok(after.goals.some(g => g.t === 'target' && g.name === 'طوارئ'), 'الهدف القديم بمبلغ وتاريخ');
eq(after.jams, 1, 'الجمعية القديمة باقية');
// الشاشات تعمل على البيانات المرحَّلة
for (const [tb, sb] of [['home'], ['accts'], ['accts', 'save'], ['accts', 'insts'], ['ops', null], ['insights'], ['insights', 'tm'], ['insights', 'advisor'], ['more', 'jams']]) { await B.ev(([a, b]) => go(a, b || null, {}), [tb, sb]); await B.W(200); ok(!(await B.txt()).includes('تعذّر عرض'), 'الشاشة ' + tb + '/' + (sb || '')); }
// الترحيل محفوظ (لا يتكرر بعد إعادة الفتح)
await B.boot(); await B.W(400); const again = await B.ev(() => [S.x.incs.length, S.x.insts.length, S.x.goalsDef.length, S.tx.length]); eq(JSON.stringify(again), JSON.stringify([1, 1, after.goals.length, before.n]), 'بعد إعادة الفتح لا تكرار');
ok(!B.errs.length, 'لا أخطاء', B.errs); await B.close(); process.exit(t.done() ? 1 : 0);
