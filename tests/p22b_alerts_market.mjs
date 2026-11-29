// f1-v4.16 البند A (2): تنبيهات السوق، المطابقة الشهرية، توزيع الأهداف، فشل تيليجرام، وسلامة البيانات في الرئيسية (بيانات تجريبية فقط)
import { open, seed, T } from './lib.mjs';
import fs from 'node:fs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, errs, close } = await open(DIR, PORT);
const MK = JSON.parse(fs.readFileSync(DIR + '/data/market.json', 'utf8')), HI = JSON.parse(fs.readFileSync(DIR + '/data/history.json', 'utf8'));
let mkOverride = null, hiOverride = null;
await page.route('**/data/market.json*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mkOverride || MK) }));
await page.route('**/data/history.json*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hiOverride || HI) }));
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); });
const ac = () => ev(() => JSON.parse(localStorage.getItem('flousi-ac') || '{}')), setAc = o => ev(o_ => localStorage.setItem('flousi-ac', JSON.stringify(o_)), o);
const cards = () => ev(() => [...document.querySelectorAll('[data-ac]')].map(e => e.getAttribute('data-ac')));
const tick = async () => { await ev(async () => { await FN.load(true); await FN.loadAux(true); await acMarketTick(true); }); await W(200); };
try {
  await seed(ev);
  // ---- تحرّكات السوق (البيانات الحقيقية في المستودع مقابل إغلاق 2026-11-20) ----
  await tick(); let st = await ac(); const mk = st.mk || [];
  eq(mk.length, 3, 'ثلاثة تنبيهات: ذهب وفضة ودولار'); ok(mk.some(m => m.k === 'gold' && /ارتفع/.test(m.t) && /إغلاق أمس/.test(m.t)), 'الذهب ارتفع عن إغلاق أمس', mk.map(m => m.t));
  ok(mk.some(m => m.k === 'silver' && /ارتفع/.test(m.t)), 'الفضة'); ok(mk.some(m => m.k === 'usd' && /انخفض/.test(m.t)), 'الدولار انخفض', mk.map(m => m.t));
  eq(st.n, 3, 'العداد اليومي 3');
  await ev(() => { go('more', 'alerts'); }); await W(300); let ids = await cards(); ok(ids.filter(x => x.startsWith('mk-')).length === 3, 'ظهرت في قسم السوق', ids);
  ok(await ev(() => document.querySelector('#app').textContent.includes('السوق (')), 'عنوان قسم السوق');
  // لا تكرار
  await tick(); st = await ac(); eq(st.mk.length, 3, 'لا تكرار للتنبيه نفسه');
  // الحد 3 يومياً: عدّاد ممتلئ ولا تنبيهات سابقة ← لا جديد
  const today = await ev(() => L.today()); await setAc({ day: today, n: 3, mk: [], sent: {} }); await tick(); st = await ac(); eq(st.mk.length, 0, 'حد 3 تنبيهات سوق يومياً');
  // يوم جديد يصفّر العداد
  await page.clock.setSystemTime(new Date('2026-11-22T12:00:00+03:00')); await ev(() => { acCache.k = ''; }); await tick(); st = await ac();
  ok(st.mk.length >= 1 && st.mk.every(m => m.id.endsWith('2026-11-22')), 'يوم جديد: عدّاد جديد وأرقام جديدة', st.mk.map(m => m.id)); eq(st.day, '2026-11-22', 'تاريخ العدّاد');
  // تنبيه سابق خلال 24 ساعة لا يتكرر حتى لو حُذف من القائمة (sent)
  const sent0 = Object.keys(st.sent).length; await setAc({ ...st, mk: [] , n: 0 }); await tick(); st = await ac(); eq(st.mk.length, 0, 'لا تكرار خلال 24 ساعة (سجل الإرسال)'); ok(sent0 >= 1, 'سجل الإرسال محفوظ');
  // أقل من الحد: لا شيء. نعدّل سوقاً قريباً من إغلاق أمس (+1.5% ذهب، +2% فضة، +0.4% دولار)
  await page.clock.setSystemTime(new Date('2026-11-21T12:00:00+03:00')); await setAc({});
  const M2 = JSON.parse(JSON.stringify(MK)), put = (id, v) => { M2.indicators.find(x => x.id === id).value = v; };
  put('xau_usd', Math.round(3516.47 * 1.015 * 100) / 100); put('xag_usd', Math.round(40.87 * 1.02 * 100) / 100); put('usd_iqd_parallel', 171400); put('usd_iqd_shops_baghdad', { sell: 171500, buy: 171300 });
  mkOverride = M2; await tick(); st = await ac(); eq(st.mk.length, 0, 'حركات أقل من الحدود (1.5%/2%/0.4%) لا تنبّه', st.mk.map(m => m.t));
  // قريبة من الحد لكن فوقه: الذهب +2.2%
  put('xau_usd', Math.round(3516.47 * 1.022 * 100) / 100); mkOverride = M2; await tick(); st = await ac(); eq(st.mk.filter(m => m.k === 'gold').length, 1, 'الذهب +2.2% ينبّه'); eq(st.mk.filter(m => m.k !== 'gold').length, 0, 'غيره لا');
  // غياب الإغلاق: المقارنة بآخر سعر معتمد
  hiOverride = { schema: HI.schema, note: '', days: {}, intraday: {} }; mkOverride = MK; await setAc({}); await tick(); st = await ac();
  ok(st.mk.length >= 1 && st.mk.every(m => /آخر سعر معتمد/.test(m.t)), 'بلا إغلاق ← تُقارن بآخر سعر معتمد', st.mk.map(m => m.t)); hiOverride = null;
  // بيانات قديمة: لا تنبيه من رقم قديم
  const M3 = JSON.parse(JSON.stringify(MK)); M3.indicators.forEach(x => { x.status = 'stale'; }); mkOverride = M3; await setAc({}); await tick(); st = await ac(); eq((st.mk || []).length, 0, 'بيانات غير حديثة لا تنبّه'); mkOverride = null;

  // ---- المطابقة الشهرية في آخر الشهر + الإخفاء ----
  await page.clock.setSystemTime(new Date('2026-11-27T12:00:00+03:00')); await setAc({}); await ev(() => { acCache.k = ''; go('more', 'alerts'); }); await W(300); ids = await cards();
  ok(ids.includes('rc-2026-11'), 'تنبيه المطابقة آخر الشهر', ids); ok((await ev(() => document.querySelector('[data-ac="rc-2026-11"]').textContent)).includes('قارب الشهر'), 'نص «قارب الشهر»');
  await ev(() => go('home')); await W(1600); await clr(); ok(!(await ev(() => document.querySelector('#app').textContent.includes('مطابقة آخر الشهر'))), 'المطابقة غادرت الرئيسية');
  await ev(() => go('more', 'alerts')); await W(300); await page.locator('[data-ac="rc-2026-11"] button', { hasText: 'إخفاء' }).click(); await W(300); ok(!(await cards()).includes('rc-2026-11'), 'أُخفيت المطابقة');
  await page.clock.setSystemTime(new Date('2026-12-02T12:00:00+03:00')); await ev(() => { acCache.k = ''; go('more', 'alerts'); }); await W(300); ok(!(await cards()).includes('rc-2026-11'), 'المطابقة المخفاة تبقى مخفاة في أول الشهر التالي (المعرّف نفسه)');
  await page.clock.setSystemTime(new Date('2026-11-21T12:00:00+03:00'));

  // ---- بدأ الشهر: توزيع الأهداف ----
  await page.clock.setSystemTime(new Date('2026-11-05T12:00:00+03:00')); await setAc({}); await ev(() => { localStorage.removeItem('flousi-gdist'); acCache.k = ''; go('more', 'alerts'); }); await W(300); ids = await cards();
  ok(ids.includes('gd-2026-11'), 'تنبيه بدأ الشهر: توزيع الأهداف', ids); await page.locator('[data-ac="gd-2026-11"] button', { hasText: 'وزّع الآن' }).click(); await W(500);
  ok(await ev(() => !!document.querySelector('#gdpanel')), 'نافذة توزيع الأهداف فُتحت'); await clr();
  await ev(() => { localStorage.setItem('flousi-gdist', JSON.stringify({ m: '2026-11', s: 'skip' })); acCache.k = ''; go('more', 'alerts'); }); await W(300); ok(!(await cards()).includes('gd-2026-11'), 'زال بعد «ليس هذا الشهر»');
  await page.clock.setSystemTime(new Date('2026-11-21T12:00:00+03:00'));

  // ---- فشل تيليجرام ثم نجاحه ----
  await ev(async () => { S.sec.key = FLS.normKey(FLS.newKey()); await FStore.saveSec(BE, S); await act(() => { S.x.set.t_ac = 1; }); }); await W(300);
  let reply = { ok: false, e: 'denied' }; await page.route('https://script.google.com/**', route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(reply) }));
  await ev(() => { tgSave({ u: 'https://script.google.com/macros/s/AKfycbTESTONLY123/exec', k: 'test-secret-1234567890', auto: 'off' }); }); await ev(() => go('more', 'backup')); await W(300);
  for (let i = 0; i < 40; i++) { if (await ev(() => !!pending && pendSig === bakSig())) break; await W(250); }
  await page.getByRole('button', { name: /أرسل نسخة إلى تيليجرام الآن/ }).click(); await W(1200);
  ok(await ev(() => !!tgCfg().err), 'سُجّل فشل الإرسال'); await ev(() => { acCache.k = ''; go('more', 'alerts'); }); await W(300); ids = await cards(); ok(ids.some(x => x.startsWith('tg-')), 'تنبيه فشل تيليجرام', ids);
  ok((await ev(() => document.querySelector('[data-ac^="tg-"]').textContent)).includes('لا تطابق'), 'سبب الفشل ظاهر');
  reply = { ok: true }; await ev(() => { tgBusy = false; }); await page.locator('[data-ac^="tg-"] button', { hasText: 'أعد المحاولة' }).click(); await W(1500);
  ok(!(await ev(() => !!tgCfg().err)), 'نجاح الإرسال يمسح الفشل'); ok(!(await cards()).some(x => x.startsWith('tg-')), 'زال تنبيه تيليجرام');

  // ---- الرئيسية: تبقى سلامة البيانات فقط ----
  await ev(() => { integ = ['اختبار سلامة']; go('home'); }); await W(400); ok(await ev(() => !!document.querySelector('.ticker.alert') && document.querySelector('.ticker.alert').textContent.includes('فحص السلامة')), 'شريط سلامة البيانات يبقى في الرئيسية');
  await ev(() => { integ = []; render(); });
  eq(errs.filter(e => !/Failed to load|market|data\/|script.google|Failed to fetch|net::/.test(e)).length, 0, 'لا أخطاء صفحة', errs);
} catch (e) { console.log('EXC', e.stack || e.message); }
const f = done(); await close(); process.exit(f ? 1 : 0);
