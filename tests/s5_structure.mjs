// الخطوة 5: التبويبات الخمسة، الإعدادات (8 مفاتيح + متقدم)، شاشة البداية القديمة، الشروح على الشاشات، التعليمات
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
// أولاً بالشروح مفعّلة
const A = await open(DIR, PORT, { coach: true });
try {
  const { page, ev, W, txt } = A;
  await ev(() => { localStorage.removeItem('flousi-coach'); }); await A.boot(); await seed(ev); await ev(() => go('home')); await W(900);
  ok(await ev(() => !!document.getElementById('coach')), 'coach shows on opening home');
  const stp = () => ev(() => { const s = (document.querySelector('#coach .cstep') || {}).textContent || '', m = s.match(/(\d+) من (\d+)/); return m ? [+m[1], +m[2], document.querySelectorAll('#coach .cbub').length] : null; });
  let c = await stp(); ok(c && c[0] === 1 && c[1] >= 3 && c[1] <= 6 && c[2] === 1, 'coach stepper: one tip, 3–6 steps (v4.16)', c);
  await page.click('#coach button[data-c="skip"]'); await W(); c = await stp(); ok(c && c[0] === 2, 'skip moves to step 2', c);
  await page.click('#coach button[data-c="off"]'); await W(); ok(await ev(() => !document.getElementById('coach')), 'stop all closes');
  await ev(() => go('ops')); await W(900); ok(await ev(() => !document.getElementById('coach')), 'all coach stopped');
  await ev(() => go('more', 'set', { s: 'coach' })); await W(); ok((await txt()).includes('الشروح على الشاشات') && (await txt()).includes('متوقفة'), 'coach settings');
  await page.click('button:has-text("أظهر الشروح من جديد")'); await W(); await ev(() => go('ops')); await W(900); ok(await ev(() => !!document.getElementById('coach')), 'coach restored');
  await ev(() => { const b = document.querySelector('#coach button[data-c="off"]'); if (b) b.click(); }); await W(); await ev(() => { const s = JSON.parse(localStorage.getItem('flousi-coach') || '{}'); s.off = false; s.seen = Object.assign(s.seen || {}, { 'home/': true }); localStorage.setItem('flousi-coach', JSON.stringify(s)); }); // الرئيسية سبق شرحها، فيظهر شرح «لماذا قررت؟» بعد الحفظ والعودة إليها
  // شرح «لماذا قررت؟» مرة واحدة عند أول ظهور
  await ev(() => go('ops')); await W(900); await page.mouse.click(200, 300); await W();
  await ev(() => { const c = document.getElementById('coach'); if (c) c.remove(); if (WZ.exp) { WZ.exp.d.amt = ''; render(); } }); await W(); for (const ch of '400000') await page.click(`.qpad button[aria-label="${ch}"]`); for (let i = 0; i < 3; i++) { await ev(() => { const c = document.getElementById('coach'); if (c) c.remove(); }); await page.click('.wznav .wzn'); await W(300); } await W(900); if (process.env.DBG) console.log('DBG', await ev(() => [S.tx[S.tx.length-1].type, txAmt(S.tx[S.tx.length-1].id), (document.getElementById('snack')||{}).className, (document.getElementById('coach')||{}).textContent, view.tab]));
  ok(await ev(() => !!document.getElementById('coach') && document.getElementById('coach').textContent.includes('لماذا قررت؟')), 'why? explained on first appearance');
  ok(await ev(() => JSON.parse(localStorage.getItem('flousi-coach')).seen['snack-why'] === true), 'why? tip once');
  ok(A.errs.length === 0, 'no page errors (coach)', A.errs.slice(0, 3));
} catch (e) { ok(false, 'CRASH coach ' + (e.stack || e)); }
await A.close();
// ثانياً البنية والإعدادات
const B = await open(DIR, +PORT + 1);
try {
  const { page, ev, W, txt } = B; await seed(ev);
  eq(await ev(() => [...document.querySelectorAll('#nav button')].map(b => b.textContent).join('|')), 'الرئيسية|أموالي|نبض السوق|تحليلاتي', 'four tabs (v5)');
  eq(await ev(() => PAGES.map(p => p.tab).join()), 'home,accts,nabd,insights', 'swipe pages');
  await ev(() => go('more', 'set', { s: 'feat' })); await W(); const fr = await ev(() => [...document.querySelectorAll('.frow')].filter(e => e.checkVisibility()).map(e => e.dataset.f));
  eq(fr.filter(k => !['home', 'ops'].includes(k)).length, 8, 'eight main switches visible');
  await page.click('summary:has-text("متقدم")'); await W(); ok(await ev(() => ['accts', 'assets', 'goals', 'recurring', 't_visa', 't_liab'].every(k => document.querySelector(`.frow[data-f="${k}"]`).checkVisibility())), 'advanced switches reachable');
  // مفتاح قديم «الأصول» = false يخفي الذهب والأسهم من المحفظة ويمكن إعادته
  await ev(() => act(() => { S.x.set.feat = { assets: false }; })); await ev(() => go('accts')); await W(); ok(!(await ev(() => !!document.querySelector('[data-vault="gold"]'))), 'legacy assets:false hides gold card');
  await ev(() => go('more', 'set', { s: 'feat' })); await W(); await page.click('summary:has-text("متقدم")'); await page.click('.frow[data-f="assets"] button.swt'); await W(); ok(await ev(() => fOn('assets')), 'legacy key re-enabled from UI');
  // «world» القديم لا يكسر شيئاً، و«بسيط» يعمل
  await ev(() => act(() => { S.x.set.feat = { world: false }; })); ok(await ev(() => featPreset()) === 'full', 'legacy world key ignored');
  // شاشة البداية القديمة «الأصول» تفتح «أموالي»
  await ev(() => act(() => { S.x.set.start = 'assets'; })); await B.boot(); ok(await ev(() => view.tab === 'accts'), 'start=assets → wallet');
  await ev(() => go('more', 'settings')); await W(); ok((await txt()).includes('شاشة البداية') && (await txt()).includes('أموالي'), 'start shown as wallet');
  ok(!(await txt()).includes('إنجازاتي'), 'badges row moved out of settings'); ok((await txt()).includes('الشروح على الشاشات'), 'coach row in settings');
  await ev(() => act(() => { delete S.x.set.start; }));
  // التعليمات: كل الأقسام تُفتح بلا خطأ
  await ev(() => go('more', 'help')); await W(); const ht = await txt(); ok(ht.includes('التبويبات الأربعة') && ht.includes('الدخل الثابت وإغلاق الشهر') && ht.includes('🔔 مركز التنبيهات') && ht.includes('طابق الرصيد و«الخُردة»') && ht.includes('المستشار وقراراتي') && ht.includes('f1-v5'), 'help sections');
  // الإصدار
  eq(await ev(() => VER), 'f1-v5.1', 'version');
  for (const tb of ['home', 'ops', 'accts', 'nabd', 'insights']) { await ev(x => go(x), tb); await W(); ok(!(await txt()).includes('تعذّر عرض'), 'tab renders ' + tb); }
  eq((await ev(() => L.integrity(S))).length, 0, 'integrity'); ok(B.errs.length === 0, 'no page errors', B.errs.slice(0, 3));
} catch (e) { ok(false, 'CRASH ' + (e.stack || e)); }
await B.close(); process.exit(done() ? 1 : 0);
