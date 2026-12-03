// f1-v5: اختبارات المنطق الجديد (بلا متصفح): الترحيل، الدخل الثابت، إغلاق الشهر، الجمعيات، الأقساط، الأهداف، المتاح للصرف، بيع الأصول.
// كل سيناريو يتحقق من: الأرصدة المتوقعة بالأرقام، الهوية الدفترية، جسر صافي الثروة لكل شهر، وفحص السلامة.
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const R = process.argv[2] || '/home/claude/repo';
global.FE = require(R + '/engine.js'); global.FL = require(R + '/logic.js'); global.FB = { status: () => ({ level: 'ok' }) }; global.FPL = require(R + '/plan.js');
const E = FE, L = FL, P = FPL; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗', m); } };
const eq = (a, b, m) => ok(a === b, m + ' — متوقع ' + b + ' والناتج ' + a);
const throws = (f, m) => { try { f(); fail++; console.log('✗ لم يُرفض:', m); } catch (e) { pass++; } };
// تاريخ ثابت للاختبار
const T0 = '2026-12-03'; L.today = () => T0;
const fresh = () => { const S = L.init(E.create()); S.x.set.featDone = true; L.setRate(S, '2026-08-01', 15000000); L.setPrices(S, '2026-08-01', { G: 300000, S: 3500 }); return S; };
const id = (S, n) => Object.values(S.acc).find(a => a.name === n).id;
const sound = (S, tag) => { const bad = L.integrity(S, T0); ok(!bad.length, tag + ': سلامة ' + bad.join(' | ')); ok(E.identity(E.snap(S)), tag + ': الهوية'); };

// ---------- 1) الترحيل ----------
{ const S = L.init(E.create()); S.x.v5 = 0; delete S.x.v5; L.opening(S, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 1000000 }]); const c = id(S, 'نقد');
  S.x.recur = [{ id: 'r7', kind: 'income', name: 'راتب المستشفى', amount: 2000000, acct: c, src: 'inc_salary', day: 5, remind: 0, active: true, last: '2026-11', salary: true },
    { id: 'r8', kind: 'expense', name: 'إنترنت', amount: 35000, acct: c, cat: 'c_comm', day: 10, remind: 0, active: true, last: '2026-11', salary: false }];
  S.x.set.pyf = { mode: 'pct', pct: 10 }; delete S.x.v5; P.migrate(S);
  eq(S.x.incs.length, 1, 'ترحيل: مصدر ثابت'); eq(S.x.incs[0].amount, 2000000, 'ترحيل: المبلغ'); eq(S.x.incs[0].src, 'inc_salary', 'ترحيل: مصدر الدخل'); eq(S.x.incs[0].last, '2026-11', 'ترحيل: آخر شهر');
  eq(S.x.insts.length, 1, 'ترحيل: قسط مفتوح'); eq(S.x.insts[0].cat, 'c_comm', 'ترحيل: الفئة القديمة'); eq(S.x.recur.length, 0, 'ترحيل: المتكررات فارغة');
  const I = P.instInfo(S, S.x.insts[0], T0); ok(I.dueNow && I.owe.length === 1 && I.owe[0] === '2026-12', 'ترحيل: القسط مستحق ديسمبر فقط');
  const g = S.x.goalsDef.find(x => x.t === 'open'); ok(g && g.monthly === 200000, 'ترحيل: ادفع لنفسك أولاً = 10% من 2,000,000');
  const before = JSON.stringify(S.x); P.migrate(S); eq(JSON.stringify(S.x), before, 'ترحيل: لا يتكرر'); sound(S, 'ترحيل'); }

