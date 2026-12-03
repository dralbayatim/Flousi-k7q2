'use strict';
// ===== f1-v4.14: «تحليلاتي» — خط ثروتك، قبل أن تصرف، شهري، المستشار الموحّد، قراراتي =====
// كل ما هنا يُحسب من سجلك ولا يُخزَّن، عدا «قراراتي» (S.x.set.decs: سبب اختياري وتقييمك، لا يمس العمليات ولا القيود).
// ---- خط ثروتك: صافي الثروة نهاية كل شهر مقسّماً، بنفس طريقة المحرك (snapAt) حتى يطابق مجموعُه صافيَ الثروة المحفوظ ----
const WCOMP = [['cash', 'نقد وحسابات', 'var(--acc)'], ['usd', 'دولار', '#3b82c4'], ['metals', 'ذهب وفضة', '#c9a227'], ['stocks', 'أسهم', '#7b5ea7'], ['other', 'عقار وأصول أخرى', '#9c6b4e']];
const valsAtD = d => { const o = {}; (S.x.vals || []).forEach(v => { if (v.d <= d) o[v.a] = v.v; }); return o; }; // مثل valsAt في logic.js (غير مُصدَّرة)
function wealthAt(d) { const S2 = { acc: S.acc, tx: S.tx.filter(t => t.date <= d), post: S.post.filter(p => p.date <= d), pieces: S.pieces, goals: [], rate: L.rateAt(S, d) || S.rate, price: L.priceAt(S, d) || S.price, vals: valsAtD(d) };
  const ok = new Set(S2.tx.filter(t => !t.voided && !t.reverses).map(t => t.id)), dv = E.derive(S2), cost = S.x.set.valuation === 'cost';
  const out = { cash: 0, usd: 0, metals: 0, stocks: 0, other: 0, liab: 0 }, G = {}; // f1-v4.15: تجميع القيود حسب الحساب في مرور واحد (نفس الجمع وبنفس الترتيب)
  for (const p of S2.post) if (ok.has(p.tx)) { const g = G[p.a] || (G[p.a] = { n: 0, iqd: 0 }); g.n += p.n; g.iqd += p.iqd; }
  for (const id in S.acc) { const a = S.acc[id], g = G[id]; if (!g) continue; const nat = g.n, iq = g.iqd;
    if (a.kind === 'asset') {
      if (a.cur === 'USD') out.usd += cost ? Number(dv.usd[id] ? dv.usd[id].C : 0n) : E.usdToIqd(nat, S2.rate);
      else if (a.metal) { if (cost) out.metals += iq; }
      else { const m = !cost && S2.vals && S2.vals[id] != null && iq !== 0 ? S2.vals[id] : iq; out[a.liquid ? 'cash' : a.type === 'stock' ? 'stocks' : 'other'] += m; }
    } else if (a.kind === 'liab') out.liab += a.cur === 'USD' ? (cost ? Number(dv.usd[id] ? dv.usd[id].C : 0n) : E.usdToIqd(-nat, S2.rate)) : -iq; } // f1-v4.16: الدين بالدولار بسعر يومه (أو بكلفته)
  if (!cost) for (const pid in S.pieces) { const p = S.pieces[pid]; if (E.pieceCost(S2, pid) !== 0) out.metals += E.metalIqd(p.mg, p.fine, S2.price[p.metal], S2.rate); }
  out.nw = out.cash + out.usd + out.metals + out.stocks + out.other - out.liab; return out; }
// f1-v4.15: تُحسب الأشهر المطلوبة فقط (لا كل الأشهر ثم القص)، والأشهر المكتملة تُحفظ في الذاكرة حتى أي تعديل (DGEN)
let WS_MEMO = { g: -1, v: null, m: {} };
function wealthSeries(n) { const od = S.x.openDate; if (!od) return []; const out = [], last = L.mkey(L.today()), from = L.addMonths(last + '-01', -(n - 1)).slice(0, 7); let k = L.mkey(od); if (from > k) k = from;
  if (WS_MEMO.g !== DGEN || WS_MEMO.v !== S.x.set.valuation) WS_MEMO = { g: DGEN, v: S.x.set.valuation, m: {} };
  for (let i = 0; i < 1200 && k <= last; i++, k = L.addMonths(k + '-01', 1).slice(0, 7)) { const d = k === last ? L.today() : L.monthEnd(k);
    let w = k < last ? WS_MEMO.m[k] : null; if (!w) { w = { k, d, ...wealthAt(d) }; if (k < last) WS_MEMO.m[k] = w; } out.push(w); } return out.slice(-n); }
