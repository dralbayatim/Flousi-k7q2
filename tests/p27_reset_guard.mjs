// f1-v4.16: مستويات التصفير الأربعة و«من أين جاء الباقي؟» (بيانات تجريبية فقط، لا بيانات حقيقية)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, txt, errs, close } = await open(DIR, PORT);
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); });
const ready = () => page.waitForFunction(() => typeof S !== 'undefined' && S && document.querySelector('#nav button'), null, { timeout: 15000 });
// يشغّل مستوى تصفير من الواجهة نفسها: نسخة (محاكاة)، اختيار المستوى، كلمة «صفّر»، الزر
const reset = async (k, keep = true) => {
  await ev(([k, keep]) => { RESET.bak = 1; S.x.backup = { t: Date.now() }; go('more', 'reset', { k, keep }); }, [k, keep]); await W(300);
  await page.fill('input[aria-label="كلمة التأكيد"]', 'صفّر'); const nav = k === 'ana' ? null : page.waitForEvent('load', { timeout: 15000 });
  await ev(() => document.querySelector('button.badbtn').click()); if (nav) { await nav; await ready(); await W(600); await clr(); } else await W(500); };
try {
  const A = await seed(ev); await clr();
  // ---- «من أين جاء الباقي؟» ----
  const guard = async (amount, pick) => { const p = ev(([c, a]) => new Promise(res => { window.__g = expenseGuard(c, a, L.today(), (pre, amt) => { res({ amt, pre: !!pre }); return act(() => { if (pre) pre(); L.expense(S, { date: L.today(), acct: c, cat: 'c_food', amount: amt }); }); }); window.__g.then(r => { if (r === null) res(null); }); }), [A.c, amount]);
    await W(300); await pick(); return p; };
  const cash0 = await ev(c => E.bal(S, c), A.c), big = cash0 + 100000;
  ok(await ev(() => !!document.getElementById('shortpanel')) === false, 'لا لوحة قبل الطلب');
  let r = await guard(big, async () => { ok(await ev(() => (document.getElementById('shortpanel') || {}).textContent.includes('الناقص 100,000')), 'اللوحة تذكر الناقص'); await page.click('#shortpanel button:has-text("من حساب آخر")'); await W(150); await page.click('#shortpanel button:has-text("حوّل وسجّل")'); });
  await W(400); ok(r && r.pre && r.amt === big, 'من حساب آخر: تحويل ثم المصروف كاملاً', r); eq(await ev(c => E.bal(S, c), A.c), 0, 'الحساب صفر بعد التغطية');
  r = await guard(50000, async () => { await page.click('#shortpanel button:has-text("اقترضته")'); await W(150); await page.fill('#shortpanel input', 'سعد'); await page.click('#shortpanel button:has-text("سجّل الدين والمصروف")'); });
  await W(400); ok(r && r.pre, 'اقترضته'); ok(await ev(() => L.debts(S).some(d => d.person === 'سعد' && d.remaining === 50000 && d.dir === 'borrowed')), 'سُجّل دين 50,000 على «سعد»');
  await ev(c => act(() => L.income(S, { date: L.today(), acct: c, src: 'inc_other', amount: 30000 })), A.c);
  r = await guard(80000, async () => { await page.click('#shortpanel button:has-text("أخفّض المصروف")'); });
  await W(400); ok(r && r.amt === 30000 && !r.pre, 'تخفيض المصروف إلى المتاح', r);
  r = await guard(20000, async () => { await page.click('#shortpanel button:has-text("نسيت تسجيل دخل")'); await W(150); await page.click('#shortpanel button:has-text("سجّل الدخل والمصروف")'); });
  await W(400); ok(r && r.pre && r.amt === 20000, 'دخل نسيت تسجيله');
  const n0 = await ev(() => S.tx.length); r = await guard(999999, async () => { await page.click('#shortpanel button.x, #shortpanel [aria-label="إغلاق"]').catch(async () => { await ev(() => document.getElementById('shortpanel')._close('x')); }); });
  await W(400); eq(r, null, '✕ يلغي'); eq(await ev(() => S.tx.length), n0, '✕ لا يحفظ شيئاً');
  ok(await ev(() => E.identity(E.snap(S)) && L.integrity(S, L.today()).length === 0), 'الهوية والسلامة بعد اللوحة');
  // ---- التصفير 1: حذف التحليلات ----
  await ev(() => act(() => { S.x.snaps = { '2026-09': { k: 1 } }; })); const tx1 = await ev(() => S.tx.length), nw1 = await ev(() => E.snap(S).nw);
  await reset('ana'); eq(await ev(() => Object.keys(S.x.snaps || {}).length <= 1 && !(S.x.snaps || {})['2026-09']), true, 'حُذفت التحليلات'); eq(await ev(() => S.tx.length), tx1, 'العمليات كما هي'); eq(await ev(() => E.snap(S).nw), nw1, 'صافي الثروة كما هو');
  // ---- التصفير 2: حذف السجل ----
  const bal = () => ev(() => Object.fromEntries(Object.values(S.acc).filter(a => a.kind === 'asset' || a.kind === 'liab').map(a => [a.id, E.bal(S, a.id)])));
  const b0 = await bal(), s0 = await ev(() => E.snap(S)), p0 = await ev(() => Object.keys(S.pieces).length);
  await reset('log'); const b1 = await bal(), s1 = await ev(() => E.snap(S));
  ok(JSON.stringify(b0) === JSON.stringify(b1), 'حذف السجل: الأرصدة كما هي'); eq(s1.nw, s0.nw, 'صافي الثروة كما هو'); eq(s1.nwc, s0.nwc, 'وبالتكلفة كما هو');
  ok(await ev(() => S.tx.length) < tx1, 'قلّت العمليات'); eq(await ev(() => Object.keys(S.pieces).length), p0, 'قطع الذهب باقية'); ok(await ev(() => L.integrity(S, L.today()).length === 0), 'السلامة بعد حذف السجل');
  ok(await ev(() => !!(JSON.parse(localStorage.getItem('flousi-ac') || 'null') === null)), 'مسح حالة التنبيهات المؤقتة');
  // ---- التصفير 3: تصفير الأرقام ----
  const names0 = await ev(() => Object.values(S.acc).filter(a => a.type && !a.debt).map(a => a.name).sort().join('|')), goals0 = await ev(() => S.x.goalsDef.length), rates0 = await ev(() => S.x.rates.length), rec0 = await ev(() => S.x.recur.length);
  await reset('num');
  eq(await ev(() => S.tx.length), 0, 'لا عمليات'); eq(await ev(() => E.snap(S).nw), 0, 'صافي الثروة صفر'); eq(await ev(() => S.x.openDate || null), null, 'الرصيد الافتتاحي يُفتح من جديد');
  eq(await ev(() => Object.values(S.acc).filter(a => a.type && !a.debt).map(a => a.name).sort().join('|')), names0, 'الحسابات بأسمائها باقية');
  eq(await ev(() => S.x.goalsDef.length), goals0, 'الأهداف باقية'); eq(await ev(() => S.x.rates.length), rates0, 'الأسعار باقية'); eq(await ev(() => S.x.recur.length), rec0, 'المتكررات باقية');
  eq(await ev(() => S.x.debts.length + Object.keys(S.pieces).length), 0, 'لا ديون ولا قطع ذهب');
  // ---- التصفير 4: البدء من جديد (مع إبقاء الإعدادات) ----
  await ev(() => act(() => { S.x.set.hideNw = false; })); await reset('all', true);
  eq(await ev(() => Object.values(S.acc).filter(a => a.type).length), 0, 'لا حسابات'); eq(await ev(() => S.x.rates.length + S.x.prices.length + S.x.goalsDef.length), 0, 'لا أسعار ولا أهداف');
  eq(await ev(() => S.x.set.hideNw), false, 'الإعدادات باقية (أبقِ إعداداتي)');
  await reset('all', false); eq(await ev(() => S.x.set.hideNw), true, 'بلا إبقاء: الإعدادات الافتراضية');
  // ---- لا تصفير دون نسخة أو كلمة ----
  await ev(() => { RESET.bak = 0; S.x.backup = null; go('more', 'reset', { k: 'num' }); }); await W(300); ok(await ev(() => document.querySelector('button.badbtn').disabled), 'الزر معطّل قبل النسخة');
} catch (e) { ok(false, 'CRASH ' + e.message.slice(0, 300)); }
ok(!errs.length, 'no JS errors', errs.slice(0, 3));
await close(); process.exit(done() ? 1 : 0);
