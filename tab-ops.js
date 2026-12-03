'use strict';
// ===== f1-v5: العمليات من أزرار الرئيسية — المصروف والدخل والتحويل بثلاث خطوات كحد أقصى، والدخل الثابت، وإغلاق الشهر =====
// كل حفظ يمر بالدوال المحاسبية نفسها (L.expense، L.income، L.transfer، FPL.*). التحويل بين حساباتك ليس دخلاً ولا مصروفاً.
// «استشر» في الخطوة الأخيرة للصرف من 250,000 فأكثر. لا استشارة في الدخل ولا في المصروف اليومي العادي.
const fmtAmtStr = s => s ? (s.includes('.') ? s.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s.split('.')[1] : s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')) : '0';
// لوحة أرقام: st.amt نص المبلغ، usd() هل الحساب بالدولار
function numPad(st, usd, onChange) { const disp = h('div', { class: 'qamt', 'aria-live': 'polite' });
  const show = () => { disp.replaceChildren(h('b', {}, fmtAmtStr(st.amt)), h('span', {}, usd() ? ' $' : ' د.ع')); if (onChange) onChange(); };
  const key = k => () => { let s = st.amt || ''; if (k === '⌫') s = s.slice(0, -1); else if (k === '.') { if (!usd() || s.includes('.')) return; s = (s || '0') + '.'; }
    else { if (s.includes('.') && s.split('.')[1].length >= 2) return; if (s === '0') s = ''; s = (s + k).slice(0, 15); } st.amt = s; show(); };
  const pad = h('div', { class: 'qpad noswipe' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', usd() ? '.' : '000', '0', '⌫'].map(k => h('button', { type: 'button', class: 'qk2', onclick: key(k), 'aria-label': k === '⌫' ? 'مسح' : k }, k)));
  show(); return { disp, pad, show }; }
const accBal = id => { try { const b = E.bal(S, id); return S.acc[id].cur === 'USD' ? L.fmtUsd(b) : L.fmt(b); } catch (e) { return ''; } };
const emptyAmt = s => !s || /^0*\.?0*$/.test(s);
const amtOf = (st, acct) => L.parseAmount(st.amt, acct && S.acc[acct] && S.acc[acct].cur === 'USD' ? 2 : 0);
const rateField = d => h('div', {}, field('سعر 100 دولار بالدينار في ذلك اليوم', decIn(d.rate || (S.x.rates.length ? String(L.rateAt(S, d.date || L.today()) / 100) : ''), 2, '', v => { d.rate = v; })));
const rateOf = d => L.parseAmount(d.rate || (S.x.rates.length ? String(L.rateAt(S, d.date || L.today()) / 100) : ''), 2);
const origin = () => { const p = view.p; return p.cameFrom ? () => go(p.cameFrom[0], p.cameFrom[1], p.cameFrom[2] || {}) : () => go('home'); };
function trHist() { const lim = daysAgo(120), out = []; S.tx.forEach(t => { if (t.voided || t.reverses || !['transfer', 'convert'].includes(t.type) || t.date < lim) return; const ps = postsOf(t.id), f = ps.find(p => p.n < 0), to = ps.find(p => p.n > 0); if (f && to && f.a !== to.a) out.push([f.a, to.a, t.date, t.id]); }); return out; }
function trSort(A, side) { const H = trHist(), n = {}; H.forEach(x => { const k = side === 'from' ? x[0] : x[1]; n[k] = (n[k] || 0) + 1; }); return A.map((a, i) => [a, n[a[0]] || 0, i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]).map(x => x[0]); }

// ---------- المصروف ----------
function expenseFlow(p) { const A = liqOpts(); if (!A.length) return h('div', {}, backBtn(origin()), h('p', { class: 'mut' }, 'أنشئ حساباً أولاً من «أموالي».'));
  const last = S.tx.slice().reverse().find(t => t.type === 'expense' && !t.voided && !t.reverses), lastA = last ? (postsOf(last.id).find(x => S.acc[x.a].kind === 'asset') || {}).a : null;
  const st = wzState('exp', () => ({ amt: '', acct: p.acct || (lastA && A.some(a => a[0] === lastA) ? lastA : A[0][0]), cat: null, date: L.today() })), d = st.d; if (p.acct && st.i === 0 && !d.amt) d.acct = p.acct;
  const usd = () => S.acc[d.acct] && S.acc[d.acct].cur === 'USD', C = catOrder(); if (!d.cat) d.cat = C[0][0];
  return wizard({ key: 'exp', title: 'مصروف', exit: origin(),
    steps: [{ t: 'المبلغ', body: () => { const P = numPad(d, usd), F = freqChips();
        return h('div', {}, reconBar(), P.disp, P.pad, F.length ? h('div', { class: 'qfreq' }, h('small', { class: 'mut' }, 'متكرر عندك'), h('div', { class: 'qchips' }, F.slice(0, 6).map(x => h('button', { type: 'button', class: 'fchip ' + x.sz, onclick: () => { d.amt = x.usd ? (x.amt / 100).toFixed(2) : String(x.amt); d.cat = x.cat; d.acct = x.acct; d.note = x.note; st.i = 1; render(); } },
          h('b', {}, x.note || (S.acc[x.cat] || {}).name || ''), h('span', { class: 'fa' }, x.usd ? L.fmtUsd(x.amt) : L.fmt(x.amt)))))) : null); },
      check: () => emptyAmt(d.amt) ? 'اكتب المبلغ' : null },
    { t: 'الفئة والحساب', body: () => h('div', {}, field('الفئة', h('div', { class: 'qcats' }, C.map(([id, n]) => h('button', { type: 'button', class: 'chipb' + (id === d.cat ? ' on' : ''), 'data-cat': id, onclick: () => { d.cat = id; render(); } }, catIco(n), n)),
        h('button', { type: 'button', class: 'chipb addcat', onclick: () => goFrom('more', 'cats') }, '＋ فئة'))), field('يُصرف من', pick(A, d.acct, k => { d.acct = k; render(); }, 'data-acct')), usd() ? rateField(d) : null) },
    { t: 'التاريخ', body: () => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', placeholder: 'أين صُرف؟', oninput: e => { d.note = e.target.value; } })),
        h('div', { class: 'wzsum' }, row('المبلغ', usd() ? L.fmtUsd(amtOf(d, d.acct)) : money(amtOf(d, d.acct))), row('الفئة', (S.acc[d.cat] || {}).name || ''), row('من', S.acc[d.acct].name))) }],
    consult: () => { let n = 0; try { n = amtOf(d, d.acct); if (usd()) n = E.usdToIqd(n, rateOf(d)); } catch (e) { return null; } return n >= BIG_IQD ? consultSpend(n, { cat: d.cat, title: 'مصروف ' + money(n) + ' · ' + (S.acc[d.cat] || {}).name }) : null; },
    finish: async () => { const amount = amtOf(d, d.acct), a = d.acct, cat = d.cat, dt = d.date, r = usd() ? rateOf(d) : null, note = String(d.note || '').trim(), cn = (S.acc[cat] || {}).name;
      const id = await expenseGuard(a, amount, dt, (pre, amt) => saveTx(() => { if (pre) pre(); return L.expense(S, { date: dt, acct: a, cat, amount: amt, r, note }); }, 'مصروف ' + (usd() ? L.fmtUsd(amt) : money(amt)) + ' · ' + cn));
      if (!id) return false; if (RECON) { wzReset('exp'); render(); return false; } origin()(); return true; } }); }

// ---------- الدخل: بطاقات الدخل الثابت، ودخل جديد (ثابت أو متغير) ----------
function incCard(i) { const a = S.acc[i.acct], amt = a && a.cur === 'USD' ? L.fmtUsd(i.amount) : L.fmt(i.amount), st = i.got ? '✓ استُلم لهذا الشهر' : i.days === 0 ? 'موعده اليوم' : i.days < 0 ? 'متأخر ' + (-i.days) + ' يوم' : 'بعد ' + i.days + ' يوم (' + dmy(i.due) + ')';
  const pend = S.x.round && S.x.round.inc === i.id;
  return h('div', { class: 'icard' + (i.got ? ' got' : i.days <= 0 ? ' due' : ''), 'data-inc': i.id },
    h('button', { type: 'button', class: 'ich', onclick: () => { wzReset('incedit:' + i.id); go('ops', null, { kind: 'incedit', id: i.id }); } }, h('b', {}, i.name), h('span', { class: 'ica' }, amt, h('small', {}, ' · ' + (a ? a.name : ''))), h('small', { class: 'ics' }, st)),
    pend ? btn('أكمل إغلاق الشهر', () => go('ops', null, { kind: 'round' }), 'mini') : !i.got ? btn('استلمت', () => receiveP(i), 'mini') : null); }
function receiveP(i) { let amt = i.amount, acct = i.acct; const usd = () => S.acc[acct] && S.acc[acct].cur === 'USD', box = h('div', {}), A = liqOpts();
  const draw = () => box.replaceChildren(field('المبلغ المستلم', usd() ? decIn(String(amt / 100), 2, '', v => { try { amt = L.parseAmount(v || '0', 2); } catch (e) {} }) : amtIn(amt, '0', n => { amt = n; })), field('إلى', pick(A, acct, k => { acct = k; draw(); })));
  draw(); const pn = cPanel('recvp', [h('h2', {}, 'استلمت «' + i.name + '»؟'), h('p', { class: 'askt' }, 'يبدأ «إغلاق الشهر»: المطابقة، ثم إغلاق الشهر السابق، ثم الالتزامات. لا يُضاف الراتب حتى تكتمل.'), box,
    h('div', { class: 'askb' }, btn('نعم، ابدأ', () => { if (!(amt > 0)) return toast('اكتب المبلغ', true); pn._close('ok'); act(() => FPL.roundStart(S, { inc: i.id, amount: amt, acct, date: L.today() })).then(r => { if (r) go('ops', null, { kind: 'round' }); }); }), btn('لا', () => pn._close('x'), 'alt'))], null, { sticky: true }); }
function incomeScreen() { const V = FPL.incView(S), jr = S.x.jams.filter(j => FPL.isV2(j) && !j.arch).map(j => ({ j, I: FPL.jamInfo(S, j) })).filter(x => x.I.recvNow), lent = L.debts(S).filter(d => d.dir === 'lent' && !d.settled);
  return h('div', {}, backBtn(origin()), h('h1', {}, 'الدخل'),
    S.x.round ? h('div', { class: 'rbanner' }, h('b', {}, 'إغلاق الشهر لم يكتمل'), btn('أكمله', () => go('ops', null, { kind: 'round' }), 'mini')) : null,
    V.length ? h('div', { class: 'icards' }, V.map(incCard)) : sect('', h('p', { class: 'mut' }, 'سجّل راتبك أو أي دخل ثابت كبطاقة: يذكّرك في موعده، وتضغط «استلمت» فيبدأ «إغلاق الشهر».')),
    jr.length ? sect('هذا شهر استلامك', jr.map(({ j, I }) => h('div', { class: 'r' }, h('span', {}, j.name + ': ' + money(I.recv)), btn('استلمت', () => jamAct(j, I.cur, 'recv'), 'mini')))) : null,
    h('div', { class: 'quick incq' }, btn('+ دخل', () => { wzReset('inc'); go('ops', null, { kind: 'incnew' }); }, 'prim'), lent.length ? btn('سُدِّد لي دين', () => go('ops', null, { kind: 'repaid' }), 'alt') : null),
    (() => { const A = FPL.incView(S).length ? S.x.incs.filter(i => i.arch) : []; return A.length ? fold('مصادر مؤرشفة (' + A.length + ')', false, A.map(i => h('div', { class: 'r' }, h('span', {}, i.name), btn('إعادته', () => act(() => FPL.incArchive(S, i.id, false), 'أُعيد'), 'mini alt')))) : null; })()); }
function repaidPick() { const P = [...new Set(L.debts(S).filter(d => d.dir === 'lent' && !d.settled).map(d => d.person))];
  return h('div', {}, backBtn(() => go('ops', null, { kind: 'income' })), h('h1', {}, 'سُدِّد لي دين'), sect('من سدّد؟', P.map(n => h('button', { type: 'button', class: 'lnk srow', onclick: () => go('accts', 'person', { name: n }) }, h('span', {}, n), h('b', { class: 'sv' }, L.fmt(L.debts(S).filter(d => d.person === n && d.dir === 'lent' && !d.settled).reduce((t, d) => t + d.remaining, 0))))))); }
function incNewFlow() { const st = wzState('inc', () => ({ t: 'var', amt: '', acct: firstLiq(), date: L.today(), day: +L.today().slice(8) })), d = st.d, usd = () => S.acc[d.acct] && S.acc[d.acct].cur === 'USD';
  return wizard({ key: 'inc', title: 'دخل جديد', exit: () => go('ops', null, { kind: 'income' }),
    steps: [{ t: 'النوع', body: () => h('div', {}, h('div', { class: 'tchoice' }, [['fixed', '📅 دخل ثابت', 'راتب أو مصدر شهري: بطاقة تذكّرك في موعدها'], ['var', '💵 دخل متغير', 'مرة واحدة: مكافأة، عمل إضافي، هدية']].map(([k, t, s]) =>
        h('button', { type: 'button', class: 'tch' + (d.t === k ? ' on' : ''), 'data-t': k, onclick: () => { d.t = k; render(); } }, h('b', {}, t), h('small', {}, s))))) },
    { t: d.t === 'fixed' ? 'البطاقة' : 'المبلغ', body: () => d.t === 'fixed' ? h('div', {}, field('الاسم', h('input', { value: d.name || '', placeholder: 'مثل: راتب المستشفى', oninput: e => { d.name = e.target.value; } })),
        field('الحساب (نقد، فيزا، دولار)', pick(liqOpts(), d.acct, k => { d.acct = k; render(); })), field('المبلغ الشهري', usd() ? decIn(d.usd, 2, '0.00', v => { d.usd = v; }) : amtIn(d.mon, '0', n => { d.mon = n; })),
        field('يوم الاستلام', stepper(d.day, 1, 31, v => { d.day = v; render(); })), field('', pick([[false, 'دخل عادي'], [true, 'هذا راتبي']], !!d.sal, k => { d.sal = k; render(); })))
        : (() => { const P = numPad(d, usd); return h('div', {}, P.disp, P.pad); })(),
      check: () => d.t === 'fixed' ? (!String(d.name || '').trim() ? 'اكتب الاسم' : !(usd() ? d.usd && +d.usd > 0 : d.mon > 0) ? 'اكتب المبلغ' : null) : emptyAmt(d.amt) ? 'اكتب المبلغ' : null },
    { t: d.t === 'fixed' ? 'مراجعة' : 'الحساب والتاريخ', body: () => d.t === 'fixed' ? h('div', { class: 'wzsum' }, row('الاسم', d.name), row('المبلغ', usd() ? L.fmtUsd(L.parseAmount(d.usd, 2)) : money(d.mon)), row('الحساب', S.acc[d.acct].name), row('يوم الاستلام', String(d.day)),
        h('p', { class: 'mut' }, 'لا يُسجَّل شيء الآن. في موعده يصلك تنبيه، فتضغط «استلمت» ويبدأ «إغلاق الشهر».'))
      : h('div', {}, field('يدخل إلى', pick(liqOpts(), d.acct, k => { d.acct = k; render(); })), usd() ? rateField(d) : null, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', placeholder: 'مصدره', oninput: e => { d.note = e.target.value; } }))) }],
    finish: async () => { if (d.t === 'fixed') { const r = await act(() => FPL.incNew(S, { name: d.name.trim(), amount: usd() ? L.parseAmount(d.usd, 2) : d.mon, acct: d.acct, day: d.day, salary: !!d.sal }), 'أُضيفت بطاقة الدخل'); if (r) { go('ops', null, { kind: 'income' }); return true; } return false; }
      const amount = amtOf(d, d.acct), r = usd() ? rateOf(d) : null, id = await saveTx(() => L.income(S, { date: d.date, acct: d.acct, src: 'inc_other', amount, r, note: String(d.note || '').trim() }), 'دخل ' + amtStr(amount, S.acc[d.acct].cur));
      if (id) { go('ops', null, { kind: 'income' }); return true; } return false; } }); }
function incEditFlow(id) { const i = S.x.incs.find(x => x.id === id); if (!i) return h('p', {}, 'المصدر غير موجود.'); const usd = () => S.acc[i.acct] && S.acc[i.acct].cur === 'USD';
  const T = S.tx.filter(t => t.meta && t.meta.inc === id && !t.voided).slice(-12).reverse();
  return h('div', {}, wizard({ key: 'incedit:' + id, title: 'تعديل ' + i.name, exit: () => go('ops', null, { kind: 'income' }), init: () => ({ name: i.name, mon: i.amount, usd: String(i.amount / 100), acct: i.acct, day: i.day }),
    steps: [{ t: 'البطاقة', body: d => h('div', {}, field('الاسم', h('input', { value: d.name, oninput: e => { d.name = e.target.value; } })), field('الحساب', pick(liqOpts(S.acc[i.acct].cur), d.acct, k => { d.acct = k; render(); })),
      field('المبلغ الشهري', usd() ? decIn(d.usd, 2, '', v => { d.usd = v; }) : amtIn(d.mon, '0', n => { d.mon = n; })), field('يوم الاستلام', stepper(d.day, 1, 31, v => { d.day = v; render(); }))),
      check: d => !String(d.name || '').trim() ? 'اكتب الاسم' : null }],
    finish: async d => { const r = await act(() => { FPL.incEdit(S, id, { name: d.name.trim(), amount: usd() ? L.parseAmount(d.usd, 2) : d.mon, acct: d.acct, day: d.day }); return true; }, 'حُفظ'); if (r) { go('ops', null, { kind: 'income' }); return true; } return false; } }),
    T.length ? sect('آخر الاستلامات', T.map(t => row(dmy(t.date), money(postsOf(t.id).reduce((s, x) => s + Math.max(0, x.iqd), 0))))) : null,
    sect('', btn('أرشفة البطاقة', () => ask('أرشفة «' + i.name + '»؟', 'تتوقف تذكيراته، وتبقى استلاماته في السجل.', 'نعم', () => act(() => FPL.incDelete(S, id), 'أُرشفت').then(() => go('ops', null, { kind: 'income' }))), 'alt mini'))); }

// ---------- التحويل ----------
function transferFlow(p) { const A = liqOpts(); if (A.length < 2 && !L.debts(S).length) return h('div', {}, backBtn(origin()), h('p', { class: 'mut' }, 'التحويل يحتاج حسابين. أضف حساباً من «أموالي».'));
  const st = wzState('tr', () => { const H = trHist().sort((a, b) => a[2] < b[2] ? 1 : -1)[0]; return { from: p.from || (H && A.some(a => a[0] === H[0]) ? H[0] : (trSort(A, 'from')[0] || [])[0]), to: H && !p.from && A.some(a => a[0] === H[1]) ? H[1] : null, amt: '', date: L.today() }; }), d = st.d;
  if (!d.to || d.to === d.from) d.to = (trSort(A, 'to').find(a => a[0] !== d.from) || [])[0] || null;
  const F = () => S.acc[d.from], T = () => d.to && S.acc[d.to], diff = () => T() && F().cur !== T().cur, both = () => T() && F().cur === 'USD' && T().cur === 'USD';
  return wizard({ key: 'tr', title: 'تحويل', exit: origin(),
    steps: [{ t: 'من وإلى', body: () => h('div', {}, field('من', pick(trSort(A, 'from'), d.from, k => { d.from = k; if (d.to === k) d.to = null; render(); }, 'data-from')),
        field('إلى', h('div', {}, pick(trSort(A, 'to').filter(a => a[0] !== d.from), d.to, k => { d.to = k; render(); }, 'data-to'), btn('👤 إلى شخص (دين)', () => go('ops', null, { kind: 'toperson' }), 'alt mini')))),
      check: () => !d.from || !d.to ? 'اختر الحسابين' : null },
    { t: 'المبلغ', body: () => { const P = numPad(d, () => F().cur === 'USD', () => { if (diff() && !d.touched2 && S.x.rates.length) { let a = 0; try { a = L.parseAmount(d.amt || '0', F().cur === 'USD' ? 2 : 0); } catch (e) {} const r = S.rate; d.amt2 = !a ? '' : F().cur === 'IQD' ? (Number(E.rd(BigInt(a) * 1000000n, BigInt(r))) / 100).toFixed(2) : String(E.usdToIqd(a, r)); if (rx) rx.value = d.amt2; } });
        const rx = diff() ? decIn(d.amt2 || '', T().cur === 'USD' ? 2 : 0, '', v => { d.amt2 = v; d.touched2 = true; }) : null;
        return h('div', {}, P.disp, P.pad, diff() ? field('المبلغ المستلم بعملة «' + T().name + '» (محسوب بسعرك المعتمد ويمكن تعديله)', rx) : null, both() ? rateField(d) : null,
          diff() ? btn('حاسبة الدينار والدولار', () => cPanel('fxp', [h('h2', {}, 'حاسبة الدينار والدولار'), fxForm()]), 'alt mini') : null); },
      check: () => { if (emptyAmt(d.amt)) return 'اكتب المبلغ'; if (diff()) { try { if (!(L.parseAmount(d.amt2 || '0', T().cur === 'USD' ? 2 : 0) > 0)) return 'اكتب المبلغ المستلم'; } catch (e) { return e.message; } } return null; } },
    { t: 'التاريخ', body: () => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } })),
        h('div', { class: 'wzsum' }, row('من', F().name), row('إلى', T().name), row('المبلغ', amtStr(amtOf(d, d.from), F().cur))), h('p', { class: 'mut' }, 'التحويل بين حساباتك لا يُحسب دخلاً ولا مصروفاً.')) }],
    finish: async () => { const amount = amtOf(d, d.from), amount2 = diff() ? L.parseAmount(d.amt2, T().cur === 'USD' ? 2 : 0) : 0, r = both() ? rateOf(d) : null, f = d.from, t = d.to;
      const go2 = async () => { const id = await saveTx(() => L.transfer(S, { date: d.date, from: f, to: t, amount, amount2, r, note: String(d.note || '').trim() }), 'تحويل ' + amtStr(amount, S.acc[f].cur) + ' · ' + S.acc[f].name + ' ← ' + S.acc[t].name); if (id) { wzReset('tr'); origin()(); } };
      if (amount > E.bal(S, f)) { ask('المبلغ أكبر من الرصيد', 'رصيد «' + S.acc[f].name + '» ' + accBal(f) + '. تسجيله رغم ذلك؟', 'نعم، سجّله', go2); return false; } await go2(); return false; } }); }