function wealthLine(per) { const ms = wealthSeries(per === 'all' ? 1200 : per === 'm' ? 2 : 12); if (!ms.length) return null;
  const sel = ms.find(m => m.k === view.p.wm) || ms[ms.length - 1], prev = ms[ms.indexOf(sel) - 1], W = 320, H = 130, top = Math.max(1, ...ms.map(m => WCOMP.reduce((s, [k]) => s + Math.max(0, m[k]), 0))), bw = Math.max(6, Math.min(34, (W - 10) / ms.length - 4));
  const svg = h('div', { class: 'wl noswipe' }); let g = '';
  ms.forEach((m, i) => { const x = 6 + i * ((W - 12) / ms.length) + ((W - 12) / ms.length - bw) / 2; let y = H - 16;
    WCOMP.forEach(([k, , c]) => { const v = Math.max(0, m[k]), hh = v / top * (H - 26); if (hh > 0.3) { y -= hh; g += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + c + '" opacity="' + (m === sel ? 1 : .55) + '" rx="2"/>'; } });
    g += '<rect data-k="' + m.k + '" x="' + (x - 2).toFixed(1) + '" y="0" width="' + (bw + 4).toFixed(1) + '" height="' + H + '" fill="transparent"/>'; });
  g += '<text x="6" y="' + (H - 2) + '" font-size="10" fill="currentColor" opacity=".6">' + kLab(ms[0].k) + '</text><text x="' + (W - 6) + '" y="' + (H - 2) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">' + kLab(ms[ms.length - 1].k) + '</text>';
  svg.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="direction:ltr;display:block">' + g + '</svg>';
  svg.addEventListener('click', e => { const k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k) { view.p.wm = k; render(); } });
  const ch = k => prev ? sel[k] - prev[k] : null, dRow = (n, k, inv) => { const d = ch(k); return row(n, money(sel[k]) + (d ? ' (' + (d > 0 ? '+' : '') + L.fmt(inv ? -d : d) + ')' : ''), d && (inv ? d > 0 : d < 0) ? 'bad' : ''); };
  return sect(ti('خط ثروتك', 'صافي الثروة'), h('div', { class: 'big' }, money(sel.nw)), h('p', { class: 'mut' }, (sel.k === L.mkey(L.today()) ? 'حتى اليوم' : 'نهاية ' + mName(sel.k)) + (prev ? ' · التغيّر عن الشهر السابق ' + sgn(sel.nw - prev.nw) : '') + ' · اضغط أي شهر'),
    svg, h('div', { class: 'lg' }, WCOMP.filter(([k]) => ms.some(m => m[k])).map(([k, n, c]) => h('span', {}, h('i', { style: 'background:' + c }), n))),
    h('details', { class: 'fold', open: !!view.p.wm }, h('summary', {}, 'تفصيل ' + mName(sel.k)), WCOMP.filter(([k]) => sel[k] || (prev && prev[k])).map(([k, n]) => dRow(n, k)), sel.liab || (prev && prev.liab) ? dRow('الالتزامات', 'liab', true) : null,
      h('p', { class: 'mut' }, S.x.set.valuation === 'cost' ? 'بالتكلفة (حسب إعداد طريقة التقييم).' : 'بالقيمة السوقية: الدولار بسعر الصرف المعتمد، والذهب والفضة بالأسعار المعتمدة، والعقار بآخر تقييم.'))); }
// ---- «قبل أن تصرف»: «هل أشتري؟» و«ماذا لو؟» في أداة واحدة ----
const stripHead = el => { const b = el.querySelector(':scope > .back'), t = el.querySelector(':scope > h1'); if (b) b.remove(); if (t) t.remove(); return el; };
function beforeSpend(mode) { const m = mode === 'whatif' ? 'whatif' : 'buy';
  return h('div', {}, backBtn(() => go('insights')), h('h1', {}, 'استشر'), h('p', { class: 'mut' }, 'اكتب المبلغ قبل أن تقرر، فترى أثره على شهرك وأهدافك. لا يُسجَّل شيء.'),
    seg([['buy', 'شراء الآن'], ['whatif', 'التزام أو تغيّر في الدخل']], m, k => go('insights', k)), stripHead(m === 'buy' ? buyScreen() : whatIfScreen()),
    sect('', btn('قائمة الرغبات (انتظر يوماً)', () => goFrom('more', 'wish'), 'alt mini'))); }
// ---- «شهري»: بطاقة الشهر + التفاصيل والسنوي والحدود + الخُردة + الإنجازات ----
function khurda(k) { let s = 0, u = 0; S.tx.forEach(t => { if (t.voided || t.reverses || t.type !== 'reconcile' || t.date.slice(0, 7) !== k) return; postsOf(t.id).forEach(p => { if (S.acc[p.a] && S.acc[p.a].kind === 'recon') { if (p.iqd > 0) s += p.iqd; else u -= p.iqd; } }); }); return { s, u }; }
function shahri() { const ms = monthsList(), p = view.p, tab = p.tab || 'card', k = p.k && ms.includes(p.k) ? p.k : ms[0] || L.mkey(L.today()), y = p.y || +L.today().slice(0, 4);
  if (!ms.length) return h('div', {}, backBtn(() => go('insights')), h('h1', {}, 'حصاد الشهر'), emptyState('🎴', 'يبدأ بعد الرصيد الافتتاحي', 'سجّل ما تملكه اليوم لتظهر أشهرك.'));
  const nav = (o) => go('insights', 'wrap', { tab, k, y, ...o }), stale = L.snapStale(S), K = khurda(k), bs = badgeOn(), got = Object.values(bs.on).filter(Boolean).length;
  const body = tab === 'year' ? h('div', {}, seg([[y - 1, String(y - 1)], [y, String(y)]], y, v => nav({ y: +v })), yearView(y))
    : tab === 'limits' ? h('div', {}, h('p', { class: 'mut' }, 'نسب افتراضية من دخل الشهر، وهي قواعد بسيطة قابلة للتعديل وليست استشارة مالية. عدّلها بما يناسبك.'), L.budget(S).map(x => h('div', { class: 'tx' }, row(x.g, x.pct + '% = ' + money(x.limit)), limitBar(x),
        h('label', { class: 'f' }, h('span', {}, 'النسبة %'), h('input', { value: String(x.pct), inputmode: 'numeric', onchange: e => act(() => L.setLimit(S, x.g, Number(L.norm(e.target.value))), 'حُفظ الحد') })))))
    : tab === 'month' ? h('div', {}, h('label', { class: 'f' }, h('span', {}, 'الشهر'), h('select', { onchange: e => nav({ k: e.target.value }) }, ms.map(m => h('option', { value: m, selected: m === k }, mName(m))))),
        k === L.mkey(L.today()) ? monthCard() : null, sect('الخُردة والمطابقة', row(ti('الخُردة هذا الشهر', 'المطابقة'), money(K.s), K.s ? 'bad' : ''), K.u ? row('مبالغ غير مسجّلة وُجدت', money(K.u)) : null, h('p', { class: 'mut' }, 'من «طابق الرصيد». لا تدخل في المصروف، وتظهر في جسر صافي الثروة كفروقات مطابقة.')), monthView(k))
    : stripHead(wrapScreen(p.k));
  return h('div', {}, backBtn(() => go('insights')), h('h1', {}, 'حصاد الشهر'), stale.length ? sect('أشهر تغيّرت بعد إغلاقها', stale.map(m => h('div', { class: 'r' }, h('span', {}, m + ' (' + sgn(S.x.snaps[m].stale.diff) + ')'), btn('اعتمد', () => act(() => L.acceptSnap(S, m), 'اعتُمد'), 'mini')))) : null,
    seg([['card', 'بطاقة الشهر'], ['month', 'التفاصيل'], ['year', 'سنوي'], ['limits', 'الحدود']], tab, t => go('insights', 'wrap', { tab: t, k: p.k, y })), body,
    sect('', h('button', { type: 'button', class: 'lnk srow', onclick: () => goFrom('more', 'badges') }, h('span', {}, '🏅 إنجازاتي'), h('b', { class: 'sv' }, got + ' من ' + BADGES.length)))); }
