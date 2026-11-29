// f1-v4.16 البند B: الدين بالدولار — الواجهة والحساب وصافي الثروة والنسخة (بيانات تجريبية فقط)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, txt, errs, close } = await open(DIR, PORT);
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); });
const setF = (lbl, v, root = '#app') => ev(([l, v, r]) => { const w = [...document.querySelectorAll(r + ' label.f')].filter(x => !x.hidden).find(x => x.firstChild.textContent.startsWith(l)); const c = w.querySelector('input,select'); c.value = v; c.dataset.touched = '1'; c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input')); }, [lbl, v, root]);
const click = t => ev(t => [...document.querySelectorAll('#app button')].find(b => b.textContent === t).click(), t);
try {
  const A = await seed(ev); await clr();
  const s0 = await ev(u => ({ s: E.snap(S), u: E.bal(S, u) }), A.usd);
  // ---- اقتراض 300$ إلى حساب الدولار من الواجهة ----
  await ev(() => go('more', 'debts')); await W(300);
  ok((await txt()).includes('بالدينار أو بالدولار، من أي حساب'), 'نص العملة');
  await setF('النوع', 'borrowed'); await setF('الشخص', 'سامر'); await setF('عملة الدين', 'USD'); await W(50);
  await setF('المبلغ (دولار)', '300'); await setF('يدخل إلى', A.c); await W(50);
  ok(await ev(() => [...document.querySelectorAll('#app label.f')].some(x => !x.hidden && x.querySelector('input') && x.querySelector('input').value.includes('بسعرك المعتمد'))), 'يظهر سعر التحويل المعتمد عند اختلاف العملة');
  await setF('يدخل إلى', A.usd); await W(50);
  ok(await ev(() => ![...document.querySelectorAll('#app label.f')].some(x => !x.hidden && x.querySelector('input') && x.querySelector('input').value.includes('بسعرك المعتمد'))), 'لا سطر تحويل عند نفس العملة'); await click('سجّل'); await W(500);
  let D = await ev(() => L.debts(S).find(d => d.person === 'سامر'));
  ok(D && D.cur === 'USD' && D.amtN === 30000 && D.remN === 30000, 'دين بالدولار 300$', D);
  const r0 = await ev(() => S.rate); eq(D.remaining, await ev(n => E.usdToIqd(n, S.rate), 30000), 'المقابل بالدينار بسعرك المعتمد');
  let s1 = await ev(u => ({ s: E.snap(S), u: E.bal(S, u) }), A.usd);
  eq(s1.u - s0.u, 30000, 'دخل 300$ حساب الدولار'); eq(s1.s.nw, s0.s.nw, 'صافي الثروة لا يتغير بالاقتراض'); eq(s1.s.liab - s0.s.liab, D.remaining, 'الالتزامات +المقابل');
  ok(await ev(() => E.identity(E.snap(S))), 'الهوية الدفترية');
  const t = await txt(); ok(t.includes('عليّ لـ سامر ($)') && t.includes('$300.00'), 'الدين بعملته', t.slice(0, 400));
  const eqv = () => ev(id => { const e = document.querySelector('[data-debt="' + id + '"] .eqv'); return e ? e.textContent : null; }, D.id);
  let q = await eqv(); ok(q && q.includes('≈') && q.includes('بسعرك المعتمد اليوم') && !q.includes('عن يوم الدين'), 'سطر المقابل بالدينار تحته', q);
  // ---- تغيّر سعر الصرف: الدين بالدولار بسعر اليوم، وصافي الثروة متوازن (الأصل والالتزام بالدولار نفسه) ----
  await ev(() => act(() => L.setRate(S, L.today(), 16000000))); let s2 = await ev(() => E.snap(S));
  D = await ev(() => L.debts(S).find(d => d.person === 'سامر')); eq(D.remaining, 480000, 'المتبقي بالدينار بسعر 1600'); eq(D.remN, 30000, 'الدين نفسه لا يتغير: 300$');
  await ev(() => go('more', 'debts')); await W(300); q = await eqv(); ok(q && q.includes('480,000') && q.includes('▲') && q.includes('عن يوم الدين'), 'السطر يبيّن الزيادة عن يوم الدين', q);
  ok(await ev(id => document.querySelector('[data-debt="' + id + '"] .r').textContent.includes('$300.00'), D.id), 'الرقم الأساسي باقٍ $300.00');
  ok(await ev(() => E.identity(E.snap(S))), 'الهوية بعد تغيّر السعر');
  // ---- سداد جزئي 120$ من الواجهة ----
  await ev(id => go('more', 'debts', { id }), D.id); await W(300);
  ok((await txt()).includes('المتبقي $300.00'), 'المتبقي بالدولار في شاشة السداد');
  eq(await ev(() => [...document.querySelectorAll('#app label.f')].find(x => x.textContent.startsWith('المبلغ (دولار)')).querySelector('input').value), '300', 'المبلغ الافتراضي بالدولار');
  ok(await ev(() => { const s = [...document.querySelectorAll('#app label.f')].find(x => x.textContent.startsWith('يُدفع من')).querySelector('select'); const o = [...s.options].map(o => o.textContent); return o.some(t => t.includes('($)')) && o.some(t => !t.includes('($)')); }), 'السداد من حساب دينار أو دولار');
  await setF('المبلغ (دولار)', '120'); await setF('يُدفع من', A.usd); await click('سجّل السداد'); await W(500);
  D = await ev(() => L.debts(S).find(d => d.person === 'سامر')); eq(D.remN, 18000, 'المتبقي 180$'); eq(D.paidN, 12000, 'المسدّد 120$');
  ok(await ev(() => E.identity(E.snap(S)) && L.integrity(S, L.today()).length === 0), 'الهوية والسلامة بعد السداد');
  // ---- رسوم بالدولار + السداد الكامل ----
  await ev(([id, u]) => act(() => L.debtRepay(S, { id, date: L.today(), amount: 18000, acct: u, fee: 500 })), [D.id, A.usd]);
  D = await ev(() => L.debts(S).find(d => d.person === 'سامر')); ok(D.settled, 'سُدّد بالكامل');
  eq(await ev(() => S.post.filter(p => p.a === 'c_fee').reduce((t, p) => t + p.iqd, 0)), 8000, 'الرسوم 5$ مصروفاً بالدينار (1600)');
  // ---- الرفض ----
  const bad = async (f, m) => { const e = await ev(f_ => { try { new Function('return ' + f_)()(); return null; } catch (e) { return e.message; } }, f.toString()); ok(e && e.includes(m), 'يرفض: ' + m, e); };
  await bad(`() => L.debtNew(S, { date: L.today(), dir: 'lent', person: 'x', amount: 100, acct: 'gold', cur: 'USD' })`, 'بالدينار أو بالدولار');
  // ---- بين العملتين: دين بالدولار يُسدَّد من حساب الدينار بسعرك المعتمد، ودين بالدينار من حساب الدولار ----
  const x1 = await ev(async ([c]) => { let id; await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'borrowed', person: 'مختلط', amount: 10000, acct: c, cur: 'USD' }); }); return id; }, [A.c]);
  let c0 = await ev(c => E.bal(S, c), A.c); await ev(id => go('more', 'debts', { id }), x1); await W(300);
  await setF('المبلغ (دولار)', '40'); await setF('يُدفع من', A.c); await W(50);
  ok(await ev(() => [...document.querySelectorAll('#app label.f')].some(x => !x.hidden && x.querySelector('input') && x.querySelector('input').value.includes('100$ = 160,000'))), 'سطر التحويل يذكر سعرك المعتمد (100$ = 160,000)');
  await click('سجّل السداد'); await W(500);
  eq(c0 - await ev(c => E.bal(S, c), A.c), 64000, 'سداد 40$ من حساب الدينار = 64,000 بسعرك المعتمد'); eq(await ev(id => L.debts(S).find(d => d.id === id).remN, x1), 6000, 'المتبقي 60$');
  const x2 = await ev(async u => { let id; await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'lent', person: 'بالدينار', amount: 160000, acct: u }); }); return id; }, A.usd);
  eq(await ev(u => S.post.filter(p => p.tx === S.tx.length && p.a === u)[0].n, A.usd), -10000, 'دين 160,000 د.ع من حساب الدولار = 100$');
  ok(await ev(() => E.identity(E.snap(S)) && L.integrity(S, L.today()).length === 0), 'الهوية والسلامة بين العملتين');
  // ---- خلل قديم مُصلَح: التراجع عن اقتراض بالدينار بعد سداد جزء منه يُرفض ----
  const ib = await ev(async c => { let id; await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'borrowed', person: 'قديم2', amount: 100000, acct: c }); L.debtRepay(S, { id, date: L.today(), amount: 30000, acct: c }); }); return S.tx.find(t => t.meta && t.meta.debt === id && t.type === 'borrow').id; }, A.c);
  const n1 = await ev(() => S.tx.length); await ev(id => act(() => L.undo(S, id, L.today())), ib); eq(await ev(() => S.tx.length), n1, 'تراجع يجعل الدين سالباً يُرفض');
  await bad(`() => L.debtRepay(S, { id: '${D.id}', date: L.today(), amount: 1, acct: '${A.usd}' })`, 'أكبر');
  // ---- إقراض بالدولار: ذمة لي، لا تظهر كحساب دولار ----
  const lid = await ev(async u => { let id; await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'lent', person: 'رامي', amount: 5000, acct: u, cur: 'USD' }); }); return id; }, A.usd);
  ok(await ev(id => !L.usdInfo(S).some(x => x.id === id), lid), 'الذمة بالدولار ليست ضمن حسابات الدولار');
  eq(await ev(() => L.usdDebtNet(S)), await ev(() => L.debts(S).filter(d => d.cur === 'USD').reduce((t, d) => t + (d.dir === 'lent' ? d.remN : -d.remN), 0)), 'صافي الديون بالدولار');
  // ---- التراجع عن الاقتراض بعد صرف الدولار يُرفض ولا يكسر البيانات ----
  const bid = await ev(async u => { let id; await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'borrowed', person: 'وليد', amount: 1000000, acct: u, cur: 'USD' }); }); return id; }, A.usd);
  await ev(([u, c]) => act(() => L.transfer(S, { date: L.today(), from: u, to: c, amount: E.bal(S, u), amount2: 100000 })), [A.usd, A.c]);
  const btx = await ev(id => S.tx.find(t => t.meta && t.meta.debt === id && t.type === 'borrow').id, bid);
  const n0 = await ev(() => S.tx.length); await ev(id => act(() => L.undo(S, id, L.today())), btx); await W(200);
  eq(await ev(() => S.tx.length), n0, 'التراجع رُفض بلا أثر'); ok(await ev(() => { try { E.snap(S); return L.integrity(S, L.today()).length === 0; } catch (e) { return false; } }), 'البيانات سليمة');
  // ---- إقراض دولار من حسابك واسترداده: لا ربح وهمي (الكلفة تُنقل كما هي) ----
  const lr = await ev(async u => { await act(() => L.transfer(S, { date: L.today(), from: Object.values(S.acc).find(a => a.name === 'نقد').id, to: u, amount: 320000, amount2: 20000 })); const s0 = E.snap(S); let id;
    await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'lent', person: 'لا-ربح', amount: 10000, acct: u, cur: 'USD' }); }); const s1 = E.snap(S);
    await act(() => L.debtRepay(S, { id, date: L.today(), amount: 10000, acct: u })); const s2 = E.snap(S); return [s1.real - s0.real, s2.real - s0.real, s2.nwc - s0.nwc]; }, A.usd);
  eq(JSON.stringify(lr), '[0,0,0]', 'إقراض الدولار واسترداده لا يُحدث ربحاً أو خسارة');
  // ---- «حذف السجل» مع ديون بالدولار: الأرصدة وصافي الثروة (السوقي وبالتكلفة) كما هي ----
  const cl = await ev(() => { try { const { C } = compactLog(), s0 = E.snap(S), s1 = E.snap(C); return [s1.nw === s0.nw, s1.nwc === s0.nwc, JSON.stringify(L.debts(C).map(d => d.remN)) === JSON.stringify(L.debts(S).map(d => d.remN))]; } catch (e) { return e.message; } });
  ok(Array.isArray(cl) && cl.every(Boolean), 'حذف السجل يحفظ الديون بالدولار وصافي الثروة بنوعيه', cl);
  // ---- «تحليلاتي»: خط الثروة اليوم = صافي الثروة ----
  eq(await ev(() => wealthAt(L.today()).nw), await ev(() => E.snap(S).nw), 'خط ثروتك يطابق صافي الثروة مع دين بالدولار');
  // ---- النسخة والاستعادة ----
  const rt = await ev(async () => { const be = FStore.mem(); await FStore.replaceAll(be, FStore.dump(S)); const S2 = await FStore.load(be); return [JSON.stringify(E.snap(S2)) === JSON.stringify(E.snap(S)), JSON.stringify(L.debts(S2)) === JSON.stringify(L.debts(S))]; });
  ok(rt[0] && rt[1], 'الحفظ والتحميل', rt);
  // ---- دين بالدينار كما كان ----
  const iq = await ev(async c => { let id; await act(() => { id = L.debtNew(S, { date: L.today(), dir: 'lent', person: 'قديم', amount: 50000, acct: c }); }); return L.debts(S).find(d => d.id === id); }, A.c);
  ok(iq.cur === 'IQD' && iq.remaining === 50000 && iq.remN === 50000, 'الدين بالدينار كما هو', iq);
  await ev(() => go('more', 'debts')); await W(300);
  const qi = await ev(id => { const e = document.querySelector('[data-debt="' + id + '"] .eqv'); return e ? e.textContent : null; }, iq.id); ok(qi && qi.includes('≈ $') && qi.includes('بسعرك المعتمد اليوم'), 'دين بالدينار: تحته مقابله بالدولار', qi);
  await ev(() => go('more', 'debts')); await W(300); ok((await txt()).includes('لي عند قديم'), 'يظهر في القائمة');
} catch (e) { ok(false, 'CRASH ' + e.message.slice(0, 200)); }
ok(!errs.length, 'no JS errors', errs.slice(0, 3));
await close(); process.exit(done() ? 1 : 0);
