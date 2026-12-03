// f1-v4.16 البند A: مركز التنبيهات 🔔 (بيانات تجريبية فقط)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT, TIME] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, errs, close } = await open(DIR, PORT, TIME ? { time: TIME } : {});
const txt = () => ev(() => document.querySelector('#app').textContent), view_ = () => ev(() => view.tab + '/' + (view.sub || ''));
const cards = () => ev(() => [...document.querySelectorAll('[data-ac]')].map(e => e.getAttribute('data-ac')));
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); }); // نافذة توزيع الأهداف تظهر بعد 1.2ث في الرئيسية وتحجب النقر
const dot = () => ev(() => !!document.querySelector('.bell.dot'));
try {
  const A = await seed(ev);
  await ev(() => { go('home'); }); await W(400);
  // ---- الجرس والنقطة ----
  ok(await ev(() => !!document.querySelector('.hdr .bell') && !!document.querySelector('.hdr .gear')), 'الجرس بجانب ⚙ في ترويسة الرئيسية');
  eq(await ev(() => document.querySelectorAll('.gear').length), 1, 'زر إعدادات واحد فقط');
  ok(await dot(), 'نقطة حمراء: لا نسخة احتياطية (تنبيه جديد)');
  const t0 = await txt(); ok(!t0.includes('يهمّك الآن'), 'الرئيسية بلا «يهمّك الآن»'); ok(!t0.includes('اضغط لأخذ نسخة'), 'شريط النسخة غادر الرئيسية');
  for (const t of ['accts', 'nabd', 'insights']) { await ev(t_ => go(t_), t); await W(200); ok(await ev(() => !!document.querySelector('.hdr .bell')), 'الجرس في ' + t); }
  await ev(() => go('home')); await W(300);
  await W(1500); await clr(); await page.locator('.bell').click(); await W(400); eq(await view_(), 'more/alerts', 'الجرس يفتح مركز التنبيهات');
  let ids = await cards(); ok(ids.some(x => x.startsWith('bak-')), 'تنبيه النسخة موجود', ids);
  ok(await ev(() => { const c = document.querySelector('[data-ac^="bak-"]'); return !!c && ![...c.querySelectorAll('button')].some(b => b.textContent === 'إخفاء'); }), 'تنبيه النسخة لا يُخفى (سلامة البيانات)');
  ok(await ev(() => document.querySelector('#app').textContent.includes('النظام (')), 'قسم «النظام» ظاهر');
  await page.locator('.back').first().click(); await W(300); ok(!(await dot()), 'النقطة تزول بعد فتح القائمة');
  // تنبيه جديد يعيد النقطة
  await ev(async () => { await act(() => { L.debtNew(S, { date: '2026-11-20', dir: 'borrowed', person: 'سعد', amount: 100000, acct: Object.values(S.acc).find(a => a.name === 'نقد').id, due: '2026-11-23', note: '' }); }); }); await W(300);
  ok(await dot(), 'تنبيه جديد (دين يقترب موعده) يعيد النقطة');
  await clr(); await page.locator('.bell').click(); await W(400); ids = await cards();
  ok(ids.some(x => x.startsWith('dd-')), 'دين اقترب موعده خلال 3 أيام', ids); ok((await txt()).includes('بعد 2 أيام') || (await txt()).includes('اقترب موعد سداد'), 'نص الدين');
  // f1-v5: قسط جمعية فات شهره ولم يُدفع
  await ev(async () => { await act(() => { FPL.jamNew2(S, { name: 'جمعية الحي', s: 100000, members: [{ name: 'أ', sh: 1 }, { name: 'ب', sh: 1 }, { name: 'ج', sh: 1 }], me: 2, start: '2026-10', pre: [] }); }); }); await W(300);
  ids = await cards(); ok(ids.some(x => x.startsWith('late-jam-')), 'جمعية فات شهرها', ids);
  // الإخفاء يثبت بعد إعادة التحميل
  ok(await ev(() => !![...document.querySelector('[data-ac^="jm-"]').querySelectorAll('button')].find(b => b.textContent === 'إخفاء')), 'الجمعية قابلة للإخفاء');
  await page.locator('[data-ac^="jm-"] button', { hasText: 'إخفاء' }).click(); await W(300); ids = await cards(); ok(!ids.some(x => x.startsWith('jm-')), 'أُخفيت الجمعية', ids);
  await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined' && S && document.querySelector('#nav button'), null, { timeout: 15000 }); await W(500);
  await ev(() => go('more', 'alerts')); await W(300); ids = await cards(); ok(!ids.some(x => x.startsWith('jm-')) && ids.some(x => x.startsWith('dd-')), 'الإخفاء ثابت بعد إعادة التشغيل والباقي يبقى', ids);

  // ---- المتكرر: سجّل الآن / تخطَّ / غيّر المبلغ ----
  await ev(async () => { await act(() => { const c = Object.values(S.acc).find(a => a.name === 'نقد').id; L.recurNew(S, { kind: 'income', name: 'راتب الشركة', amount: 1200000, acct: c, cat: null, src: 'inc_salary', day: 20, remind: 2, salary: true });
    L.recurNew(S, { kind: 'expense', name: 'اشتراك الإنترنت', amount: 30000, acct: c, cat: 'c_comm', src: null, day: 19, remind: 2, salary: false }); }); }); await W(300);
  await ev(() => go('more', 'alerts')); await W(300); ids = await cards();
  const recSal = ids.find(x => x.startsWith('rec-') && x.includes('')) && await ev(() => [...document.querySelectorAll('[data-ac^="rec-"]')].map(e => e.textContent));
  ok(ids.filter(x => x.startsWith('rec-')).length === 2, 'تنبيهان للمتكرر المستحق', ids);
  ok(await ev(() => document.querySelector('[data-ac^="rec-"] .a-red, .a-red[data-ac^="rec-"]') !== null), 'فات الموعد = أحمر');
  const btnsOf = async sel => ev(s => [...document.querySelector(s).querySelectorAll('button')].map(b => b.textContent), sel);
  const bs = await btnsOf('[data-ac^="rec-"]'); ok(bs.includes('سجّل الآن بالمبلغ المعتاد') && bs.includes('تخطَّ هذه المرة') && bs.includes('غيّر المبلغ') && !bs.includes('إخفاء'), 'أزرار المتكرر الثلاثة بلا إخفاء', bs);
  // الإنترنت (مصروف): سجّل الآن
  const nTx0 = await ev(() => S.tx.length), cash0 = await ev(() => E.bal(S, Object.values(S.acc).find(a => a.name === 'نقد').id));
  await page.locator('[data-ac^="rec-"]', { hasText: 'اشتراك الإنترنت' }).locator('button', { hasText: 'سجّل الآن بالمبلغ المعتاد' }).click(); await W(600);
  eq(await ev(() => S.tx.length), nTx0 + 1, 'عملية واحدة سُجّلت بلمسة'); eq(await ev(() => E.bal(S, Object.values(S.acc).find(a => a.name === 'نقد').id)), cash0 - 30000, 'خُصم المبلغ المعتاد بالضبط');
  eq(await ev(() => S.tx[S.tx.length - 1].note), 'اشتراك الإنترنت', 'ملاحظة العملية اسم البند'); eq(await ev(() => S.x.recur.find(r => r.name === 'اشتراك الإنترنت').last), '2026-11', 'علّم البند «تم لهذا الشهر»');
  ok(await ev(() => document.querySelector('#snack.on') !== null && document.querySelector('#snack').textContent.includes('تراجع')), 'شريط التراجع ظهر');
  ids = await cards(); ok(!ids.some(x => x.includes('rec-') && false) && (await ev(() => ![...document.querySelectorAll('[data-ac^="rec-"]')].some(e => e.textContent.includes('اشتراك الإنترنت')))), 'تنبيه الإنترنت زال بعد المعالجة');
  await page.locator('#snack button', { hasText: 'تراجع' }).click(); await W(600);
  eq(await ev(() => S.x.recur.find(r => r.name === 'اشتراك الإنترنت').last), null, 'التراجع أعاد «لم يُسجَّل» للبند'); eq(await ev(() => E.bal(S, Object.values(S.acc).find(a => a.name === 'نقد').id)), cash0, 'التراجع أعاد الرصيد');
  await ev(() => go('more', 'alerts')); await W(300);
  ok(await ev(() => [...document.querySelectorAll('[data-ac^="rec-"]')].some(e => e.textContent.includes('اشتراك الإنترنت'))), 'عاد التنبيه بعد التراجع');
  // تخطَّ
  const nTx1 = await ev(() => S.tx.length);
  await page.locator('[data-ac^="rec-"]', { hasText: 'اشتراك الإنترنت' }).locator('button', { hasText: 'تخطَّ هذه المرة' }).click(); await W(500);
  eq(await ev(() => S.tx.length), nTx1, 'التخطي لا يسجّل عملية'); eq(await ev(() => S.x.recur.find(r => r.name === 'اشتراك الإنترنت').last), '2026-11', 'التخطي علّم الشهر');
  // الراتب: سجّل الآن ← يفتح تدفق «ادفع لنفسك أولاً» والرجوع إلى التنبيهات
  await ev(() => go('more', 'alerts')); await W(300);
  const inc0 = await ev(() => S.tx.length);
  await page.locator('[data-ac^="rec-"]', { hasText: 'راتب الشركة' }).locator('button', { hasText: 'سجّل الآن بالمبلغ المعتاد' }).click(); await W(700);
  eq(await ev(() => S.tx.length), inc0 + 1, 'الراتب سُجّل بلمسة'); ok(await ev(() => S.tx[S.tx.length - 1].type === 'income' && S.tx[S.tx.length - 1].note === 'راتب الشركة'), 'دخل بنوع صحيح');
  ok(['more/pyf', 'more/payday'].includes(await view_()), 'تدفق «ادفع لنفسك أولاً» بعد الراتب', await view_());
  await ev(() => document.querySelector('#snack button') && [...document.querySelectorAll('#snack button')].find(b => b.textContent === 'تراجع').click()); await W(600);
  eq(await ev(() => S.x.recur.find(r => r.name === 'راتب الشركة').last), null, 'تراجع الراتب أعاد البند');
  await ev(() => go('more', 'alerts')); await W(300);
  // غيّر المبلغ ← شاشة التأكيد، والرجوع إلى التنبيهات
  await page.locator('[data-ac^="rec-"]', { hasText: 'راتب الشركة' }).locator('button', { hasText: 'غيّر المبلغ' }).click(); await W(400);
  eq(await view_(), 'more/recurring', 'غيّر المبلغ يفتح شاشة التأكيد'); ok((await txt()).includes('هل استلمت الراتب؟'), 'شاشة تأكيد الراتب');
  await page.locator('.back').first().click(); await W(400); eq(await view_(), 'more/alerts', 'رجوع الزر يعود إلى التنبيهات');

  // ---- الرجوع من تبويب (أموالي/نبض السوق) وسحب الحافة (نقر .back كما يفعل swipeBack) ----
  await ev(() => go('more', 'alerts')); await W(300);
  ok(await ev(() => [...document.querySelectorAll('[data-ac^="old-"]')].length > 0), 'تنبيه قِدم السعر المعتمد (>7 أيام)', await cards());
  await page.locator('[data-ac^="old-usd"] button', { hasText: 'حدّثه' }).click(); await W(500);
  eq(await ev(() => view.tab), 'nabd', 'فتح نبض السوق'); ok(await ev(() => !!document.querySelector('#app .back')), 'صفحة التبويب فيها زر رجوع');
  await ev(() => swipeBack()); await W(400); eq(await view_(), 'more/alerts', 'سحب الحافة (swipeBack) يعود إلى التنبيهات');
  // تبديل التبويب من الشريط يُفقد علامة الرجوع
  await page.locator('[data-ac^="old-usd"] button', { hasText: 'حدّثه' }).click(); await W(400); await ev(() => go('accts')); await W(300); ok(!(await ev(() => !!view.p.acBack)), 'الانتقال من الشريط يلغي علامة الرجوع');

  // ---- تعلّم يوم الراتب (3 أشهر متتالية بيوم مختلف) ----
  await ev(async () => { await act(() => { const c = Object.values(S.acc).find(a => a.name === 'نقد').id; L.recurNew(S, { kind: 'income', name: 'راتب تجريبي', amount: 500000, acct: c, cat: null, src: 'inc_salary', day: 7, remind: 2, salary: false });
    for (const d of ['2026-09-03', '2026-10-03', '2026-11-03']) L.income(S, { date: d, acct: c, src: 'inc_salary', amount: 500000, note: 'راتب تجريبي' }); }); });
  const rid = await ev(() => S.x.recur.find(r => r.name === 'راتب تجريبي').id);
  await ev(() => { const s = JSON.parse(localStorage.getItem('flousi-ac') || '{}'); s.sl = ''; localStorage.setItem('flousi-ac', JSON.stringify(s)); }); await ev(() => acSalaryLearn()); await W(400);
  eq(await ev(() => S.x.recur.find(r => r.name === 'راتب تجريبي').day), 3, 'اليوم تغيّر تلقائياً إلى 3');
  await ev(() => go('more', 'alerts')); await W(300); ok(await ev(() => [...document.querySelectorAll('[data-ac^="sd-"]')].some(e => e.textContent.includes('من يوم 7 إلى يوم 3'))), 'تنبيه التعديل التلقائي', await cards());
  await page.locator('[data-ac^="sd-"] button', { hasText: 'تراجع' }).click(); await W(500);
  eq(await ev(() => S.x.recur.find(r => r.name === 'راتب تجريبي').day), 7, 'التراجع أعاد اليوم 7'); ok(!(await cards()).some(x => x.startsWith('sd-')), 'زال تنبيه التعديل');
  await ev(() => { const s = JSON.parse(localStorage.getItem('flousi-ac') || '{}'); s.sl = ''; localStorage.setItem('flousi-ac', JSON.stringify(s)); }); await ev(() => acSalaryLearn()); await W(400);
  eq(await ev(() => S.x.recur.find(r => r.name === 'راتب تجريبي').day), 7, 'لا يعيد التعلّم من الأشهر نفسها بعد التراجع');
  // حالات سلبية: شهران فقط، أو أيام مختلفة، أو يوم > 28
  await ev(async () => { await act(() => { const c = Object.values(S.acc).find(a => a.name === 'نقد').id; const mk = (n, day, ds) => { L.recurNew(S, { kind: 'income', name: n, amount: 100000, acct: c, cat: null, src: 'inc_other', day, remind: 1, salary: false }); ds.forEach(d => L.income(S, { date: d, acct: c, src: 'inc_other', amount: 100000, note: n })); };
    mk('ش2', 9, ['2026-10-03', '2026-11-03']); mk('ش3', 9, ['2026-09-03', '2026-10-04', '2026-11-03']); mk('ش4', 9, ['2026-08-29', '2026-09-29', '2026-10-29']); }); });
  await ev(() => { const s = JSON.parse(localStorage.getItem('flousi-ac') || '{}'); s.sl = ''; localStorage.setItem('flousi-ac', JSON.stringify(s)); }); await ev(() => acSalaryLearn()); await W(400);
  eq(await ev(() => ['ش2', 'ش3', 'ش4'].map(n => S.x.recur.find(r => r.name === n).day).join()), '9,9,9', 'شهران أو أيام مختلفة أو يوم >28: لا تغيير');

  // ---- أخطاء الصفحة ----
  eq(errs.filter(e => !/Failed to load|market|data\//.test(e)).length, 0, 'لا أخطاء صفحة', errs);
} catch (e) { console.log('EXC', e.stack || e.message); }
const f = done(); await close(); process.exit(f ? 1 : 0);