// ---- قراراتي ----
const DEC_DAYS = [90, 365];
function decLabel(t) { const d = L.listTx(S).find(x => x.id === t.id); return (d ? d.label : t.type) + (t.note ? ' · ' + t.note : ''); }
function decOutcome(t) { const ps = postsOf(t.id), days = Math.floor((Date.parse(L.today()) - Date.parse(t.date)) / 864e5);
  if (t.type === 'buy_metal' || t.type === 'sell_metal') { const p = S.pieces[t.meta && t.meta.piece]; if (!p) return null; const then = E.metalIqd(p.mg, p.fine, (L.priceAt(S, t.date) || S.price)[p.metal], L.rateAt(S, t.date) || S.rate), now = E.metalIqd(p.mg, p.fine, S.price[p.metal], S.rate);
    const ch = then ? (now / then - 1) * 100 : 0; return { days, txt: 'قيمة القطعة المعدنية: ' + money(then) + ' يومها ← ' + money(now) + ' اليوم (' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%)', good: t.type === 'buy_metal' ? ch >= 0 : ch <= 0 }; }
  if (isConvert(t)) { const r0 = L.rateAt(S, t.date) || S.rate, r1 = S.rate, toUsd = ps.some(p => S.acc[p.a].cur === 'USD' && p.n > 0), ch = (r1 / r0 - 1) * 100;
    return { days, txt: 'سعر 100 دولار: ' + L.fmtRate(r0) + ' يومها ← ' + L.fmtRate(r1) + ' اليوم (' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%)', good: toUsd ? ch >= 0 : ch <= 0 }; }
  return { days, txt: null, good: null }; }
function decDue() { const out = []; decs().forEach(d => { const t = S.tx.find(x => x.id === d.tx); if (!t || t.voided) return; const days = Math.floor((Date.parse(L.today()) - Date.parse(t.date)) / 864e5);
  DEC_DAYS.forEach(n => { if (days >= n && !(d.seen || []).includes(n)) out.push({ tx: d.tx, n, label: decLabel(t), when: n === 90 ? 'بعد 3 أشهر' : 'بعد سنة' }); }); }); return out; }
const decSave = (tx, patch) => act(() => { const L0 = (S.x.set.decs || []).slice(), i = L0.findIndex(d => d.tx === tx); if (i < 0) L0.push({ tx, why: '', at: L.today(), ...patch }); else L0[i] = { ...L0[i], ...patch }; S.x.set.decs = L0; }, 'حُفظ');
function decisionsScreen() { const focus = view.p.tx, since = daysAgo(120), D = decs(), due = decDue();
  const pend = S.tx.filter(t => t.date >= since && txBig(t.id) && !decOfTx(t.id)).slice().reverse();
  const whyForm = (t, cur) => { const ta = h('textarea', { rows: 2, placeholder: 'مثلاً: الذهب نازل وأتوقع أن يرجع', style: 'width:100%;font:inherit;font-size:16px;padding:10px;border-radius:var(--rb);border:1px solid var(--line);background:var(--soft);color:var(--ink)' }, cur || '');
    if (focus === t.id) setTimeout(() => { try { ta.focus(); } catch (e) {} }, 50);
    return h('div', { class: 'dwhy' }, ta, btn('احفظ السبب', () => { const v = ta.value.trim(); if (!v) return toast('اكتب سببك بكلمات قليلة', true); decSave(t.id, { why: v }); }, 'mini')); };
  const head = t => h('div', { class: 'r' }, h('span', {}, t.date + ' · ' + decLabel(t)), h('b', {}, money(txAmt(t.id))));
  return h('div', {}, backBtn(() => go('insights')), h('h1', {}, 'قراراتي'), h('p', { class: 'mut' }, 'سجّل لماذا قررت وقت القرار، قبل أن تعرف النتيجة. بعد 3 أشهر وبعد سنة يُريك التطبيق ما حدث، فتعرف أين تحكم جيداً وأين تتسرع. اختياري تماماً.'),
    due.length ? sect('حان موعد نتيجتها', due.map(x => { const t = S.tx.find(y => y.id === x.tx), o = decOutcome(t), d = decOfTx(x.tx);
      return h('div', { class: 'tx' }, head(t), h('p', {}, '«' + d.why + '»'), o && o.txt ? h('p', { class: o.good ? 'okc' : 'badc' }, x.when + ': ' + o.txt) : h('p', { class: 'mut' }, x.when + ': كيف تراه الآن؟'),
        h('div', { class: 'quick' }, !(o && o.txt) ? btn('👍 كان صائباً', () => decSave(x.tx, { rate: 'good', seen: [...(d.seen || []), x.n] }), 'mini') : null, !(o && o.txt) ? btn('👎 لم يكن', () => decSave(x.tx, { rate: 'bad', seen: [...(d.seen || []), x.n] }), 'mini alt') : null,
          o && o.txt ? btn('اطّلعت', () => decSave(x.tx, { seen: [...(d.seen || []), x.n] }), 'mini alt') : null)); })) : null,
    sect('بانتظار سببك', pend.length ? pend.map(t => h('div', { class: 'tx' + (focus === t.id ? ' dfocus' : '') }, head(t), whyForm(t))) : h('p', { class: 'mut' }, 'لا عمليات كبيرة بلا سبب. العمليات الكبيرة: شراء أو بيع ذهب أو أسهم، تحويل بين الدينار والدولار، أو مصروف أو تحويل من ' + money(BIG_IQD) + ' فأكثر.')),
    sect('قراراتي (' + D.length + ')', D.length ? D.slice().reverse().map(d => { const t = S.tx.find(y => y.id === d.tx); if (!t) return null; const o = decOutcome(t);
      return h('div', { class: 'tx' }, head(t), h('p', {}, '«' + (d.why || '—') + '»'), o && o.txt ? h('p', { class: 'mut' }, (o.days >= 90 ? 'حتى اليوم: ' : 'النتيجة بعد 3 أشهر. حتى الآن: ') + o.txt) : d.rate ? h('p', { class: 'mut' }, 'تقييمك: ' + (d.rate === 'good' ? '👍 كان صائباً' : '👎 لم يكن')) : h('p', { class: 'mut' }, 'يُسألك عنه بعد 3 أشهر.'),
        h('details', {}, h('summary', {}, 'عدّل السبب'), whyForm(t, d.why))); }) : h('p', { class: 'mut' }, 'لا قرارات مكتوبة بعد.')),
    D.filter(d => d.rate).length >= 3 ? sect('حصيلتك', row('قرارات رأيتها صائبة', D.filter(d => d.rate === 'good').length + ' من ' + D.filter(d => d.rate).length)) : null); }
// ===== f1-v5: قراراتي كبطاقات حسب نوع القرار (عرض وتقييم فقط، لا تُدخَل منها عمليات) =====
const DTYPES = [['gold', '🟡', 'الذهب'], ['silver', '⚪', 'الفضة'], ['ometal', '◇', 'معادن أخرى'], ['debt', '🤝', 'الديون'], ['commit', '📌', 'الالتزامات'], ['big', '🛍', 'المشتريات الكبيرة'], ['asset', '🏠', 'الأصول والعملات']];
function decType(t) { const pc = t.meta && t.meta.piece && S.pieces[t.meta.piece], as = t.meta && t.meta.asset && S.acc[t.meta.asset];
  if (pc) return pc.metal === 'G' ? 'gold' : 'silver'; if (as && as.om) return 'ometal'; if (['lend', 'borrow', 'repay_in', 'repay_out'].includes(t.type)) return 'debt';
  if (t.meta && (t.meta.jam || t.meta.inst)) return 'commit'; if (as || ['buy_stock', 'sell_stock', 'sell_asset'].includes(t.type) || isConvert(t)) return 'asset'; return 'big'; }
function decisionsScreen() { const focus = view.p.tx, ty = view.p.ty, since = daysAgo(120), D = decs(), due = decDue(), pend = S.tx.filter(t => t.date >= since && txBig(t.id) && !decOfTx(t.id)).slice().reverse();
  const whyForm = (t, cur) => { const ta = h('textarea', { rows: 2, class: 'dta', placeholder: 'مثلاً: الذهب نازل وأتوقع أن يرجع' }, cur || ''); if (focus === t.id) setTimeout(() => { try { ta.focus(); } catch (e) {} }, 50);
    return h('div', { class: 'dwhy' }, ta, btn('احفظ السبب', () => { const v = ta.value.trim(); if (!v) return toast('اكتب سببك بكلمات قليلة', true); decSave(t.id, { why: v }); }, 'mini')); };
  const head = t => h('div', { class: 'r' }, h('span', {}, dmy(t.date) + ' · ' + decLabel(t)), h('b', {}, money(txAmt(t.id))));
  const items = D.map(d => ({ d, t: S.tx.find(y => y.id === d.tx) })).filter(x => x.t && !x.t.voided);
  if (ty) { const X = items.filter(x => decType(x.t) === ty).reverse(), T = DTYPES.find(x => x[0] === ty) || ['', '', ''];
    return h('div', {}, backBtn(() => go('insights', 'decisions')), h('h1', {}, T[1] + ' ' + T[2]), sect('', X.length ? X.map(({ d, t }) => { const o = decOutcome(t);
      return h('div', { class: 'tx' }, head(t), h('p', {}, '«' + (d.why || '—') + '»'), o && o.txt ? h('p', { class: o.good ? 'okc' : 'badc' }, (o.days >= 90 ? 'حتى اليوم: ' : 'النتيجة بعد 3 أشهر. حتى الآن: ') + o.txt) : d.rate ? h('p', { class: 'mut' }, 'تقييمك: ' + (d.rate === 'good' ? '👍 كان صائباً' : '👎 لم يكن')) : h('p', { class: 'mut' }, 'يُسألك عنه بعد 3 أشهر.'),
        h('details', {}, h('summary', {}, 'عدّل السبب'), whyForm(t, d.why))); }) : h('p', { class: 'mut' }, 'لا قرارات من هذا النوع.'))); }
  const score = k => { const X = items.filter(x => decType(x.t) === k); return { n: X.length, good: X.filter(x => (x.d.rate === 'good') || ((decOutcome(x.t) || {}).good === true && (decOutcome(x.t) || {}).days >= 90)).length, last: X.length ? X[X.length - 1].t.date : '', due: due.filter(z => decType(S.tx.find(y => y.id === z.tx)) === k).length }; };
  const cards = DTYPES.map(([k, ic, nm]) => ({ k, ic, nm, ...score(k) })).filter(c => c.n).sort((a, b) => b.due - a.due || (a.last < b.last ? 1 : -1));
  return h('div', {}, backBtn(() => go('insights')), h('h1', {}, 'قراراتي'), h('p', { class: 'mut' }, 'سجّل لماذا قررت وقت القرار، قبل أن تعرف النتيجة. بعد 3 أشهر وبعد سنة يُريك التطبيق ما حدث. عرض وتقييم فقط.'),
    due.length ? sect('حان موعد نتيجتها', due.map(x => { const t = S.tx.find(y => y.id === x.tx), o = decOutcome(t), d = decOfTx(x.tx);
      return h('div', { class: 'tx' }, head(t), h('p', {}, '«' + d.why + '»'), o && o.txt ? h('p', { class: o.good ? 'okc' : 'badc' }, x.when + ': ' + o.txt) : h('p', { class: 'mut' }, x.when + ': كيف تراه الآن؟'),
        h('div', { class: 'quick' }, !(o && o.txt) ? btn('👍 كان صائباً', () => decSave(x.tx, { rate: 'good', seen: [...(d.seen || []), x.n] }), 'mini') : null, !(o && o.txt) ? btn('👎 لم يكن', () => decSave(x.tx, { rate: 'bad', seen: [...(d.seen || []), x.n] }), 'mini alt') : null,
          o && o.txt ? btn('اطّلعت', () => decSave(x.tx, { seen: [...(d.seen || []), x.n] }), 'mini alt') : null)); })) : null,
    cards.length ? h('div', { class: 'dcards' }, cards.map(c => h('button', { type: 'button', class: 'dcard', 'data-dt': c.k, onclick: () => go('insights', 'decisions', { ty: c.k }) }, h('i', {}, c.ic), h('b', {}, c.nm), h('span', { class: 'dcn' }, c.n + (c.n === 1 ? ' قرار' : ' قرارات')),
      h('small', {}, (c.good ? c.good + ' صائب · ' : '') + (c.due ? c.due + ' نتيجة جاهزة · ' : '') + 'آخرها ' + dmy(c.last))))) : null,
    sect('بانتظار سببك', pend.length ? pend.map(t => h('div', { class: 'tx' + (focus === t.id ? ' dfocus' : '') }, head(t), whyForm(t))) : h('p', { class: 'mut' }, 'لا عمليات كبيرة بلا سبب. الكبيرة: ذهب، فضة، أسهم، أصول، تحويل بين الدينار والدولار، أو صرف من ' + money(BIG_IQD) + ' فأكثر.')),
    D.filter(d => d.rate).length >= 3 ? sect('حصيلتك', row('قرارات رأيتها صائبة', D.filter(d => d.rate === 'good').length + ' من ' + D.filter(d => d.rate).length)) : null); }

// ===== آلة الزمن: المنحنى، الشهر والسنة والكل، ماذا حدث، وإلى أين (رسائل من المستقبل) =====
// منحنى صافي الثروة نهاية كل شهر (بالحساب نفسه في wealthAt)، ناعم، بلون الثيم، ونقطة متوهجة عند آخر قيمة، وسطر واحد يصف الاتجاه
function wealthCurve(n) { const ms = wealthSeries(n); if (ms.length < 2) return h('div', { class: 'wcurve empty' }, h('p', { class: 'mut' }, 'يظهر المنحنى بعد شهرين من التسجيل.'));
  const W = 340, H = 150, P = 14, vs = ms.map(m => m.nw), lo = Math.min(...vs), hi = Math.max(...vs), sp = hi - lo || Math.abs(hi) || 1;
  const pt = (m, i) => [P + i * (W - 2 * P) / (ms.length - 1), H - P - (m.nw - lo) / sp * (H - 2 * P - 18)], pts = ms.map(pt);
  let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1); for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1); }
  const L0 = pts[pts.length - 1], area = d + ' L' + L0[0].toFixed(1) + ' ' + H + ' L' + pts[0][0].toFixed(1) + ' ' + H + ' Z', ch = vs[vs.length - 1] - vs[0], pc = vs[0] ? ch / Math.abs(vs[0]) * 100 : null;
  const box = h('div', { class: 'wcurve noswipe' }); box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="direction:ltr;display:block"><defs><linearGradient id="wcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".32"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient>
    <filter id="wcglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs><path d="${area}" fill="url(#wcg)"/><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="${L0[0].toFixed(1)}" cy="${L0[1].toFixed(1)}" r="9" fill="var(--acc)" opacity=".55" filter="url(#wcglow)"><animate attributeName="r" values="7;11;7" dur="2.4s" repeatCount="indefinite"/></circle><circle cx="${L0[0].toFixed(1)}" cy="${L0[1].toFixed(1)}" r="4.5" fill="var(--acc)" stroke="var(--bar)" stroke-width="2"/>
    <text x="${P}" y="${H - 2}" font-size="10" fill="currentColor" opacity=".6">${kLab(ms[0].k)}</text><text x="${W - P}" y="${H - 2}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${kLab(ms[ms.length - 1].k)}</text></svg>`;
  return h('div', {}, box, h('p', { class: 'wcline' }, Math.abs(pc || 0) < 1 ? 'ثروتك مستقرة تقريباً خلال الفترة.' : (ch > 0 ? 'ارتفعت' : 'انخفضت') + ' ثروتك ' + L.fmt(Math.abs(ch)) + (pc != null ? ' (' + (ch > 0 ? '+' : '−') + Math.abs(pc).toFixed(1) + '%)' : '') + ' خلال الفترة.')); }
