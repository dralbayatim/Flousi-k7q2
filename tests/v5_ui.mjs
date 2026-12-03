// f1-v5: اختبار الواجهة الجديدة من طرف لطرف (متصفح حقيقي): المعالجات بثلاث خطوات، الدخل الثابت وإغلاق الشهر، الجمعية، القسط، الادخار، الديون،
// الأصول، المعادن، وضع التعديل بالسحب، حارس الخروج، ذاكرة التبويب، الرجوع من الإعدادات، وزر الأسعار خارج الصفحة المتحركة.
import { open, seed, T as TT } from './lib.mjs';
const R = process.argv[2] || '/home/claude/repo', PORT = +(process.argv[3] || 9420);
const t = TT(), { ok, eq } = t;
const X = await open(R, PORT, { time: '2026-12-03T12:00:00+03:00' }); const { ev, W, txt, errs, page } = X;
try {
  const ids = await seed(ev); await W(300);
  const click = async (sel, has) => { const l = has ? page.locator(sel, { hasText: has }).first() : page.locator(sel).first(); await l.click(); await W(180); };
  const pad = async s => { for (const k of s) await click('.qpad button', k === '0' ? '0' : k); };
  const padN = async s => { for (const k of s) await page.locator('.qpad button').filter({ hasText: new RegExp('^' + k + '$') }).first().click(); await W(120); };
  const next = () => click('.wznav .wzn'), bal = id => ev(i => E.bal(S, i), id), v = () => ev(() => view.tab + '/' + (view.sub || ''));
  // ---- 1) مصروف بثلاث خطوات ----
  await ev(() => go('home')); await W(150); await click('.qhome button', 'مصروف'); ok((await v()) === 'ops/', 'مصروف يفتح المعالج');
  ok(await page.locator('.wzdots i').count() === 3, 'ثلاث خطوات'); await next(); ok((await txt()).includes('اكتب المبلغ') || (await ev(() => WZ.exp.i)) === 0, 'لا تقدّم بلا مبلغ');
  const c0 = await bal(ids.c); await padN('45000'); await next(); await click('.qcats button[data-cat="c_food"]'); await click('[data-acct="' + ids.c + '"]'); await next();
  ok(!(await page.locator('.wzc').count()), 'لا «استشر» لمصروف صغير'); await next(); await W(300);
  eq(await bal(ids.c), c0 - 45000, 'المصروف سُجّل من النقد'); ok((await v()) === 'home/', 'يعود إلى الرئيسية');
  // مصروف كبير: «استشر» ثم «حفظ» من اللوحة
  await click('.qhome button', 'مصروف'); await padN('300'); await click('.qpad button', '000'); await next(); await next();
  ok(await page.locator('.wzc').count() === 1, '«استشر» لمصروف 300,000'); await click('.wzc'); ok(await page.locator('#consultp').count() === 1, 'لوحة الاستشارة');
  ok((await page.locator('#consultp').textContent()).includes('المتاح للصرف'), 'الاستشارة من الأرقام'); const n0 = await ev(() => S.tx.length); await click('#consultp button', 'تعديل'); eq(await ev(() => S.tx.length), n0, 'الاستشارة لا تسجّل');
  await click('.wzx'); await W(150);
  // ---- 2) الدخل الثابت وإغلاق الشهر ----
  await click('.qhome button', 'دخل'); ok((await txt()).includes('راتب المستشفى'), 'بطاقة الدخل الثابت'); ok((await txt()).includes('متأخر'), 'ديسمبر لم يُستلم: متأخر يوماً');
  await ev(() => { S.x.incs[0].last = '2026-11'; }); await ev(() => render()); await W(150);
  await click('[data-inc] button', 'استلمت'); ok(await page.locator('#recvp').count() === 1, 'لوحة «استلمت»'); await click('#recvp button', 'نعم، ابدأ'); await W(300);
  ok((await v()) === 'ops/' && (await txt()).includes('إغلاق الشهر'), 'بدأ إغلاق الشهر'); const inc0 = await ev(() => L.monthReport(S, '2026-12').income); eq(inc0, 0, 'الراتب لا يُضاف قبل الإتمام');
  // الخروج ثم العودة من الرئيسية
  await click('.wzx'); await W(200); ok((await txt()).includes('إغلاق الشهر لم يكتمل'), 'تنبيه في الرئيسية'); await click('.rbanner button', 'أكمله'); await W(200);
  let guard = 0; const atEnd = async () => (await page.locator('.wzbody h2', { hasText: 'الخلاصة' }).count()) > 0;
  while (!(await atEnd()) && guard++ < 14) { if (process.env.DBG) console.log('PAGE', (await page.locator('.wzbody').textContent()).slice(0, 160)); const b = page.locator('.rbtns button', { hasText: 'سدد' }); if (await b.count()) await b.first().click(); else await next(); await W(250); }
  ok(await atEnd(), 'وصل إلى الخلاصة'); await click('.wznav .wzn', 'إتمام'); await W(400);
  eq(await ev(() => L.monthReport(S, '2026-12').income), 1200000, 'الراتب سُجّل عند الإتمام'); eq(await ev(() => S.x.round), null, 'انتهت الجولة'); eq(await ev(() => S.x.incs[0].last), '2026-12', 'استُلم ديسمبر');
  ok(await ev(() => !!S.x.closed['2026-11']), 'أُغلق نوفمبر'); ok(await ev(() => FPL.dueNow(S).filter(x => x.k === 'inst').length === 0), 'القسط دُفع في الجولة');
  // ---- 3) الجمعية ----
  await ev(() => { wzReset('jamnew'); go('accts', 'jamnew'); }); await W(200);
  await page.locator('.wzbody input').first().fill('جمعية العمل'); await page.locator('.wzbody input.amtin').fill('100000'); await W(100);
  for (let i = 0; i < 6; i++) await click('.stepper button', '−'); await next(); // 4 مشتركين
  const ins = page.locator('.jrow > input:not(.jpart)'); eq(await ins.count(), 4, 'أربعة صفوف'); for (let i = 0; i < 4; i++) await ins.nth(i).fill(['أحمد', 'باسم', 'أنا', 'دلال'][i]);
  await page.locator('.jrow .jsh').nth(2).click(); await page.locator('.jrow .jsh').nth(2).click(); await W(120); await page.locator('.jpart').fill('أخي'); await next();
  await click('.jpick button[data-row="2"]'); ok((await txt()).includes('50,000'), 'نصف السهم يدفع 50,000'); ok((await txt()).includes('150,000'), 'نصف السهم يستلم 150,000 (4×100,000÷2 − 50,000)');
  await click('.wznav .wzn', 'تم وحفظ'); await W(300); ok((await v()) === 'accts/jam', 'صفحة الجمعية'); ok(await page.locator('.jl.me').count() === 1, 'صفّي بارز');
  const c1 = await bal(ids.c); await page.locator('.jl.now button', { hasText: 'ادفع' }).click(); await W(150); await page.locator('#jamact [data-k="' + ids.c + '"]').click(); await W(80); await click('#jamact button', 'نعم'); await W(300);
  eq(await bal(ids.c), c1 - 50000, 'دفع قسط الجمعية'); ok(await page.locator('.jl.now.paid').count() === 1, 'الأخضر بعد الدفع');
  await ev(() => go('accts')); await W(200); ok((await page.locator('[data-jam]').first().textContent()).includes('دفعت هذا الشهر'), 'البطاقة الصغيرة: دفعت');
  // ---- 4) القسط ----
  await ev(() => { wzReset('instnew'); go('accts', 'instnew'); }); await W(150); await page.locator('.wzbody input').nth(0).fill('ثلاجة'); await page.locator('.wzbody input').nth(1).fill('محل الأمين'); await next();
  await page.locator('.wzbody input.amtin').fill('150000'); await W(80); await click('.wznav .wzn', 'حفظ'); await W(300); ok((await txt()).includes('ثلاجة · محل الأمين'), 'القسط في القائمة');
  // ---- 5) الادخار: هدف مفتوح ثم ذهب دوري ----
  await ev(() => { wzReset('goalnew'); go('accts', 'goalnew'); }); await W(150); await page.locator('.wzbody input').last().fill('ادفع لنفسك أولاً'); await next(); await page.locator('.wzbody input.amtin').fill('200000'); await W(60);
  await click('.wznav .wzn', 'حفظ'); await W(300); ok((await v()) === 'accts/goal', 'صفحة الهدف'); const nw0 = await ev(() => L.panel(S).nw);
  await click('#app button', 'ادّخر الآن'); await page.locator('#gmove input').fill('200000'); await click('#gmove button', 'نعم'); await W(300); eq(await ev(() => L.panel(S).nw), nw0, 'الادخار لا يغيّر الثروة');
  await ev(() => { wzReset('goalnew'); go('accts', 'goalnew'); }); await W(150); await click('.wzbody button', 'شراء ذهب دوري'); await page.locator('.wzbody input').last().fill('ذهب كل شهر'); await next();
  await page.locator('.wzbody input.amtin').fill('500000'); await click('.evb', '3'); await click('.wznav .wzn', 'حفظ'); await W(300);
  const gid = await ev(() => view.p.id); const c2 = await bal(ids.c); await click('#app button', 'اشتريت'); ok(await ev(() => !!SHEET && SHEET.sub === 'pbuy'), 'اشتريت يفتح شراء قطعة');
  await page.locator('.wzbody input.amtin').fill('3.5'); await next(); await page.locator('.wzbody input.amtin').fill('1000000'); await page.locator('.wzbody [data-acct="' + ids.c + '"]').click(); await W(80); await next(); await click('.wznav .wzn', 'حفظ'); await W(400);
  eq(await bal(ids.c), c2 - 1000000, 'الذهب الدوري: المبلغ الفعلي من السيولة'); ok(await ev(g => FPL.goldPlan(S.x.goalsDef.find(x => x.id === g)).now.buy !== null, gid), 'سُجّل شراء هذه المرة');
  // ---- 6) الدين ----
  await ev(() => { wzReset('debtnew'); go('accts', 'debtnew'); }); await W(150); await click('.wzbody button', 'اقترضتُ'); await page.locator('.wzbody input').last().fill('علیّ'); await next();
  ok((await txt()).includes('علي') && (await ev(() => WZ.debtnew.i)) === 0, 'اسم مكرر تقريباً يُرفض'); await page.locator('.wzbody input').last().fill('خالد'); await next(); await page.locator('.wzbody input.amtin').fill('250000'); await page.locator('.wzbody [data-k="' + ids.c + '"]').click(); await W(80); await next(); await click('.wznav .wzn', 'حفظ'); await W(300);
  ok((await v()) === 'accts/person', 'صفحة الشخص'); ok(await ev(() => L.debts(S).some(d => d.person === 'خالد' && d.dir === 'borrowed' && d.remaining === 250000)), 'الدين سُجّل');
  // ---- 7) أصل: إضافة ثم بيع ----
  await ev(() => { wzReset('assetnew'); go('accts', 'assetnew', { card: 'oth' }); }); await W(150); await page.locator('.wzbody input').fill('أرض الكوت'); await next(); await page.locator('.wzbody input.amtin').fill('20000000'); await W(60); await click('.wznav .wzn', 'حفظ'); await W(300);
  const land = await ev(() => view.p.id); eq(await bal(land), 20000000, 'الأصل بقيمته'); ok(await ev(() => L.integrity(S).length === 0), 'السلامة بعد الأصل');
  await ev(l => go('accts', 'assetsell', { id: l }), land); await W(150); await page.locator('.wzbody input.amtin').fill('21000000'); await W(60); await next(); await click('.wznav .wzn', 'حفظ'); await W(150); await click('#askp button', 'نعم'); await W(300);
  eq(await bal(land), 0, 'بِيع الأصل'); ok(await ev(l => !!S.acc[l].sold, land), 'في الأرشيف');
  // ---- 8) وضع التعديل: السحب، الحارس، الحفظ ----
  await page.setViewportSize({ width: 390, height: 2600 }); await ev(() => go('accts')); await W(200); await click('button.wedit'); ok((await txt()).includes('حفظ التعديلات'), 'وضع التعديل');
  const order0 = await page.locator('.wcards > .wc').evaluateAll(e => e.map(x => x.dataset.card)); const h1 = page.locator('.wc[data-card="' + order0[2] + '"] .whandle'), b1 = await h1.boundingBox(), t0 = await page.locator('.wc[data-card="' + order0[0] + '"]').boundingBox();
  await page.mouse.move(b1.x + 5, b1.y + 5); await page.mouse.down(); for (let i = 1; i <= 12; i++) { await page.mouse.move(b1.x + 5, b1.y + 5 - (b1.y - t0.y - 10) * i / 12); await W(30); } await page.mouse.up(); await W(200);
  const order1 = await ev(() => WED.order.slice(0, 3)); ok(order1[0] === order0[2] || order1[1] === order0[2], 'السحب غيّر الترتيب', [order0, order1]);
  await page.locator('nav button', { hasText: 'الرئيسية' }).click(); await W(200); ok(await page.locator('#leavep').count() === 1, 'الحارس يسأل قبل الخروج'); await click('#leavep button', 'العودة'); ok((await v()) === 'accts/', 'العودة إلى أموالي');
  await click('.wedbar button', 'حفظ التعديلات'); await W(300); const saved = await ev(() => S.x.set.wlay.order.slice(0, 3)); ok(saved.join() === order1.join(), 'حُفظ الترتيب');
  await page.setViewportSize({ width: 390, height: 844 });
  // ---- 9) ذاكرة التبويب ----
  await ev(() => go('accts', 'save')); await W(150); await page.locator('nav button', { hasText: 'الرئيسية' }).click(); await W(150); await page.locator('nav button', { hasText: 'أموالي' }).click(); await W(150);
  eq(await v(), 'accts/save', 'العودة تعيد البطاقة المفتوحة'); await page.locator('nav button', { hasText: 'أموالي' }).click(); await W(150); eq(await v(), 'accts/', 'ضغطة ثانية تعيد الرئيسية لأموالي');
  // ---- 10) الإعدادات: الرجوع إلى المصدر، وزر الأسعار ----
  await ev(() => go('insights')); await W(150); await page.locator('button.gear').click(); await W(150); await page.locator('#app .back').click(); await W(150); eq(await v(), 'insights/', 'رجوع الإعدادات يعيد إلى تحليلاتي');
  await ev(() => go('nabd')); await W(300); ok(await ev(() => !!document.getElementById('fabw') && !document.querySelector('#app .fabw')), 'زر الأسعار خارج الصفحة'); await ev(() => go('home')); await W(150); ok(await ev(() => !document.getElementById('fabw')), 'الزر يختفي خارج نبض السوق');
  // ---- 10ب) تعديل عملية بثلاث خطوات، والأسهم بخطوات، وتحويل رابط الجمعيات القديمة ----
  { const tid = await ev(() => S.tx.slice().reverse().find(t => t.type === 'expense' && !t.voided && !t.reverses && !(t.meta && (t.meta.jam || t.meta.inst))).id), a0 = await ev(i => { const p = S.post.find(x => x.tx === i && S.acc[x.a].kind === 'asset'); return [p.a, -p.n]; }, tid);
    const b0 = await bal(a0[0]); await ev(i => { wzReset('edit:' + i); go('ops', 'edit', { id: i, back: { kind: 'log' } }); }, tid); await W(200);
    eq(await page.locator('.wzdots i').count(), 3, 'تعديل العملية: ثلاث خطوات'); ok((await page.locator('.qamt b').textContent()).replace(/,/g, '') === String(a0[1]), 'المبلغ الأصلي معبّأ');
    for (let i = 0; i < 12; i++) await page.locator('.qpad button[aria-label="مسح"]').click(); await padN('1234'); await next(); ok(await page.locator('.qcats button.on').count() >= 1, 'الفئة الأصلية مختارة'); await next();
    ok((await txt()).includes('كانت') && (await txt()).includes('تصبح'), 'الخلاصة: كانت وتصبح'); await click('.wznav .wzn', 'احفظ التعديل'); ok(await page.locator('#askp').count() === 1, 'تأكيد بنعم أو لا'); await click('#askp button', 'نعم، احفظ'); await W(300);
    ok(await ev(i => S.tx.find(t => t.id === i).voided, tid), 'القديمة معكوسة'); eq(await bal(a0[0]), b0 + a0[1] - 1234, 'الرصيد بعد التعديل'); ok((await txt()).includes('السجل'), 'يعود إلى السجل'); }
  { const jt = await ev(() => { const t = S.tx.find(t => t.type === 'expense' && !t.voided && !t.reverses && t.meta && t.meta.jam); return t ? t.id : null; });
    if (jt) { const m0 = await ev(i => JSON.stringify(S.tx.find(t => t.id === i).meta), jt); await ev(i => { wzReset('edit:' + i); go('ops', 'edit', { id: i, back: { kind: 'log' } }); }, jt); await W(200); await next(); await next(); await click('.wznav .wzn', 'احفظ التعديل'); await click('#askp button', 'نعم، احفظ'); await W(300);
      eq(await ev(() => JSON.stringify(S.tx[S.tx.length - 1].meta)), m0, 'تعديل دفعة الجمعية يحفظ ربطها'); } else ok(false, 'لا دفعة جمعية للاختبار'); }
  { const c1 = await bal(ids.c); await ev(() => stockGo('new')); await W(200); eq(await page.locator('.wzdots i').count(), 3, 'سهم جديد: ثلاث خطوات');
    await page.locator('.wzbody input').first().fill('شركة اختبار'); await next(); const ii = page.locator('.wzbody input.amtin'); await ii.nth(0).fill('10'); await ii.nth(1).fill('5000'); await W(100); await next();
    await click('[data-acct="' + ids.c + '"]'); await next(); await W(300); const sk = await ev(() => FSK.view(S).find(x => S.acc[x.id].name === 'شركة اختبار'));
    ok(sk && sk.qty === 10000 && sk.cost === 50000, 'السهم: 10 أسهم بتكلفة 50,000', sk); eq(await bal(ids.c), c1 - 50000, 'دُفع من النقد');
    await ev(i => stockGo('sell', i), sk.id); await W(200); eq(await page.locator('.wzdots i').count(), 3, 'بيع: ثلاث خطوات'); await page.locator('.wzbody input.amtin').nth(1).fill('6000'); await W(100); await next(); await click('[data-acct="' + ids.c + '"]'); await next();
    await click('.wznav .wzn', 'أكّد البيع'); await click('#askp button', 'نعم، بِع'); await W(300); const s2 = await ev(i => FSK.view(S).find(x => x.id === i), sk.id);
    ok(s2.qty === 0 && s2.realized === 10000, 'البيع: محقق 10,000', s2); eq(await bal(ids.c), c1 + 10000, 'النقد بعد البيع');
    await ev(i => stockGo('price', i), sk.id); await W(150); ok(await page.locator('.wz').count() === 1, 'تحديث السعر معالج'); await click('.wzx');
    await ev(() => stockGo('divnew')); await W(150); eq(await page.locator('.wzdots i').count(), 3, 'التوزيع: ثلاث خطوات'); await click('.wzx'); }
  await ev(() => go('more', 'jams')); await W(200); eq(await v(), 'accts/', 'رابط الجمعيات القديم يفتح «أموالي»');
  ok(!(await ev(() => MORE.find(x => x[0] === 'jams')[1])).includes('القديم'), 'لا «النظام القديم»');
  // ---- 11) سلامة نهائية ----
  ok(await ev(() => L.integrity(S).length === 0 && E.identity(E.snap(S))), 'السلامة والهوية في النهاية', await ev(() => L.integrity(S)));
  ok(!errs.length, 'لا أخطاء JS', errs);
} catch (e) { ok(false, 'CRASH ' + (e.message || e).slice(0, 300)); }
await X.close(); process.exit(t.done() ? 1 : 0);