// ---------- 2) الجمعية: معادلة الاستلام ----------
{ const S = fresh(); L.opening(S, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 20000000 }]); const c = id(S, 'نقد');
  const mem = n => Array.from({ length: n }, (_, i) => ({ name: 'عضو ' + (i + 1), sh: 1 }));
  // سهم كامل، 10 أسماء، قسط 1,000,000، أنا السادس، البدء أكتوبر (أكتوبر ونوفمبر قبل التسجيل)
  const j1 = P.jamNew2(S, { name: 'جمعية الشباب', s: 1000000, members: mem(10), me: 5, start: '2026-10' }); const J = () => P.jamInfo(S, S.x.jams.find(x => x.id === j1), T0);
  eq(J().N, 10, 'جمعية: المدة 10'); eq(J().recv, 9000000, 'جمعية: سهم كامل يستلم 9,000,000'); eq(J().pay, 1000000, 'جمعية: القسط 1,000,000');
  eq(J().owe.length, 1, 'جمعية: المستحق ديسمبر فقط (ما قبله قبل التسجيل)'); eq(P.dueSum(S, T0), 1000000, 'جمعية: المستحق 1,000,000');
  const a0 = P.avail(S, T0); eq(a0.avail, 20000000 - 1000000, 'المتاح للصرف يطرح المستحق');
  P.jamPay2(S, { id: j1, slot: 2, acct: c, date: T0 }); eq(E.bal(S, c), 19000000, 'جمعية: الدفع من النقد'); eq(P.dueSum(S, T0), 0, 'جمعية: لا مستحق بعد الدفع');
  throws(() => P.jamPay2(S, { id: j1, slot: 2, acct: c, date: T0 }), 'جمعية: دفع مكرر'); throws(() => P.jamPay2(S, { id: j1, slot: 5, acct: c, date: T0 }), 'جمعية: دفع في شهري');
  throws(() => P.jamRecv2(S, { id: j1, slot: 3, acct: c, date: T0 }), 'جمعية: استلام في شهر غيري');
  // سهم كامل ثم نصف سهم ثم سهمان: الصافي على الدورة صفر
  for (const [sh, want] of [[1, 9000000], [0.5, 4500000], [2, 8000000]]) { const S2 = fresh(); L.opening(S2, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 50000000 }]); const c2 = id(S2, 'نقد');
    const m = mem(10); m[3] = { name: 'أنا', sh, ...(sh === 0.5 ? { partner: 'أخي' } : {}) }; if (sh === 2) m.pop(); // سهمان: 9 صفوف = 10 أشهر
    const jj = P.jamNew2(S2, { name: 'ج', s: 1000000, members: m, me: 3, start: '2026-12', pre: [] }), j = S2.x.jams.find(x => x.id === jj);
    eq(P.jamRecvAmt(j), want, 'جمعية: الاستلام بسهم ' + sh); let k = 0; const sl = P.jamSlots(j);
    sl.forEach(x => { const d = P.mAdd('2026-12', 0) + '-03'; if (x.mine) P.jamRecv2(S2, { id: jj, slot: x.i, acct: c2, date: '2026-12-03' }); else P.jamPay2(S2, { id: jj, slot: x.i, acct: c2, date: '2026-12-03' }); k++; });
    eq(E.bal(S2, c2), 50000000, 'جمعية: الصافي على الدورة صفر بسهم ' + sh); sound(S2, 'جمعية ' + sh); }
  // تعديل القسط يسري على كل الأشهر
  P.jamEdit2(S, j1, { s: 1200000 }); eq(E.bal(S, c), 20000000 - 1200000, 'جمعية: تعديل القسط يعيد تسجيل الدفعة'); eq(J().recv, 10800000, 'جمعية: الاستلام بعد التعديل');
  throws(() => P.jamEdit2(S, j1, { me: 2 }), 'جمعية: تعديل يجعل شهراً مدفوعاً شهري'); P.jamEdit2(S, j1, { name: 'جمعية الأصدقاء' }); eq(E.bal(S, c), 20000000 - 1200000, 'جمعية: تعديل الاسم لا يمس المبالغ');
  sound(S, 'جمعية'); }