// ماذا حدث في الفترة: الأرقام بشكل الحاسبة، وأبرز الأحداث
function whatHappened(per) { const today = L.today(), od = S.x.openDate, from = per === 'm' ? L.mkey(today) + '-01' : per === 'y' ? today.slice(0, 4) + '-01-01' : od, f = from < od ? od : from;
  const ms = FM.months(S, per === 'all' ? 1200 : per === 'y' ? +today.slice(5, 7) : 1), inc = ms.reduce((a, m) => a + m.income, 0), exp = ms.reduce((a, m) => a + m.expense, 0);
  const w0 = wealthAt(f < od ? od : L.iso(new Date(Date.parse(f) - 864e5)) < od ? od : L.iso(new Date(Date.parse(f) - 864e5))).nw, w1 = wealthAt(today).nw;
  const T = S.tx.filter(t => !t.voided && !t.reverses && t.date >= f && t.date <= today), ev = [];
  T.filter(t => t.type === 'buy_metal').forEach(t => ev.push([t.date, '🟡 شراء قطعة ' + ((S.pieces[t.meta && t.meta.piece] || {}).label || ''), txAmt(t.id)]));
  T.filter(t => ['sell_metal', 'sell_asset'].includes(t.type)).forEach(t => ev.push([t.date, '💰 بيع ' + (t.note || ''), txAmt(t.id)]));
  T.filter(t => ['lend', 'borrow'].includes(t.type)).forEach(t => ev.push([t.date, (t.type === 'lend' ? '🤝 أقرضت' : '🤝 اقترضت') + ' ' + (t.note || ''), txAmt(t.id)]));
  T.filter(t => t.type === 'income' && t.meta && t.meta.jam).forEach(t => ev.push([t.date, '👥 ' + t.note, txAmt(t.id)]));
  T.filter(t => t.type === 'expense' && !(t.meta && (t.meta.jam || t.meta.inst))).sort((a, b) => txAmt(b.id) - txAmt(a.id)).slice(0, 3).forEach(t => ev.push([t.date, '🧾 أكبر مصروف: ' + ((postsOf(t.id).map(p => S.acc[p.a]).find(a => a.kind === 'expense') || {}).name || '') + (t.note ? ' · ' + t.note : ''), txAmt(t.id)]));
  const calc = (rows) => h('div', { class: 'calc' }, rows.map(([n, v, cls]) => h('div', { class: 'cr ' + (cls || '') }, h('span', {}, n), h('b', {}, v))));
  const best = ms.filter(m => m.income > 0).sort((a, b) => (b.income - b.expense) - (a.income - a.expense))[0];
  return h('div', {}, calc([['الدخل', L.fmt(inc)], ['المصروف', '− ' + L.fmt(exp)], ['الفرق', (inc - exp < 0 ? '− ' : '') + L.fmt(Math.abs(inc - exp)), 'sum'], ['تغيّر صافي الثروة', (w1 - w0 < 0 ? '− ' : '+ ') + L.fmt(Math.abs(w1 - w0)), w1 - w0 < 0 ? 'badc' : 'okc'], ['عدد العمليات', String(T.length)]]),
    h('p', { class: 'mut' }, 'الفرق بين تغيّر الثروة والادخار سببه تغيّر الأسعار (الذهب والدولار) والبيع والمطابقة.'),
    per !== 'm' && best ? h('p', { class: 'mut' }, 'أفضل شهر: ' + mName(best.k) + ' (ادخرت ' + L.fmt(best.income - best.expense) + ').') : null,
    ev.length ? h('div', { class: 'evs' }, ev.sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 12).map(([d, t, a]) => h('div', { class: 'r' }, h('span', {}, dmy(d) + ' · ' + t), h('b', {}, L.fmt(a))))) : h('p', { class: 'mut' }, 'لا أحداث كبيرة في هذه الفترة.')); }
