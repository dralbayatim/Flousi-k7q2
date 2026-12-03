// f1-v4.16 البند D: توزيعات الأسهم — دخل عادي موسوم بالسهم، بلا مسّ للعدد أو التكلفة أو التقييم (بيانات تجريبية فقط)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, txt, errs, close } = await open(DIR, PORT);
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); });
try {
  const A = await seed(ev); await clr();
  const sid = await ev(async c => { let id; await act(() => { id = FSK.add(S, { name: 'آسيا سيل', cur: 'IQD' }); FSK.buy(S, { id, date: '2026-11-05', qty: 100000, price: 9000, from: c, paid: 900000 }); }); return id; }, A.c);
  const uid = await ev(async c => { let id; await act(() => { id = FSK.add(S, { name: 'AAPL', cur: 'USD' }); FSK.buy(S, { id, date: '2026-11-05', qty: 2000, price: 20000, from: c, paid: 610000, r: 15200000 }); }); return id; }, A.c);
  const before = await ev(id => ({ v: FSK.view(S).find(x => x.id === id), s: E.snap(S), cash: E.bal(S, Object.values(S.acc).find(a => a.name === 'نقد').id) }), sid);
  // ---- من الواجهة: زر «توزيعات الأسهم» ثم النموذج ----
  await ev(() => go('accts', 'stocks')); await W(300);
  const b = await ev(() => [...document.querySelectorAll('#app button')].find(x => x.textContent.includes('توزيعات الأسهم'))); ok(!!b, 'زر توزيعات الأسهم');
  await ev(() => [...document.querySelectorAll('#app button')].find(x => x.textContent.includes('توزيعات الأسهم')).click()); await W(300);
  ok((await txt()).includes('لا توزيعات بعد'), 'قائمة فارغة أولاً');
  // f1-v5: «+ توزيع جديد» ثم ثلاث خطوات: السهم والحساب ← المبلغ ← التاريخ
  const clickT = async t => { await ev(t => [...document.querySelectorAll('#app button,#wsheet button')].find(x => x.textContent.trim() === t).click(), t); await W(200); };
  await clickT('+ توزيع جديد'); eq(await ev(() => document.querySelectorAll('.wzdots i').length), 3, 'التوزيع بثلاث خطوات');
  await ev(id => document.querySelector('.wzbody button[data-k="' + id + '"]').click(), sid); await W(120); await ev(c => document.querySelector('.wzbody [data-acct="' + c + '"]').click(), A.c); await W(120);
  await clickT('التالي'); await page.locator('.wzbody input.amtin').fill('45000'); await W(100); await clickT('التالي'); await clickT('حفظ'); await W(400);
  const D = await ev(() => FSK.divs(S)); eq(D.length, 1, 'سُجّل توزيع واحد'); eq(D[0].iqd, 45000, 'المبلغ'); eq(D[0].stock, sid, 'موسوم بالسهم');
  const t = await ev(id => S.tx.find(x => x.id === id), D[0].tx); eq(t.type, 'income', 'دخل عادي'); ok(t.meta && t.meta.div === sid && !t.meta.stock, 'وسم div لا stock', t.meta);
  const after = await ev(id => ({ v: FSK.view(S).find(x => x.id === id), s: E.snap(S), cash: E.bal(S, Object.values(S.acc).find(a => a.name === 'نقد').id), src: S.acc.inc_div }), sid);
  eq(after.v.qty, before.v.qty, 'العدد لا يتغير'); eq(after.v.cost, before.v.cost, 'التكلفة لا تتغير'); eq(after.v.mkt, before.v.mkt, 'القيمة السوقية لا تتغير'); eq(after.v.divs, 45000, 'مجموع توزيعات السهم');
  eq(after.cash - before.cash, 45000, 'دخل الحساب'); eq(after.s.inc - before.s.inc, 45000, 'يُحسب دخلاً'); eq(after.s.nw - before.s.nw, 45000, 'صافي الثروة +المبلغ');
  ok(after.src && after.src.kind === 'income' && after.src.name === 'توزيعات الأسهم', 'مصدر الدخل «توزيعات الأسهم»');
  ok(await ev(() => E.identity(E.snap(S))), 'الهوية الدفترية'); eq(await ev(() => L.integrity(S, L.today()).length), 0, 'سلامة البيانات');
  ok((await txt()).includes('آسيا سيل · '), 'يظهر في السجل');
  await ev(() => go('accts', 'stocks')); await W(250); ok((await txt()).includes('توزيعات مستلمة'), 'يظهر تحت السهم');
  // ---- توزيع بالدولار لسهم دولاري إلى حساب دولار ----
  const r = await ev(async ([id, u]) => { await act(() => FSK.dividend(S, { id, date: '2026-11-20', amount: 1250, acct: u })); return FSK.divs(S, id)[0]; }, [uid, A.usd]);
  eq(r.native, 1250, 'بالسنت'); eq(r.iqd, await ev(() => E.usdToIqd(1250, L.rateAt(S, '2026-11-20'))), 'بالدينار بسعر يومه'); eq(await ev(id => FSK.qtyAt(S, id), uid), 2000, 'عدد السهم الدولاري كما هو');
  // ---- الرفض ----
  const bad = async (o, m) => { const e = await ev(o_ => { try { FSK.dividend(S, o_); return null; } catch (e) { return e.message; } }, o); ok(e && e.includes(m), 'يرفض: ' + m, e); };
  await bad({ id: sid, date: '2026-11-20', amount: 0, acct: A.c }, 'موجباً'); await bad({ id: sid, date: '2026-01-01', amount: 5, acct: A.c }, 'قبل بدء'); await bad({ id: 'nope', date: '2026-11-20', amount: 5, acct: A.c }, 'غير معروف');
  await bad({ id: sid, date: '2026-11-20', amount: 5, acct: A.home }, 'سيولة');
  // ---- التراجع من القائمة ----
  await ev(() => go('assets', 'stock', { mode: 'divs' })); await W(300);
  await ev(id => document.querySelector('[data-div="' + id + '"] button').click(), D[0].tx); await W(200); await ev(() => [...document.querySelectorAll('#askp button')].find(x => x.textContent.includes('نعم')).click()); await W(400);
  eq(await ev(id => FSK.divs(S, id).length, sid), 0, 'بعد التراجع لا توزيع'); eq(await ev(id => FSK.view(S).find(x => x.id === id).divs, sid), 0, 'المجموع صفر');
  eq(await ev(() => E.snap(S).inc), before.s.inc + r.iqd, 'الدخل يعود');
  // ---- النسخة والاستعادة: التوزيع والوسم يبقيان ----
  const rt = await ev(async () => { const be = FStore.mem(); await FStore.replaceAll(be, FStore.dump(S)); const S2 = await FStore.load(be); return { a: JSON.stringify(FSK.divs(S2)), b: JSON.stringify(FSK.divs(S)) }; }).catch(e => ({ err: e.message }));
  ok(rt.a && rt.a === rt.b, 'الحفظ والتحميل يحفظان التوزيعات', rt);
} catch (e) { ok(false, 'CRASH ' + e.message.slice(0, 200)); }
ok(!errs.length, 'no JS errors', errs.slice(0, 3));
await close(); process.exit(done() ? 1 : 0);