// ---------- 3) الأقساط ----------
{ const S = fresh(); L.opening(S, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 5000000 }]); const c = id(S, 'نقد');
  const q1 = P.instNew(S, { name: 'ثلاجة', place: 'محل الأمين', kind: 'm', amount: 250000, n: 6, start: '2026-10-15' }); const Q = () => P.instInfo(S, S.x.insts.find(x => x.id === q1), T0);
  eq(Q().paidN, 2, 'قسط: أكتوبر ونوفمبر قبل التسجيل'); eq(Q().leftN, 4, 'قسط: يبقى 4'); eq(Q().oweSum, 250000, 'قسط: مستحق ديسمبر'); eq(Q().end, '2027-03', 'قسط: النهاية مارس');
  P.instPay(S, { id: q1, m: '2026-12', acct: c, date: T0 }); eq(E.bal(S, c), 4750000, 'قسط: الدفع'); eq(Q().leftSum, 750000, 'قسط: المتبقي'); throws(() => P.instPay(S, { id: q1, m: '2026-12', acct: c, date: T0 }), 'قسط: دفع مكرر');
  const q2 = P.instNew(S, { name: 'تأمين', place: 'شركة', kind: 'y', amount: 600000, n: null, start: '2027-01-10' }); const Q2 = P.instInfo(S, S.x.insts.find(x => x.id === q2), T0);
  eq(Q2.owe.length, 0, 'قسط سنوي: لا مستحق قبل موعده'); eq(Q2.next, '2027-01', 'قسط سنوي: الموعد'); eq(P.instInfo(S, S.x.insts.find(x => x.id === q2), '2028-01-11').owe.length, 2, 'قسط سنوي: يناير 2027 و2028');
  P.instPay(S, { id: q1, m: '2027-01', acct: c, date: T0 }); throws(() => P.instPay(S, { id: q1, m: '2027-01', acct: c, date: T0 }), 'قسط: دفع مسبق مكرر');
  const u = L.addAccount(S, { name: 'دولار', type: 'asset_cash', cur: 'USD' }); throws(() => P.instPay(S, { id: q1, m: '2027-02', acct: u, date: T0 }), 'قسط: لا يُدفع من حساب دولار');
  sound(S, 'أقساط'); }

// ---------- 4) الأهداف ----------
{ const S = fresh(); L.opening(S, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 3000000 }]); const c = id(S, 'نقد');
  const g1 = P.goalNew2(S, { t: 'open', name: 'ادخار مفتوح', monthly: 150000 }), g2 = P.goalNew2(S, { t: 'target', name: 'سيارة', purpose: 'سيارة', target: 1200000, months: 12 }), g3 = P.goalNew2(S, { t: 'gold', name: 'ذهب شهري', mode: 'p', val: 500000, every: 1 });
  const G = () => P.goalsAll(S, T0); eq(G().find(g => g.id === g2).monthly, 100000, 'هدف: 1,200,000 على 12 شهراً = 100,000');
  L.goalMove(S, { id: g2, amount: 40000, date: T0 }); eq(G().find(g => g.id === g2).monthly, 100000, 'هدف: القسط الشهري ثابت خلال الشهر');
  const nw0 = L.panel(S).nw; L.goalMove(S, { id: g1, amount: 150000, date: T0 }); eq(L.panel(S).nw, nw0, 'هدف: التخصيص لا يغيّر الثروة'); eq(P.avail(S, T0).avail, 3000000 - 190000, 'هدف: المتاح يطرح المخصص');
  const gp = P.goldPlan(S.x.goalsDef.find(g => g.id === g3), T0); ok(gp.now && !gp.now.buy, 'ذهب دوري: مستحق هذا الشهر');
  const pid = L.buyPiece(S, { date: T0, metal: 'G', karat: 21, mg: 3500, from: c, paid: 1000000, form: 'jewelry', label: 'خاتم' }); const tx = S.tx[S.tx.length - 1].id; P.goldLink(S, g3, '2026-12', tx);
  ok(P.goldPlan(S.x.goalsDef.find(g => g.id === g3), T0).now.buy, 'ذهب دوري: اشتريت'); eq(E.bal(S, c), 2000000, 'ذهب دوري: المبلغ الفعلي من السيولة (1,000,000)');
  throws(() => P.goalDelete2(S, g1), 'هدف: لا يُحذف وفيه مبلغ'); L.goalMove(S, { id: g1, amount: 150000, release: true, date: T0 }); P.goalDelete2(S, g1); ok(S.x.goalsDef.find(g => g.id === g1).del, 'هدف: حذف بأرشفة لبقاء السجل');
  sound(S, 'أهداف'); }