function timeMachine() { const per = view.p.per || 'y', sub = view.p.h; let P = null; try { P = FD.path(S); } catch (e) {}
  if (sub === 'assume' && P) return pathAssume(P, backBtn(() => go('insights', 'tm', { per })));
  const M = insightsMain();
  return h('div', { class: 'pathv ps-dial tmv' }, backBtn(() => go('insights')), h('h1', {}, '⏳ آلة الزمن'),
    sect('', wealthCurve(per === 'all' ? 1200 : per === 'm' ? 3 : 12), seg([['m', 'الشهر'], ['y', 'السنة'], ['all', 'الكل']], per, k => go('insights', 'tm', { per: k }))),
    sect('ماذا حدث' + (per === 'm' ? ' هذا الشهر' : per === 'y' ? ' هذه السنة' : ' منذ البدء'), whatHappened(per)),
    ...M.slice(3).filter(Boolean), // الدخل والمصروف، الفئات، توزيع الأصول، الأهداف، الديون
    sect('', fold('ثروتك حسب نوع الأصل', false, wealthLine(per))),
    P ? h('div', {}, h('h2', { class: 'sub' }, 'إلى أين؟'), h('p', { class: 'mut' }, 'أدِر القرص لتختار السنة، فتظهر ثروتك المتوقعة وقصتها ورسائل من المستقبل.'), seg([['IQD', 'د.ع'], ['USD', '$']], PV.cur, k => { PV.cur = k; render(); }), scenChips(P), pathDial(P),
      sect('الافتراضات', pathNote(P), btn('غيّر الافتراضات', () => go('insights', 'tm', { per, h: 'assume' }), 'alt mini'))) : sect('إلى أين؟', h('p', { class: 'mut' }, 'سجّل بعض الدخل والمصروف لتظهر توقعات ثروتك.'))); }
