// f1-v4.16: اختبار النسخ إلى تيليجرام (وسيط Apps Script وهمي؛ بيانات تجريبية فقط)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, errs, close } = await open(DIR, PORT);
const URL_ = 'https://script.google.com/macros/s/AKfycbTESTONLY123/exec', SEC = 'test-secret-1234567890';
let reqs = [], reply = { ok: true };
await page.route('https://script.google.com/**', async route => { const r = route.request(); reqs.push({ m: r.method(), ct: r.headers()['content-type'], body: r.postData() });
  await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(reply) }); });
try {
  await seed(ev);
  await ev(async () => { S.sec.key = FLS.normKey(FLS.newKey()); await FStore.saveSec(BE, S); });
  const readyP = async () => { for (let i = 0; i < 40; i++) { if (await ev(() => !!pending && pendSig === bakSig())) return true; await W(250); } return false; };
  await ev(() => go('more', 'backup')); await W(400); ok(await readyP(), 'النسخة جُهّزت');
  const t0 = await ev(() => document.querySelector('#app').textContent); ok(t0.includes('تيليجرام') && t0.includes('غير مربوط'), 'قسم تيليجرام ظاهر وغير مربوط');
  ok(!t0.includes('يُضاف لاحقاً'), 'نص «يُضاف لاحقاً» أُزيل');
  // رابط خاطئ وكلمة سر قصيرة تُرفضان
  await page.getByLabel('رابط السكربت').fill('https://evil.example.com/exec'); await page.getByLabel('كلمة السر').fill(SEC); await page.getByRole('button', { name: 'احفظ الربط' }).click(); await W(300);
  ok(!(await ev(() => tgReady())), 'رابط غير Google مرفوض');
  await page.getByLabel('رابط السكربت').fill(URL_); await page.getByLabel('كلمة السر').fill('short'); await page.getByRole('button', { name: 'احفظ الربط' }).click(); await W(300);
  ok(!(await ev(() => tgReady())), 'كلمة سر قصيرة مرفوضة');
  await page.getByLabel('رابط السكربت').fill(URL_); await page.getByLabel('كلمة السر').fill(SEC); await page.getByRole('button', { name: 'احفظ الربط' }).click(); await W(400);
  ok(await ev(() => tgReady()), 'الربط صحيح يُحفظ');
  // لا تسريب إلى بيانات التطبيق/النسخة
  ok(!(await ev(() => JSON.stringify(FStore.dump(S)).includes('AKfycb') || JSON.stringify(FStore.dump(S)).includes('test-secret'))), 'الرابط وكلمة السر خارج النسخة الاحتياطية');
  // إرسال يدوي
  await ev(() => go('more', 'backup')); await W(300); ok(await readyP(), 'جاهزة ثانية');
  await page.getByRole('button', { name: /أرسل نسخة إلى تيليجرام الآن/ }).click(); await W(900);
  eq(reqs.length, 1, 'طلب واحد أُرسل'); const q = reqs[0] || {}; eq(q.m, 'POST', 'POST'); ok(/text\/plain/.test(q.ct || ''), 'text/plain بلا preflight', q.ct);
  const b = JSON.parse(q.body || '{}'); eq(b.k, SEC, 'كلمة السر مرسلة'); ok(/^flousi-\d{4}-\d\d-\d\d\.flousibak$/.test(b.n || ''), 'اسم الملف', b.n); ok(/عملية/.test(b.c || ''), 'وصف الرسالة', b.c);
  const raw = Buffer.from(b.d || '', 'base64'); eq(raw.slice(0, 4).toString(), 'FLSY', 'الملف المرسل مشفّر بصيغة FLSY'); ok(raw.length > 100, 'حجم الملف', raw.length);
  ok(!(b.d && Buffer.from(b.d, 'base64').toString('latin1').includes('نقد')), 'لا نص مقروء داخل الملف');
  eq(await ev(() => S.x.backup && S.x.backup.how), 'telegram', 'سُجّلت كنسخة خارجية'); ok(await ev(() => tgCfg().last > 0), 'وقت آخر إرسال محفوظ');
  // رفض: كلمة سر لا تطابق
  reply = { ok: false, e: 'denied' }; reqs = []; await ev(() => { tgBusy = false; }); await ev(async () => { await act(() => { S.x.set.tgtest = 1; }); }); await W(200); await W(300);
  await page.getByRole('button', { name: /أرسل نسخة إلى تيليجرام الآن/ }).click(); await W(1500);
  ok(/لا تطابق/.test(await ev(() => (document.querySelector('#toast') || {}).textContent || '')), 'رسالة خطأ عند رفض كلمة السر');
  // التلقائي: بعد مرور الأسبوع وتغيّر البيانات
  reply = { ok: true }; reqs = [];
  await ev(() => { tgSave({ ...tgCfg(), last: Date.now() - 8 * 864e5, sig: 'old' }); tgAutoTried = false; pending = null; prebuild(false); }); for (let i = 0; i < 30 && !reqs.length; i++) await W(250);
  eq(reqs.length, 1, 'إرسال تلقائي بعد 8 أيام وتغيّر البيانات');
  // لا تكرار إن لم تتغيّر البيانات
  reqs = []; await ev(() => { tgSave({ ...tgCfg(), last: Date.now() - 9 * 864e5 }); tgAutoTried = false; pending = null; prebuild(false); }); await W(2500);
  eq(reqs.length, 0, 'لا إرسال تلقائي إن لم تتغيّر البيانات');
  // الوضع اليدوي يوقف التلقائي
  await ev(() => { tgSave({ ...tgCfg(), auto: 'off', last: Date.now() - 20 * 864e5, sig: 'old' }); tgAutoTried = false; pending = null; prebuild(false); }); await W(2500); eq(reqs.length, 0, 'وضع «يدوي» لا يرسل');
  // من شاشة التصفير
  await ev(() => { tgSave({ ...tgCfg(), auto: 'w', last: Date.now() }); tgBusy = false; RESET.bak = 0; go('more', 'reset'); }); await W(400); await ev(async () => { await act(() => { S.x.set.tgtest2 = 1; }); }); reqs = [];
  await page.getByRole('button', { name: 'أرسلها إلى بوت تيليجرام' }).click(); for (let i = 0; i < 40 && !reqs.length; i++) await W(250); await W(300);
  eq(reqs.length, 1, 'زر التصفير يرسل إلى تيليجرام'); ok(await ev(() => S.x.backup && S.x.backup.how === 'telegram' && S.x.backup.t >= RESET.bak && RESET.bak > 0), 'النسخة تُحسب خطوة 1 في التصفير');
  // فصل الربط
  await ev(() => go('more', 'backup')); await W(300); page.once('dialog', d => d.accept()); await page.getByRole('button', { name: 'افصل الربط' }).click(); await W(300);
  ok(!(await ev(() => tgReady())) && (await ev(() => !tgCfg().k)), 'فصل الربط يمسح الرابط وكلمة السر');
  eq(errs.filter(e => !/script.google|Failed to fetch|net::/.test(e)).length, 0, 'لا أخطاء صفحة', errs);
} catch (e) { console.log('EXC', e.message); }
const f = done(); await close(); process.exit(f ? 1 : 0);