function toPerson() { const P = people();
  return h('div', {}, backBtn(() => go('ops', null, { kind: 'transfer' })), h('h1', {}, 'تحويل إلى شخص'), sect('ما نوعه؟',
    h('div', { class: 'tchoice' }, h('button', { type: 'button', class: 'tch', onclick: () => go('ops', null, { kind: 'payperson' }) }, h('b', {}, 'سداد دين عليّ'), h('small', {}, 'تختار الشخص ثم الدين فتسدده')),
      h('button', { type: 'button', class: 'tch', onclick: () => { wzReset('debtnew'); go('accts', 'debtnew', {}); } }, h('b', {}, 'دين جديد لي عنده'), h('small', {}, 'أقرضته الآن'))))); }
function payPerson() { const P = [...new Set(L.debts(S).filter(d => d.dir === 'borrowed' && !d.settled).map(d => d.person))];
  return h('div', {}, backBtn(() => go('ops', null, { kind: 'toperson' })), h('h1', {}, 'سداد دين عليّ'), sect('لمن؟', P.length ? P.map(n => h('button', { type: 'button', class: 'lnk srow', onclick: () => go('accts', 'person', { name: n }) }, h('span', {}, n), h('b', { class: 'sv' }, L.fmt(L.debts(S).filter(d => d.person === n && d.dir === 'borrowed' && !d.settled).reduce((t, d) => t + d.remaining, 0))))) : h('p', { class: 'mut' }, 'لا ديون عليك.'))); }