// ===== المستشار: الوضع الحالي (3 إلى 5) · القرارات (أهم 4، والسوق والدولار ثابتتان) · أرشيف الاستشارات =====
const ADV_STAMP = 'flousi-advstamp';
const advCur = id => /^(E|I|S|D|G|W1|W2|W5|H3)/.test(String(id));
function advCurrent() { const A = advItems().filter(x => !x.sys && x.id !== 'PRIO' && advCur(x.id)), O = { red: 0, warn: 1, info: 2, ok: 3 };
  const goalsN = FPL.goalsAll(S).filter(g => !g.arch && !g.del).length; if (!goalsN && !A.some(x => x.id === 'S0')) A.unshift({ id: 'NOGOAL', lv: 'warn', title: 'لا هدف ادخار مسجّل', text: 'أنشئ هدفاً واحداً على الأقل (ادخار مفتوح مثلاً)، فيوزّع «إغلاق الشهر» ما يبقى عليه تلقائياً.', go: ['accts', 'goalnew'] });
  A.sort((a, b) => (O[a.lv] ?? 2) - (O[b.lv] ?? 2)); const hot = A.filter(x => x.lv === 'red' || x.lv === 'warn').length; return A.slice(0, Math.max(3, Math.min(5, hot))); }
function advDecisions() { const all = advItems().filter(x => !x.sys && x.id !== 'PRIO'), top = re => all.filter(x => re.test(x.id)).sort((a, b) => ({ red: 0, warn: 1, info: 2, ok: 3 })[a.lv] - ({ red: 0, warn: 1, info: 2, ok: 3 })[b.lv])[0];
  const sal = (FM.salary(S) || {}).amount || 0, sv = FM.savings(S), mc = FPL.monthlyCommit(S), al = (() => { try { return FM.alloc(S).parts; } catch (e) { return []; } })(), D = L.debts(S).filter(d => !d.settled);
  const card = (k, ic, n, it, fallback, lv) => ({ k, ic, n, lv: it ? it.lv : lv || 'info', line: it ? it.title : fallback, it });
  const mk = top(/^(M[1-4]|P\d|W3)/), dl = top(/^(M8|M9|M10|W4|H3)/), C = [card('gold', '🪙', 'الذهب والفضة', mk, 'لا إشارة جديدة في السوق تخص معادنك.'), card('usd', '💵', 'الدولار', dl, S.x.rates.length ? '100$ = ' + L.fmtRate(S.rate) + ' بسعرك المعتمد (' + dmy(S.x.rates[S.x.rates.length - 1].d) + ').' : 'لم تعتمد سعر الدولار بعد.')];
  const m6 = sv && sal ? sv.amount / sal : null; const others = [
    card('shield', '🛟', 'صندوق الطوارئ', null, m6 == null ? 'سجّل دخلك الثابت وأهدافك لتقيس الطوارئ.' : 'مدّخرك يعادل ' + m6.toFixed(1) + ' من 6 رواتب.', m6 == null ? 'info' : m6 < 1 ? 'red' : m6 < 3 ? 'warn' : m6 >= 6 ? 'ok' : 'info'),
    (() => { const ms = FM.months(S, 4).slice(0, -1).filter(m => m.rate != null), r = ms.length ? ms.reduce((t, m) => t + m.rate, 0) / ms.length : null; return card('rate', '📈', 'نسبة الادخار', null, r == null ? 'تظهر بعد شهر كامل.' : 'متوسط آخر ' + ms.length + ' أشهر: ' + Math.round(r) + '%.', r == null ? 'info' : r < 10 ? 'warn' : r >= 20 ? 'ok' : 'info'); })(),
    card('commit', '🧾', 'الالتزامات من الدخل', top(/^(D1|D2|G6)/), sal ? 'التزاماتك ' + L.fmt(mc.jam + mc.inst) + ' شهرياً (' + Math.round((mc.jam + mc.inst) / sal * 100) + '% من دخلك).' : 'لا دخل ثابت مسجّل.', sal && (mc.jam + mc.inst) / sal > 0.3 ? 'red' : 'info'),
    (() => { const tot = al.reduce((t, p) => t + Math.max(0, p.v), 0), mx = al.slice().sort((a, b) => b.v - a.v)[0]; return card('mix', '⚖', 'تركّز الأصول', null, mx && tot ? mx.n + ' ' + Math.round(mx.v / tot * 100) + '% من ثروتك.' : 'لا أصول بعد.', mx && tot && mx.v / tot > 0.6 ? 'warn' : 'info'); })(),
    card('debt', '🤝', 'الديون', null, D.length ? 'لك ' + L.fmt(D.filter(d => d.dir === 'lent').reduce((t, d) => t + d.remaining, 0)) + ' · عليك ' + L.fmt(D.filter(d => d.dir !== 'lent').reduce((t, d) => t + d.remaining, 0)) : 'لا ديون مفتوحة.', D.some(d => d.overdue) ? 'warn' : 'info')];
  const O = { red: 0, warn: 1, info: 2, ok: 3 }; return C.concat(others.sort((a, b) => O[a.lv] - O[b.lv]).slice(0, 2)); }
