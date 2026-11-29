// الخطوة 3: الرئيسية — بطاقة واحدة، أربعة اختصارات، سطر السوق، وتنبيهاتها (انتقلت في f1-v4.16 إلى مركز التنبيهات 🔔)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, txt, errs, close } = await open(DIR, PORT, { time: '2026-11-27T12:00:00+03:00' });
try {
  const ctr = async () => { await ev(() => { go('more', 'alerts'); }); await W(400); }, ac = '[data-ac]';
  const id = await seed(ev);
  await ev(() => go('home')); await W(600); let t = await txt();
  ok(t.includes('المتاح للصرف') && t.includes('صافي الثروة') && t.includes('دخل هذا الشهر'), 'hero');
  ok(!t.includes('العالم') && !(await ev(() => !!document.querySelector('.ticker.tk'))), 'world ticker removed');
  eq(await ev(() => [...document.querySelectorAll('.qhome .qk')].map(b => b.textContent).join('|')), 'مصروف|دخل|تحويل|طابق', 'four shortcuts');
  ok(!t.includes('يهمّك الآن') && !!(await ev(() => document.querySelector('.hdr .bell'))), 'upn section moved to the alerts center (bell in header)');
  ok(!!(await ev(() => document.querySelector('button.mline, button.aline'))), 'market line (v4.16: approved-prices line)');
  // المطابقة الشهرية (اليوم 27) والمستحقات تظهر
  await ctr(); t = await txt(); ok(t.includes('قارب الشهر على الانتهاء') && t.includes('افتح المطابقة'), 'month recon in the alerts center', t.slice(0, 600));
  // تنبيه سعر
  await ev(async () => { await act(() => { S.x.set.palerts = [{ id: 'a1', k: 'usd', op: '>', v: 100000 }]; }); go('more', 'alerts'); }); await W(500);
  ok(await ev(() => { const live = FN.get() && FN.ref() && FN.ref().live === 'current', shown = [...document.querySelectorAll('[data-ac]')].some(x => x.textContent.includes('تجاوز') && x.textContent.includes('الدولار')); return live ? shown : !shown; }), 'price alert in the center only when price is current');
  await page.clock.setFixedTime(new Date('2026-11-21T20:00:00+03:00')); await ev(() => { DGEN++; go('more', 'alerts'); }); await W(400);
  ok(await ev(() => !(FN.ref() && FN.ref().live === 'current') || [...document.querySelectorAll('[data-ac]')].some(x => x.textContent.includes('الدولار'))), 'price alert shown with current price');
  await page.clock.setFixedTime(new Date('2026-11-27T12:00:00+03:00')); await ev(() => { DGEN++; go('more', 'alerts'); }); await W(300);
  // رغبة جاهزة
  await ev(async () => { await act(() => { S.x.wish = [{ id: 'w1', name: 'سماعات', amount: 150000, type: null, t: Date.now() - 30 * 3600e3, done: null, at: null }]; }); go('more', 'alerts'); }); await W(400);
  t = await txt(); ok(t.includes('سماعات'), 'wish in the alerts center');
  // مطابقة معلّقة مع إخفاء
  await ev(c => { localStorage.setItem('flousi-recon-later', JSON.stringify({ acct: c, counted: E.bal(S, c) - 9000, d: L.today() })); acCache.k = ''; go('more', 'alerts'); }, id.c); await W(400);
  t = await txt(); ok(t.includes('مطابقة معلّقة') && t.includes('9,000'), 'recon later in the alerts center');
  await page.click('[data-ac]:has-text("مطابقة معلّقة") button:has-text("افتح")'); await W(); ok(await ev(() => view.sub === 'recon' && view.p.c != null), 'recon later → recon screen prefilled');
  await ctr();
  await page.click('[data-ac]:has-text("مطابقة معلّقة") button:has-text("إخفاء")'); await W(); ok(!(await txt()).includes('مطابقة معلّقة'), 'dismiss recon later');
  // المركز يجمع الباقي
  const n = await ev(() => document.querySelectorAll('[data-ac]').length); ok(n >= 2, 'alert cards in the center', n);
  // الاختصارات
  await ev(() => go('home')); await W(); await page.click('.qhome .qk:has-text("تحويل")'); await W(); ok(await ev(() => view.tab === 'ops' && view.p.kind === 'transfer'), 'transfer shortcut');
  await ev(() => go('home')); await W(); await page.click('.qhome .qk:has-text("طابق")'); await W(); ok(await ev(() => view.sub === 'recon') && (await txt()).includes('أي حساب تعدّه؟'), 'recon shortcut → picker (2 IQD accounts)');
  await page.click('button.srow:has-text("نقد")'); await W(); ok(await ev(c => view.p.id === c, id.c), 'picker → account');
  await ev(() => go('home')); await W(); await page.click('button.mline, button.aline'); await W(); ok(await ev(() => view.tab === 'nabd'), 'market line → nabd');
  // الموسم: سطر يفتح بطاقته داخل الرئيسية (رمضان 2027 بعد أقل من 45 يوماً في 2027-01-15)
  await page.clock.setFixedTime(new Date('2027-01-15T12:00:00+03:00')); await ev(() => { DGEN++; go('more', 'alerts'); }); await W(400);
  t = await txt(); ok(t.includes('رمضان بعد'), 'season line', t.slice(0, 500));
  await page.click('[data-ac]:has-text("رمضان") button:has-text("التفاصيل")'); await W(); ok((await txt()).includes('اجعله هدفاً'), 'season card opens in the alerts center');
  // بطاقة الشهر أول 7 أيام
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00+03:00')); await ev(() => { DGEN++; go('more', 'alerts'); }); await W(400); ok((await txt()).includes('في «شهري»'), 'month card line in first week (alerts center)');
  // الرقم الرئيسي يطابق الحساب
  await ev(() => go('home')); await W(400); const av = await ev(() => ({ t: document.querySelector('#app section.hero .big').textContent, m: money(L.status(S).avail) })); await W(1500);
  const av2 = await ev(() => ({ t: document.querySelector('#app section.hero .big').textContent, m: money(L.status(S).avail) })); eq(av2.t, av2.m, 'hero number exact');
  eq((await ev(() => L.integrity(S))).length, 0, 'integrity'); ok(errs.length === 0, 'no page errors', errs.slice(0, 3));
} catch (e) { ok(false, 'CRASH ' + (e.stack || e)); }
await close(); process.exit(done() ? 1 : 0);