// ---------- إغلاق الشهر ----------
// صفحات متتابعة: البداية ← المطابقة ← إغلاق الشهر السابق (إن لزم) ← صفحة لكل التزام («سدد» أو «تخطّى») ← الخلاصة و«إتمام». الاختيارات تُحفظ في S.x.round فتكمل لاحقاً من حيث توقفت.
const rSave = fn => act(() => { fn(S.x.round); }); // حفظ اختيار واحد (لا عملية مالية)
function roundScreen() { const R = S.x.round; if (!R) return h('div', {}, backBtn(() => go('home')), h('h1', {}, 'إغلاق الشهر'), sect('', h('p', {}, 'لا يوجد إغلاق شهر مفتوح. يبدأ عندما تضغط «استلمت» على دخل ثابت.'), btn('الدخل', () => go('ops', null, { kind: 'income' }), 'alt')));
  const P = FPL.roundPlan(S), i = S.x.incs.find(x => x.id === R.inc), pages = ['start', 'recon', ...(P.closeNeed ? ['close'] : []), ...P.items.map(x => 'i:' + x.key), 'end'], k = Math.min(R.step || 0, pages.length - 1), pg = pages[k];
  const nav = n => rSave(r => { rFlush(r); r.step = n; }).then(() => window.scrollTo(0, 0));
  const head = h('div', { class: 'wzbar' }, h('button', { type: 'button', class: 'wzx', 'aria-label': 'خروج (تبقى اختياراتك)', onclick: () => { toast('إغلاق الشهر لم يكتمل: أكمله متى شئت من التنبيهات أو الدخل'); go('home'); } }, '✕'),
    h('div', { class: 'wzt' }, h('b', {}, 'إغلاق الشهر'), h('small', {}, (k + 1) + ' من ' + pages.length)));
  const dots = h('div', { class: 'wzdots', 'aria-hidden': 'true' }, pages.map((_, j) => h('i', { class: j < k ? 'done' : j === k ? 'on' : '' })));
  const sal = S.acc[R.acct].cur === 'USD' ? L.fmtUsd(R.amount) : money(R.amount);
  // ما بقي: يبقى ظاهراً طوال التوزيع
  const sur = P.surplus + Object.entries(R.recon || {}).reduce((t, [a, x]) => t + (x && x.counted != null ? x.counted - E.bal(S, a) : 0), 0); // المطابقة تجعل رصيد الحساب = الموجود فعلاً
  const alloc = Object.values((R.close && R.close.alloc) || {}).reduce((t, a) => t + (a > 0 ? a : 0), 0);
  let body, next = btn('التالي', () => nav(k + 1), 'wzn');
  if (pg === 'start') body = [h('div', { class: 'rstart' }, h('b', {}, i ? i.name : 'دخل'), h('div', { class: 'big' }, sal), h('small', { class: 'mut' }, 'إلى ' + S.acc[R.acct].name + ' · ' + dmy(R.date))),
    h('ol', { class: 'rsteps' }, h('li', {}, 'المطابقة: كم معك فعلاً في كل حساب؟'), P.closeNeed ? h('li', {}, 'إغلاق ' + mOnly(P.prev) + ': أين يذهب ما بقي منه؟') : null, P.items.length ? h('li', {}, 'الالتزامات (' + P.items.length + '): «سدد» أو «تخطّى» لكل واحد.') : null, h('li', {}, 'الخلاصة ثم «إتمام».')),
    h('p', { class: 'mut' }, 'لا يُضاف الراتب ولا يُسجَّل شيء حتى «إتمام». تستطيع الخروج والإكمال لاحقاً.'),
    btn('إلغاء إغلاق الشهر', () => ask('إلغاء إغلاق الشهر؟', 'لن يُسجَّل الراتب. تبدأ من جديد بـ«استلمت».', 'نعم، ألغِه', () => act(() => FPL.roundCancel(S), 'أُلغي').then(() => go('ops', null, { kind: 'income' }))), 'alt mini')];
  else if (pg === 'recon') body = [h('h2', {}, 'المطابقة'), h('p', { class: 'mut' }, 'اكتب الموجود فعلاً إن اختلف عن المسجّل. المطابق اتركه كما هو.'), ...P.accts.map(a => { const x = (R.recon || {})[a.id] || {}, c = x.counted != null ? x.counted : a.bal, df = c - a.bal;
      return h('div', { class: 'rrec' + (df ? ' off' : ''), 'data-rec': a.id }, h('div', { class: 'r' }, h('span', {}, a.name), h('b', {}, 'المسجّل ' + L.fmt(a.bal))),
        rBlur(amtIn(c, String(a.bal), n => { rSaveSoft(a.id, { ...x, counted: n }); })),
        df < 0 ? h('div', {}, h('small', { class: 'badc' }, 'نقص ' + L.fmt(-df) + ': أين ذهب؟'), pick([['khurda', 'خُردة'], ['exp', 'مصروف نسيته']], x.how || 'khurda', h2 => rSave(r => { r.recon[a.id] = { ...x, counted: c, how: h2 }; })),
          (x.how === 'exp') ? pick(catOrder().slice(0, 8).map(cc => [cc[0], cc[1]]), x.cat || 'c_other', cc => rSave(r => { r.recon[a.id] = { ...x, counted: c, how: 'exp', cat: cc }; })) : null)
        : df > 0 ? h('div', {}, h('small', { class: 'okc' }, 'زيادة ' + L.fmt(df)), pick([['unrec', 'مبلغ غير مسجّل'], ['inc', 'دخل نسيته']], x.how || 'unrec', h2 => rSave(r => { r.recon[a.id] = { ...x, counted: c, how: h2 }; }))) : h('small', { class: 'okc' }, 'مطابق ✓')); })];
  else if (pg === 'close') { const G = P.goals, mode = (R.close && R.close.mode) || 'amt', left = Math.max(0, sur) - alloc;
    body = [h('h2', {}, 'إغلاق ' + mOnly(P.prev)), h('div', { class: 'rleft' + (left < 0 ? ' bad' : '') }, h('small', {}, 'بقي من الشهر'), h('b', {}, L.fmt(Math.max(0, sur))), h('small', {}, 'غير موزّع: ' + L.fmt(left))),
      sur <= 0 ? h('p', { class: 'badc' }, sur < 0 ? 'الشهر انتهى بنقص ' + money(-sur) + ': يُسدَّد من هذا الراتب تلقائياً.' : 'لم يبقَ شيء من الشهر السابق.')
      : G.length ? [seg([['amt', 'بمبلغ لكل هدف'], ['pct', 'بنسبة من الباقي']], mode, m => rSave(r => { r.close = { ...(r.close || {}), mode: m, alloc: {} }; })),
          ...G.map(g => { const v = ((R.close && R.close.alloc) || {})[g.id] || 0, pc = ((R.close && R.close.pct) || {})[g.id] || 0;
            return h('div', { class: 'rgoal' }, h('div', { class: 'r' }, h('span', {}, g.name), h('small', { class: 'mut' }, g.t === 'target' ? g.pct + '%' : 'مفتوح')),
              mode === 'pct' ? h('div', { class: 'r' }, h('input', { inputmode: 'numeric', value: pc || '', placeholder: '%', class: 'pctin', onchange: e => { const n = Math.max(0, Math.min(100, +L.norm(e.target.value) || 0)); rSave(r => { r.close = r.close || {}; r.close.pct = { ...(r.close.pct || {}), [g.id]: n }; r.close.alloc = { ...(r.close.alloc || {}), [g.id]: Math.floor(Math.max(0, sur) * n / 100) }; }); } }), h('b', {}, L.fmt(v)))
              : rBlur(amtIn(v || '', '0', n => rSaveClose(g.id, n)))); }),
          h('p', { class: 'mut' }, 'الباقي غير الموزّع يُرحَّل إلى هذا الشهر.')] : h('p', { class: 'mut' }, 'لا أهداف ادخار بعد: يُرحَّل الباقي إلى هذا الشهر. أنشئ هدفاً من «أموالي» ← الالتزامات ← الادخار.')];
    if (left < 0) next = btn('التالي', () => toast('التوزيع أكبر مما بقي', true), 'wzn'); }
  else if (pg.startsWith('i:')) { const x = P.items.find(y => 'i:' + y.key === pg), o = ((R.items || {})[x.key]) || {}, A = liqOpts('IQD'), acct = o.acct || (S.acc[R.acct].cur === 'IQD' ? R.acct : (A[0] || [])[0]);
    const choose = what => rSave(r => { r.items = { ...(r.items || {}), [x.key]: { ...o, do: what, acct } }; r.step = k + 1; });
    body = [h('div', { class: 'ritem' }, h('small', {}, x.k === 'goal' ? 'ادخار' : x.k === 'jam' ? 'جمعية' : x.k === 'recv' ? 'جمعية' : 'قسط'), h('h2', {}, x.name), h('div', { class: 'big' }, L.fmt(x.amount)), h('small', { class: 'mut' }, String(x.sub).replace(/\d{4}-\d{2}/g, m => mOnly(m)))),
      x.k !== 'goal' ? field(x.k === 'recv' ? 'إلى' : 'من', pick(A, acct, a => rSave(r => { r.items = { ...(r.items || {}), [x.key]: { ...o, acct: a } }; }))) : h('p', { class: 'mut' }, 'يُحجز في الادخار من راتبك. المال لا يتحرك من حسابك.'),
      o.do ? h('p', { class: o.do === 'pay' ? 'okc' : 'mut' }, o.do === 'pay' ? '✓ اخترت: ' + (x.k === 'recv' ? 'استلمت' : 'سدد') : 'اخترت: تخطّى') : null,
      h('div', { class: 'rbtns' }, btn(x.k === 'recv' ? 'استلمت' : 'سدد', () => choose('pay'), 'prim'), btn(x.k === 'recv' ? 'لاحقاً' : 'تخطّى', () => choose('skip'), 'alt'))];
    next = null; }
  else { const its = P.items.map(x => ({ x, o: (R.items || {})[x.key] || {} })), pay = its.filter(y => y.o.do === 'pay');
    body = [h('h2', {}, 'الخلاصة'), h('div', { class: 'wzsum' }, row('الدخل', sal), ...Object.entries(R.recon || {}).filter(([a, x]) => x && x.counted != null && x.counted !== E.bal(S, a)).map(([a, x]) => row('مطابقة ' + S.acc[a].name, sgn(x.counted - E.bal(S, a)) + ' · ' + ({ khurda: 'خُردة', exp: 'مصروف', inc: 'دخل', unrec: 'غير مسجّل' })[x.how || (x.counted < E.bal(S, a) ? 'khurda' : 'unrec')])),
        P.closeNeed ? row('إغلاق ' + mOnly(P.prev), alloc ? 'للأهداف ' + L.fmt(alloc) + ' · يُرحَّل ' + L.fmt(Math.max(0, sur) - alloc) : 'يُرحَّل ' + L.fmt(Math.max(0, sur))) : null,
        ...pay.map(y => row((y.x.k === 'recv' ? 'استلام ' : y.x.k === 'goal' ? 'ادخار ' : 'سداد ') + y.x.name, L.fmt(y.x.amount))), its.length - pay.length ? row('متخطّى', String(its.length - pay.length)) : null),
      h('p', { class: 'mut' }, 'المتخطّى يبقى مستحقاً ويظهر في المتاح للصرف.')];
    next = btn('إتمام', async () => { const r = await act(() => { rFlush(S.x.round); return FPL.roundCommit(S); }, 'اكتمل إغلاق الشهر ✓'); if (r) { if (r.learned && r.learned.length && i) { toast('موعد «' + i.name + '» صار يوم ' + r.learned[0].to + ' (استلمته 3 مرات فيه)'); try { acSalNote(i, r.learned[0]); } catch (e) {} } go('home'); } }, 'wzn'); }
  return h('div', { class: 'wz round' }, head, dots, h('div', { class: 'wzbody' }, body), h('div', { class: 'wznav' }, k > 0 ? btn('رجوع', () => nav(k - 1), 'alt wzb') : null, next)); }