const lvIc = lv => lv === 'red' ? '⛔' : lv === 'warn' ? '⚠' : lv === 'ok' ? '✓' : 'ℹ';
function advisorV5() { const cur = advCurrent(), dec = advDecisions(), C = S.x.consults || [], st = lsGet(ADV_STAMP, null), n = S.tx.length, still = st && st.n === n && st.d !== L.today();
  if (!st || st.n !== n) lsSet(ADV_STAMP, { n, d: L.today() });
  return h('div', {}, backBtn(() => go('insights')), h('h1', {}, 'المستشار'), advHiddenNote(),
    h('h2', { class: 'sub' }, 'الوضع الحالي'), still ? h('p', { class: 'mut' }, 'لا تحركات منذ آخر تحديث.') : null,
    S.x.set.hideAdvice ? null : h('div', { class: 'acards' }, cur.length ? cur.map(it => h('button', { type: 'button', class: 'acard lv-' + it.lv, 'data-adv': it.id, onclick: () => go('insights', 'advx', { id: it.id }) }, h('i', {}, lvIc(it.lv)), h('b', {}, it.title))) : h('p', { class: 'mut' }, 'وضعك مستقر. لا شيء يحتاج انتباهك الآن.')),
    h('h2', { class: 'sub' }, 'القرارات'), h('div', { class: 'dgrid' }, dec.map(c => h('button', { type: 'button', class: 'dcard lv-' + c.lv, 'data-dec': c.k, onclick: () => go('insights', 'advx', { dec: c.k }) }, h('i', {}, c.ic), h('b', {}, c.n), h('small', {}, c.line)))),
    h('h2', { class: 'sub' }, 'أرشيف الاستشارات'), sect('', C.length ? C.slice(0, 30).map((c, i) => h('button', { type: 'button', class: 'lnk srow', onclick: () => consultPanel(c) }, h('span', {}, dmy(c.d) + ' · ' + c.title), h('b', { class: 'sv ' + (VERD[c.verdict] || VERD.ok)[1] }, (VERD[c.verdict] || VERD.ok)[0]))) : h('p', { class: 'mut' }, 'لا استشارات محفوظة. اضغط «استشر» قبل أي قرار، ثم «احفظ الاستشارة في الأرشيف».')),
    h('p', { class: 'mut advd' }, 'تحليل من أرقامك داخل التطبيق ونبض السوق، وليس استشارة مالية ملزمة.')); }