// ---------- 5) الدخل الثابت وإغلاق الشهر ----------
{ const S = fresh(); L.opening(S, '2026-10-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 1000000 }, { name: 'فيزا', type: 'visa', cur: 'IQD', amount: 500000 }]); const c = id(S, 'نقد'), v = id(S, 'فيزا');
  L.expense(S, { date: '2026-11-20', acct: c, cat: 'c_food', amount: 300000 });
  const i1 = P.incNew(S, { name: 'راتب المستشفى', amount: 2000000, acct: v, day: 3, salary: true });
  const g1 = P.goalNew2(S, { t: 'open', name: 'طوارئ مفتوح', monthly: 100000 }), g2 = P.goalNew2(S, { t: 'target', name: 'أرض', purpose: 'أرض', target: 600000, months: 6 });
  const jm = [{ name: 'أ', sh: 1 }, { name: 'ب', sh: 1 }, { name: 'أنا', sh: 1 }, { name: 'د', sh: 1 }]; const j1 = P.jamNew2(S, { name: 'جمعية', s: 100000, members: jm, me: 2, start: '2026-12', pre: [] });
  const q1 = P.instNew(S, { name: 'غسالة', place: 'محل', kind: 'm', amount: 80000, n: 3, start: '2026-12-05', pre: [] });
  const V = P.incView(S, T0); ok(V[0].today && !V[0].got, 'دخل ثابت: اليوم موعده');
  P.roundStart(S, { inc: i1, amount: 2000000, date: T0, acct: v }); const pl = P.roundPlan(S, T0);
  ok(pl.closeNeed, 'إغلاق: نوفمبر يحتاج إغلاقاً'); eq(pl.surplus, 1200000, 'إغلاق: المتبقي قبل الراتب'); eq(pl.items.length, 4, 'إغلاق: هدفان + جمعية + قسط');
  eq(pl.items.find(x => x.k === 'goal' && x.id === g2).amount, 100000, 'إغلاق: قسط هدف الأرض');
  const nwBefore = L.panel(S).nw, txn = S.tx.length;
  const ch = { recon: { [c]: { counted: 690000, how: 'khurda' } }, close: { alloc: { [g2]: 200000 } }, items: Object.fromEntries(pl.items.map(x => [x.key, { do: x.k === 'inst' ? 'skip' : 'pay' }])) };
  throws(() => P.roundCommit(S, { ...ch, close: { alloc: { [g2]: 5000000 } } }), 'إغلاق: توزيع أكبر من المتبقي'); eq(S.tx.length, txn, 'إغلاق: الفشل لا يترك أثراً'); ok(!!S.x.round, 'إغلاق: الجولة باقية بعد الفشل');
  P.roundCommit(S, ch);
  eq(E.bal(S, c), 690000, 'إغلاق: المطابقة (خُردة 10,000)'); eq(E.bal(S, v), 500000 + 2000000 - 100000, 'إغلاق: الراتب ثم قسط الجمعية من حساب الراتب');
  eq(L.panel(S).nw, nwBefore - 10000 + 2000000 - 100000, 'إغلاق: الثروة = قبل − خُردة + راتب − قسط جمعية (التخصيص لا يغيّرها)');
  eq(P.goalsAll(S, T0).find(g => g.id === g2).allocated, 300000, 'إغلاق: الأرض 200,000 من الفائض + 100,000 قسطها'); eq(P.goalsAll(S, T0).find(g => g.id === g1).allocated, 100000, 'إغلاق: الطوارئ 100,000');
  ok(S.x.closed['2026-11'] && S.x.closed['2026-11'].alloc === 200000, 'إغلاق: نوفمبر مغلق'); eq(S.x.incs[0].last, '2026-12', 'إغلاق: استُلم ديسمبر'); eq(S.x.round, null, 'إغلاق: انتهت الجولة');
  eq(P.dueSum(S, T0), 80000, 'إغلاق: القسط المتخطّى يبقى مستحقاً'); eq(P.avail(S, T0).avail, 690000 + 2400000 - 400000 - 80000, 'إغلاق: المتاح = السيولة − الادخار − المستحق');
  throws(() => P.roundStart(S, { inc: i1, amount: 2000000, date: T0, acct: v }), 'إغلاق: لا استلام مرتين في الشهر');
  // جولة ثانية في الشهر القادم: نوفمبر لا يُغلق مرة أخرى، وديسمبر يُغلق
  const pl2 = (P.roundStart(S, { inc: i1, amount: 2000000, date: '2027-01-03', acct: v }), P.roundPlan(S, '2027-01-03')); ok(pl2.closeNeed && pl2.prev === '2026-12', 'إغلاق: الشهر التالي يغلق ديسمبر'); P.roundCancel(S);
  // التدقيق الثالث: بلا فائض لا يُوزَّع شيء حتى لو بقي توزيع قديم محفوظ
  { const S3 = fresh(); L.opening(S3, '2026-10-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 100000 }]); const c3 = id(S3, 'نقد'); L.expense(S3, { date: '2026-11-05', acct: c3, cat: 'c_food', amount: 300000 });
    const i3 = P.incNew(S3, { name: 'راتب', amount: 1000000, acct: c3, day: 3 }), g3 = P.goalNew2(S3, { t: 'open', name: 'م', monthly: 50000 }); P.roundStart(S3, { inc: i3, amount: 1000000, date: T0, acct: c3 });
    P.roundCommit(S3, { close: { alloc: { [g3]: 70000 } }, items: {} }); eq(P.gAlloc(S3, g3), 0, 'إغلاق: الشهر انتهى بنقص فلا توزيع'); eq(E.bal(S3, c3), 800000, 'إغلاق: الراتب يسدّ النقص'); sound(S3, 'نقص'); }
  sound(S, 'إغلاق الشهر');
  for (const k of ['2026-10', '2026-11', '2026-12']) ok(L.monthReport(S, k).bridgeOk, 'جسر صافي الثروة ' + k); }

// ---------- 6) الأصول: إضافة وبيع ----------
{ const S = fresh(); L.opening(S, '2026-08-01', [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', amount: 2000000 }]); const c = id(S, 'نقد');
  const car = P.assetNew(S, { name: 'كورولا', value: 30000000, date: T0, card: 'cars' }); eq(E.bal(S, car), 30000000, 'أصل: كان عندي'); ok(S.tx[S.tx.length - 1].date === '2026-08-01', 'أصل: بتاريخ البدء فلا يكسر الجسر');
  const land = P.assetNew(S, { name: 'قطعة', value: 1500000, date: T0, from: c }); eq(E.bal(S, c), 500000, 'أصل: اشتريته من السيولة'); const nw0 = L.panel(S).nw;
  L.setValuation(S, { acct: car, date: T0, value: 32000000 }); P.assetSell(S, { acct: car, to: c, proceeds: 31000000, date: T0 });
  eq(E.bal(S, car), 0, 'بيع: أُغلق الأصل'); eq(E.bal(S, c), 31500000, 'بيع: المبلغ في السيولة'); eq(L.panel(S).nw, nw0 + 1000000, 'بيع: الربح المحقق 1,000,000'); ok(S.acc[car].sold && S.acc[car].sold.value === 32000000, 'بيع: الأرشيف يحفظ آخر تقييم');
  sound(S, 'أصول'); for (const k of ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12']) ok(L.monthReport(S, k).bridgeOk, 'جسر ' + k); }
console.log('PASS', pass, ' FAIL', fail); process.exit(fail ? 1 : 0);