// ما يُكتب في الخانات يُحفظ عند الخروج من الخانة أو عند «التالي» (لا إعادة رسم أثناء الكتابة)
let RPEND = { recon: {}, alloc: {} };
const rFlush = r => { Object.entries(RPEND.recon).forEach(([a, x]) => { r.recon = { ...(r.recon || {}), [a]: { ...((r.recon || {})[a] || {}), ...x } }; }); if (Object.keys(RPEND.alloc).length) { r.close = r.close || { mode: 'amt' }; r.close.alloc = { ...(r.close.alloc || {}), ...RPEND.alloc }; } RPEND = { recon: {}, alloc: {} }; };
const rSaveSoft = (acct, x) => { RPEND.recon[acct] = x; };
const rSaveClose = (gid, n) => { RPEND.alloc[gid] = n; };
const rBlur = el => { el.addEventListener('change', () => rSave(rFlush)); return el; };

// ---------- «لماذا قررت؟»: سبب اختياري للعمليات الكبيرة (S.x.set.decs) ----------
const BIG_IQD = 250000, BIG_TYPES = ['buy_metal', 'sell_metal', 'buy_stock', 'sell_stock', 'convert', 'sell_asset'];
const txAmt = id => postsOf(id).reduce((s, p) => s + Math.max(p.iqd, 0), 0);
const isConvert = t => t.type === 'convert' || (t.type === 'transfer' && new Set(postsOf(t.id).map(p => S.acc[p.a].cur)).size > 1);
function txBig(id) { const t = S.tx.find(x => x.id === id); if (!t || t.voided || t.reverses) return false; if (BIG_TYPES.includes(t.type) || isConvert(t)) return true; return ['expense', 'transfer'].includes(t.type) && txAmt(id) >= BIG_IQD; }
const decs = () => S.x.set.decs || [];
const decOfTx = id => decs().find(d => d.tx === id);
const whyBtn = id => typeof txBig === 'function' && txBig(id) && !decOfTx(id) ? ['لماذا قررت؟', () => go('insights', 'decisions', { tx: id })] : null;
function whyOffer(id) { const w = whyBtn(id); if (w) snack('سُجّلت العملية', null, w); }

// ---------- الشاشة ----------
SCREENS.ops = (sub) => { if (sub === 'edit') return editScreen(view.p.id); const p = view.p, k = p.kind || 'expense';
  if (k === 'income' && p.var) { const st = wzState('inc', () => ({ t: 'var', amt: '', acct: firstLiq(), date: L.today(), day: +L.today().slice(8) })); if (!p._v) { p._v = 1; st.d.t = 'var'; if (p.acct) st.d.acct = p.acct; if (st.i === 0) st.i = 1; } return incNewFlow(); }
  if (k === 'income') return incomeScreen();
  if (k === 'incnew') return incNewFlow();
  if (k === 'incedit') return incEditFlow(p.id);
  if (k === 'repaid') return repaidPick();
  if (k === 'transfer' || k === 'fx') return transferFlow(p);
  if (k === 'toperson') return toPerson();
  if (k === 'payperson') return payPerson();
  if (k === 'round') return roundScreen();
  if (k === 'log') return h('div', {}, backBtn(origin()), h('h1', {}, 'السجل'), txList2());
  return expenseFlow(p); };