function advDetail() { const p = view.p, back = backBtn(() => go('insights', 'advisor'));
  if (p.dec) { const c = advDecisions().find(x => x.k === p.dec); if (!c) return h('div', {}, back, h('p', {}, 'تغيّر الوضع: هذه البطاقة لم تعد ضمن الأهم.'));
    const rel = advItems().filter(x => !x.sys && ({ gold: /^(M[1-4]|P\d|W3)/, usd: /^(M8|M9|M10|W4|H3)/, commit: /^(D\d|G6)/, shield: /^S/, rate: /^(E|I)/, mix: /^(W4|P4|P5|W5)/, debt: /^D/ })[c.k]?.test(String(x.id)));
    return h('div', {}, back, h('h1', {}, c.ic + ' ' + c.n), sect('', h('p', { class: lvIc(c.lv) === '⛔' ? 'badc' : '' }, lvIc(c.lv) + ' ' + c.line)), rel.length ? rel.map(it => advCard(it, true)) : null,
      c.k === 'gold' || c.k === 'usd' ? btn('افتح نبض السوق', () => go('nabd'), 'alt') : null); }
  const it = advCurrent().find(x => x.id === p.id) || advItems().find(x => x.id === p.id); if (!it) return h('div', {}, back, h('p', {}, 'تغيّر الوضع: لم تعد هذه الاستشارة قائمة.'));
  return h('div', {}, back, h('h1', {}, it.title), advCard(it, true)); }
// ملخص التحليلات: نبذة وصفية قصيرة جداً (بلا نصائح)
function insightsSummary() { const A = FPL.avail(S), p = L.panel(S), ms = FM.months(S, 13), cur = ms[ms.length - 1], best = ms.filter(m => m.income > 0).sort((a, b) => (b.income - b.expense) - (a.income - a.expense))[0]; let y1 = null; try { const P = FD.path(S); y1 = P ? P.rows.find(r => r.m === 12 || r.id === 'y1') : null; } catch (e) {}
  const lines = ['المتاح للصرف الآن ' + money(A.avail) + '، وصافي ثروتك ' + money(p.nw) + (p.dMonth ? ' (' + (p.dMonth > 0 ? '+' : '−') + L.fmt(Math.abs(p.dMonth)) + ' هذا الشهر)' : '') + '.',
    cur ? 'هذا الشهر: دخل ' + L.fmt(cur.income) + ' ومصروف ' + L.fmt(cur.expense) + '.' : null, A.saved ? 'مدّخرك في أهدافك ' + L.fmt(A.saved) + '.' : null,
    best ? 'أفضل شهر في السنة الأخيرة: ' + mName(best.k) + '.' : null, y1 && y1.v ? 'إن استمر وضعك كما هو: ثروتك بعد سنة نحو ' + L.fmt(Math.round(y1.v[0].show)) + '.' : null].filter(Boolean);
  cPanel('insum', [h('h2', {}, 'ملخص التحليلات'), h('ul', { class: 'clines' }, lines.map(t => h('li', {}, t))), h('p', { class: 'mut' }, 'وصف لأرقامك فقط. النصائح في المستشار.')]); }
function insightsHub() { const nDec = decDue().length, ms = FM.months(S, 1), cur = ms[ms.length - 1];
  return h('div', {}, h('h1', {}, 'تحليلاتي'),
    h('div', { class: 'igrid ihub' }, [['⏳', 'آلة الزمن', () => go('insights', 'tm')], ['🎴', 'حصاد الشهر', () => go('insights', 'wrap')], ['💡', 'المستشار', () => go('insights', 'advisor')], ['🧭', 'قراراتي' + (nDec ? ' (' + nDec + ')' : ''), () => go('insights', 'decisions')], ['🔎', 'استشر', () => go('insights', 'buy')], ['🛍', 'قائمة الرغبات', () => goFrom('more', 'wish')]]
      .map(([i, t, f]) => h('button', { type: 'button', class: 'itile', onclick: f }, h('i', {}, i), h('span', {}, t)))),
    cur ? sect('هذا الشهر', h('div', { class: 'calc' }, h('div', { class: 'cr' }, h('span', {}, 'الدخل'), h('b', {}, L.fmt(cur.income))), h('div', { class: 'cr' }, h('span', {}, 'المصروف'), h('b', {}, '− ' + L.fmt(cur.expense))),
      h('div', { class: 'cr sum' }, h('span', {}, 'الفرق'), h('b', {}, (cur.income - cur.expense < 0 ? '− ' : '') + L.fmt(Math.abs(cur.income - cur.expense))))),
      (C => C.length ? hbars(C) : null)(Object.entries(cur.cat || {}).sort((a, b) => b[1] - a[1]).slice(0, 4))) : null,
    h('button', { type: 'button', class: 'insum', onclick: insightsSummary }, '✦ ملخص التحليلات')); }
// ---- الشاشة ----
SCREENS.insights = (sub) => {
  if (sub === 'buy' || sub === 'whatif') return beforeSpend(sub);
  if (sub === 'advisor') return advisorV5();
  if (sub === 'advx') return advDetail();
  if (sub === 'tm' || sub === 'path') return S.x.openDate ? timeMachine() : h('div', {}, backBtn(() => go('insights')), h('p', {}, 'سجّل الرصيد الافتتاحي أولاً.'));
  if (sub === 'wrap') return shahri();
  if (sub === 'decisions') return decisionsScreen();
  if (!S.x.openDate) return h('div', {}, h('h1', {}, 'تحليلاتي'), sect('', emptyState('⏳', 'تظهر بعد تسجيل الرصيد الافتتاحي', 'آلة الزمن وحصاد الشهر والمستشار تُحسب من أرقامك الفعلية. سجّل ما تملكه اليوم لتبدأ.', ['سجّل الرصيد الافتتاحي', () => go('accts', 'open')])),
    sect('', h('div', { class: 'quick' }, btn('استشر', () => go('insights', 'buy'), 'alt'), btn('قائمة الرغبات', () => goFrom('more', 'wish'), 'alt'))));
  if (!NB.tried) { NB.tried = true; Promise.all([FN.load(), FN.loadAux()]).then(() => { if (['home', 'nabd', 'insights'].includes(view.tab)) render(); }); }
  return insightsHub(); };
