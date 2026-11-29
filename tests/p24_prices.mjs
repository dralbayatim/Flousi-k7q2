// f1-v4.16 البند C: ملء أسعار الذهب والفضة من نبض السوق (أول استعمال وبعد «البدء من جديد» فقط) + سعر الفضة في «هل أشتري؟» (بيانات تجريبية فقط)
import { open, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, errs, close } = await open(DIR, PORT);
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); });
try {
  // ---- أول استعمال: لا أسعار معتمدة ----
  await ev(async () => { await FN.load(true); }); const mk = await ev(() => ({ g: FN.ind('xau_usd'), s: FN.ind('xag_usd') }));
  ok(mk.g && mk.g.live === 'current' && mk.s && mk.s.live === 'current', 'نبض السوق حالي في بيانات الاختبار', mk);
  await ev(() => { PXA = 0; render(); }); await W(700); eq(await ev(() => S.x.prices.length), 0, 'قبل الرصيد الافتتاحي: لا ملء');
  await ev(() => act(() => { S.x.set.featDone = true; L.opening(S, '2026-11-01', [{ name: 'صندوق', type: 'asset_cash', cur: 'IQD', amount: 100000 }]); })); await W(900);
  let px = await ev(() => ({ p: S.x.prices, a: S.x.pxAuto }));
  eq(px.p.length, 1, 'سُجّلت الأسعار مرة واحدة', px); eq(px.p[0].G, Math.round(mk.g.value * 100), 'أونصة الذهب من نبض السوق'); eq(px.p[0].S, Math.round(mk.s.value * 100), 'أونصة الفضة من نبض السوق');
  ok(px.a && px.a.G === px.p[0].G && px.a.S === px.p[0].S, 'علامة الملء التلقائي');
  ok((await ev(() => document.querySelector('.toast, #toast') ? document.querySelector('.toast, #toast').textContent : '')).includes('نبض السوق'), 'رسالة الملء');
  // لا تكرار ولا كتابة فوق الموجود
  await ev(() => { PXA = 0; render(); }); await W(700); eq(await ev(() => S.x.prices.length), 1, 'لا ملء ثانٍ');
  // ---- بعد البدء: ✎ يظهر للسعر المملوء تلقائياً ويفتح نافذة الأسعار ----
  await ev(() => act(() => L.setPrices(S, '2026-10-01', { G: 330000, S: 3900 }))); await clr(); // سعر أقدم لا يلغي ✎ ما دام الأحدث هو المملوء
  const last = await ev(() => { const xs = S.x.prices.filter(x => x.G != null); return xs[xs.length - 1]; });
  eq(last.d, await ev(() => L.today()), 'السعر الأحدث هو المملوء اليوم');
  await ev(() => go('nabd', null, { t: 'now' })); await W(400);
  eq(await ev(() => document.querySelectorAll('.pxed').length), 2, '✎ بجانب الذهب والفضة');
  await ev(() => document.querySelector('.pxed').click()); await W(200);
  ok(await ev(() => !!document.querySelector('#psheet') && document.querySelector('#psheet .seg .on').textContent.includes('الذهب')), 'يفتح نافذة الأسعار على الذهب');
  // تعديل يدوي يلغي ✎ للذهب فقط
  await ev(() => { document.querySelector('#psheet .x').click(); }); await ev(() => act(() => L.setPrices(S, L.today(), { G: 410000 }))); await ev(() => go('nabd', null, { t: 'now' })); await W(400);
  eq(await ev(() => document.querySelectorAll('.pxed').length), 1, 'بعد تعديل الذهب يبقى ✎ للفضة فقط');
  // ---- «تصفير الأرقام» يُبقي الأسعار فلا ملء؛ «البدء من جديد» يمسحها فيُملأ ----
  await ev(() => { PXA = 0; render(); }); await W(600); eq(await ev(() => S.x.prices.filter(x => x.G === 410000).length), 1, 'سعرك اليدوي لا يُستبدل');
  // نبض قديم: لا ملء
  await ev(() => { window.__ind = FN.ind; FN.ind = id => ({ ...window.__ind(id), live: 'stale' }); S.x.prices = []; PXA = 0; render(); }); await W(700);
  eq(await ev(() => S.x.prices.length), 0, 'نبض السوق قديم: لا يُملأ برقم قديم');
  await ev(() => { FN.ind = window.__ind; PXA = 0; render(); }); await W(900);
  eq(await ev(() => S.x.prices.filter(x => x.G != null && x.S != null).length), 1, 'بلا أسعار (كما بعد «البدء من جديد»): يُملأ');
  // ---- «هل أشتري؟»: سعر أونصة الفضة ----
  await ev(() => act(() => L.setPrices(S, L.today(), { S: 4321 }))); await ev(() => { NB.buy = null; NB.buyIn = null; go('insights', 'buy'); }); await W(300);
  const fld = () => ev(() => { const l = [...document.querySelectorAll('#app label.f')].find(x => x.textContent.includes('أونصة')); return l ? { hidden: l.hidden, v: l.querySelector('input').value, t: l.textContent } : null; });
  let f = await fld(); ok(f && f.hidden, 'الحقل مخفي لغير الفضة', f);
  await ev(() => { const s = [...document.querySelectorAll('#app select')].find(x => [...x.options].some(o => o.value === 'silver')); s.value = 'silver'; s.dispatchEvent(new Event('change')); }); await W(100);
  f = await fld(); ok(f && !f.hidden && f.v === '43.21' && f.t.includes('المعتمد'), 'الفضة: مملوء من السعر المعتمد', f);
  const fill = (lbl, v) => ev(([l, v]) => { const c = [...document.querySelectorAll('#app label.f')].find(x => x.textContent.includes(l)).querySelector('input'); c.value = v; c.dataset.touched = '1'; c.dispatchEvent(new Event('input')); }, [lbl, v]);
  await fill('المبلغ', '500000'); await fill('الوزن', '100'); await ev(() => [...document.querySelectorAll('#app button')].find(b => b.textContent === 'افحص القرار').click()); await W(300);
  const REF = await ev(() => FN.ref().value), exp = Math.round(100 * 0.999 * 43.21 / 31.1034768 * REF / 100);
  let r = await ev(() => NB.buy); ok(r && r.facts.some(([k, v]) => k === 'قيمة البيع الفوري (بلا مصنعية)' && v === exp), 'الحساب بسعرك المعتمد', [r && r.facts, exp]);
  ok(r.extra.some(t => t.includes('$43.21')), 'يذكر السعر المستعمل');
  // تعديل باليد يغيّر النتيجة
  await fill('أونصة الفضة', '50'); await ev(() => [...document.querySelectorAll('#app button')].find(b => b.textContent === 'افحص القرار').click()); await W(300);
  r = await ev(() => NB.buy); ok(r.facts.some(([k, v]) => k === 'قيمة البيع الفوري (بلا مصنعية)' && v === Math.round(100 * 0.999 * 50 / 31.1034768 * REF / 100)), 'السعر المعدَّل باليد');
  f = await fld(); eq(f.v, '50', 'يبقى ما كتبته بعد الفحص');
  // بلا سعر معتمد للفضة: من نبض السوق
  await ev(() => { S.x.prices.forEach(x => { x.S = null; }); NB.buy = null; NB.buyIn = null; go('insights', 'buy'); }); await W(200);
  await ev(() => { const s = [...document.querySelectorAll('#app select')].find(x => [...x.options].some(o => o.value === 'silver')); s.value = 'silver'; s.dispatchEvent(new Event('change')); }); await W(100);
  f = await fld(); ok(f && f.v === String(Math.round(mk.s.value * 100) / 100) && f.t.includes('نبض السوق'), 'بلا معتمد: من نبض السوق', [f, mk.s.value]);
  // الذهب لم يتغيّر سلوكه: لا حقل أونصة له
  await ev(() => act(() => L.setPrices(S, L.today(), { G: 412345 }))); await ev(() => { NB.buy = null; NB.buyIn = null; go('insights', 'buy'); }); await W(200);
  await ev(() => { const s = [...document.querySelectorAll('#app select')].find(x => [...x.options].some(o => o.value === 'gold')); s.value = 'gold'; s.dispatchEvent(new Event('change')); }); await W(100);
  const g = await ev(() => { const l = [...document.querySelectorAll('#app label.f')].find(x => x.textContent.includes('أونصة الذهب')); return l ? { h: l.hidden, v: l.querySelector('input').value, t: l.textContent } : null; });
  ok(g && !g.h && g.v === '4123.45' && g.t.includes('المعتمد'), 'الذهب: سعر الأونصة من سعرك المعتمد', g);
  await fill('المبلغ', '2000000'); await fill('الوزن', '10'); await ev(() => [...document.querySelectorAll('#app button')].find(b => b.textContent === 'افحص القرار').click()); await W(300);
  r = await ev(() => NB.buy); ok(r.extra.some(t => t.includes('$4,123.45')), 'الذهب محسوب بسعرك المعتمد', r.extra);
} catch (e) { ok(false, 'CRASH ' + e.message.slice(0, 200)); }
ok(!errs.length, 'no JS errors', errs.slice(0, 3));
await close(); process.exit(done() ? 1 : 0);
