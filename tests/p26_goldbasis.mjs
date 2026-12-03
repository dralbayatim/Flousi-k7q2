// f1-v4.16 البند E: أساس قيمة الذهب في «تحليلاتي» = القيمة الحالية بسعر الأونصة المعتمد بلا مصنعية (بيانات تجريبية فقط)
import { open, seed, T } from './lib.mjs';
const [DIR, PORT] = process.argv.slice(2); const { ok, eq, done } = T();
const { page, ev, W, txt, errs, close } = await open(DIR, PORT);
const clr = () => ev(() => { document.querySelectorAll('.cpanel').forEach(p => p._close && p._close('x')); });
try {
  await seed(ev); await clr();
  const r = await ev(() => { const P = L.pieces(S).filter(p => p.held), al = FM.alloc(S), part = n => (al.parts.find(p => p.n === n) || {}).v || 0, mn = FM.metalsNow(S), s = E.snap(S);
    const theoG = P.filter(p => p.metal === 'G').reduce((t, p) => t + E.metalIqd(p.mg, p.fine, S.price.G, S.rate), 0), theoS = P.filter(p => p.metal === 'S').reduce((t, p) => t + E.metalIqd(p.mg, p.fine, S.price.S, S.rate), 0);
    const cost = P.reduce((t, p) => t + p.cost, 0), w = wealthAt(L.today());
    return { g: part('ذهب'), s: part('فضة'), theoG, theoS, mn, snapG: s.gold, snapS: s.silver, cost, wm: w.metals, theo: al.metalsTheo }; });
  ok(r.mn && r.mn.gold > 0, 'نبض السوق متاح (لتأكيد أن الأساس ليس منه)', r.mn);
  eq(r.g, r.theoG, 'الذهب في توزيع الأصول = سعر الأونصة المعتمد'); eq(r.s, r.theoS, 'الفضة كذلك');
  eq(r.g, r.snapG, 'مطابق لصافي الثروة في المحرك (ذهب)'); eq(r.s, r.snapS, 'مطابق (فضة)');
  ok(r.g !== r.mn.gold, 'ليس قيمة نبض السوق', [r.g, r.mn.gold]); ok(r.g + r.s !== r.cost, 'ليس كلفة الشراء (المصنعية)', [r.g + r.s, r.cost]);
  eq(r.wm, r.theoG + r.theoS, '«خط ثروتك» اليوم بالأساس نفسه'); eq(r.theo, r.theoG + r.theoS, 'metalsTheo');
  // تغيير السعر المعتمد يغيّر القيمة في تحليلاتي، وتغيّر نبض السوق لا يغيّرها
  const r2 = await ev(async () => { await act(() => L.setPrices(S, L.today(), { G: 400000 })); const g1 = FM.alloc(S).parts.find(p => p.n === 'ذهب').v;
    const ind0 = FN.ind; FN.ind = id => { const o = ind0(id); return id === 'xau_usd' && o ? { ...o, value: o.value * 1.3 } : o; }; DGEN++; const g2 = FM.alloc(S).parts.find(p => p.n === 'ذهب').v; FN.ind = ind0; DGEN++;
    const exp = L.pieces(S).filter(p => p.held && p.metal === 'G').reduce((t, p) => t + E.metalIqd(p.mg, p.fine, 400000, S.rate), 0); return { g1, g2, exp }; });
  eq(r2.g1, r2.exp, 'بالسعر المعتمد الجديد'); eq(r2.g2, r2.g1, 'نبض السوق لا يغيّر الأساس');
  // النص في تحليلاتي
  await ev(() => go('insights', 'tm')); await W(500);
  const t = await ev(() => (document.querySelector('[data-gbasis]') || {}).textContent || '');
  ok(t.includes('بسعر الأونصة المعتمد') && t.includes('بلا مصنعية') && t.includes('للمقارنة فقط'), 'شرح الأساس', t);
  ok(!(await txt()).includes('بقيمة البيع المحسوبة الآن من نبض السوق'), 'النص القديم أُزيل');
} catch (e) { ok(false, 'CRASH ' + e.message.slice(0, 200)); }
ok(!errs.length, 'no JS errors', errs.slice(0, 3));
await close(); process.exit(done() ? 1 : 0);
