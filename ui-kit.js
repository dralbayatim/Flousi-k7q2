'use strict';
// ===== f1-v5: أدوات الواجهة المشتركة =====
// المعالج (wizard): كل إجراء بثلاث خطوات كحد أقصى، «رجوع» و«التالي» في كل خطوة، و✕ كبير للخروج دون حفظ، وآخر خطوة «حفظ» (ومعها «استشر» حين يلزم).
// التأكيد (ask): كل حذف أو إخفاء أو بيع أو قرار يُسأل عنه بـ«نعم» أو «لا».
// حارس الخروج (LEAVE): شاشة فيها تعديلات لم تُحفظ تسأل قبل مغادرتها. ذاكرة التبويب (TABMEM): العودة إلى تبويب تعيدك إلى ما تركته فيه.
// استشر (consult): تحليل من أرقامك قبل القرار أو لعنصر قائم، لا يسجّل أي عملية.

// ---------- المعالج ----------
const WZ = {};
const wzState = (key, init) => WZ[key] || (WZ[key] = { i: 0, d: init ? init() : {} });
const wzReset = key => { delete WZ[key]; };
function wizard(o) { const st = wzState(o.key, o.init), n = o.steps.length; if (st.i >= n) st.i = n - 1; const i = st.i, step = o.steps[i], last = i === n - 1;
  const exit = () => { wzReset(o.key); (o.exit || (() => go('home')))(); };
  const check = () => { const e = step.check ? step.check(st.d) : null; if (e) { toast(e, true); return false; } return true; };
  const next = async () => { if (!check()) return; if (!last) { st.i = i + 1; render(); if (!SHEET) window.scrollTo(0, 0); return; }
    return save(); };
  const save = () => { if (o.confirm) { const q = o.confirm(st.d); if (q) return ask(q[0], q[1], q[2] || 'نعم', fin); } return fin(); }; // التأكيد بنعم أو لا قبل البيع والسداد، من «حفظ» أو من «استشر»
  const fin = async () => { if (st.busy) return; st.busy = true; try { const ok = await o.finish(st.d); if (ok) wzReset(o.key); } catch (e) { toast(e.message || String(e), true); } finally { st.busy = false; } };
  const c = last && o.consult ? o.consult(st.d) : null;
  return h('div', { class: 'wz', 'data-wz': o.key },
    h('div', { class: 'wzbar' }, h('button', { type: 'button', class: 'wzx', 'aria-label': 'خروج دون حفظ', onclick: exit }, '✕'),
      h('div', { class: 'wzt' }, h('b', {}, o.title), n > 1 ? h('small', {}, (i + 1) + ' من ' + n + (step.t ? ' · ' + step.t : '')) : step.t ? h('small', {}, step.t) : null)),
    n > 1 ? h('div', { class: 'wzdots', 'aria-hidden': 'true' }, o.steps.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' }))) : null,
    h('div', { class: 'wzbody' }, step.body(st.d, st)),
    h('div', { class: 'wznav' }, i > 0 ? btn('رجوع', () => { st.i = i - 1; render(); if (!SHEET) window.scrollTo(0, 0); }, 'alt wzb') : null,
      c ? btn('استشر', () => { if (!check()) return; consultPanel(c, save); }, 'alt wzc') : null,
      btn(last ? (o.finishLabel || 'حفظ') : 'التالي', next, 'wzn'))); }

// ---------- التأكيد بنعم أو لا ----------
function ask(title, text, yes, onYes, opt = {}) { const p = cPanel('askp', [h('h2', {}, title), text ? h('p', { class: 'askt' }, text) : null,
  h('div', { class: 'askb' }, btn(yes || 'نعم', async () => { p._close('yes'); await onYes(); }, opt.danger ? 'danger' : ''), btn(opt.no || 'لا', () => { p._close('no'); if (opt.onNo) opt.onNo(); }, 'alt'))], null, { sticky: true }); return p; }

// ---------- حارس الخروج: تعديلات لم تُحفظ ----------
// LEAVE = { key: vkey(view) للشاشة التي فيها التعديل، dirty(), save(), drop(), back? (نص زر العودة) }
let LEAVE = null;
function leaveGuard(tab, sub, p) { const L0 = LEAVE; if (!L0 || L0.key !== vkey(view) || L0.asking) return false; if (tab === view.tab && (sub || null) === view.sub && !(p && p.leaveOk)) return false;
  let dirty = false; try { dirty = L0.dirty(); } catch (e) {} if (!dirty) { LEAVE = null; return false; }
  L0.asking = true; const cont = () => { LEAVE = null; go(tab, sub, p); };
  const pn = cPanel('leavep', [h('h2', {}, 'لديك تعديلات لم تُحفظ'), h('p', { class: 'askt' }, 'ماذا تريد أن تفعل بها؟'),
    h('div', { class: 'askb col' }, btn('حفظ التعديلات', async () => { pn._close('save'); const ok = await L0.save(); if (ok !== false) cont(); }), btn(L0.dropLabel || 'تجاهل التعديلات', () => { pn._close('drop'); try { L0.drop(); } catch (e) {} cont(); }, 'alt'),
      btn(L0.back || 'العودة', () => pn._close('back'), 'alt'))], () => { L0.asking = false; }, { sticky: true }); return true; }

// ---------- ذاكرة التبويب ----------
const TABMEM = {};
function tabRemember() { try { const t = navTab(); if (TABS.some(x => x[0] === t)) TABMEM[t] = view.sub || view.tab !== t ? { tab: view.tab, sub: view.sub, p: view.p } : null; } catch (e) {} }
function navGo(k) { if (navTab() === k) return go(k); const m = TABMEM[k]; if (m && (m.sub || m.tab !== k)) return go(m.tab, m.sub, m.p); go(k); }

// ---------- تنسيق ----------
const dmy = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number), cy = +L.today().slice(0, 4); return dd ? dd + '/' + m + (y !== cy ? '/' + y : '') : m + '/' + y; }; // 1/12 أو 1/12/2027
const mOnly = k => { const [y, m] = k.split('-').map(Number); return MONTHS_AR[m - 1] + (y !== +L.today().slice(0, 4) ? ' ' + y : ''); };
const MONTHS_AR = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const amtIn = (val, ph, on) => h('input', { inputmode: 'numeric', placeholder: ph || '0', value: val ? L.fmt(+val) : '', autocomplete: 'off', class: 'amtin', oninput: e => { const raw = L.norm(e.target.value).replace(/\D/g, '').slice(0, 15); e.target.value = raw ? L.fmt(+raw) : ''; on(raw ? +raw : 0); } });
const pick = (items, cur, f, attr) => h('div', { class: 'qcats noswipe' }, items.map(([k, t, sub]) => h('button', { type: 'button', class: 'chipb' + (k === cur ? ' on' : '') + (sub ? ' chbal' : ''), [attr || 'data-k']: k, onclick: () => f(k) }, t, sub ? h('small', { class: 'cbal' }, sub) : null)));
const field = (label, ...k) => h('label', { class: 'f' }, h('span', {}, label), ...k);
const liqOpts = (cur) => userAccts(a => a.kind === 'asset' && a.liquid && (!cur || a.cur === cur)).map(a => [a.id, a.name + (a.cur === 'USD' ? ' ($)' : ''), accBal(a.id)]);
const dayPick = (d, k) => { d[k] = d[k] || L.today(); const which = d[k] === L.today() ? 'today' : d[k] === daysAgo(1) ? 'yest' : 'other';
  return [seg([['today', 'اليوم'], ['yest', 'أمس'], ['other', 'تاريخ آخر']], d['_' + k] || which, w => { d['_' + k] = w; if (w === 'today') d[k] = L.today(); else if (w === 'yest') d[k] = daysAgo(1); render(); }),
    (d['_' + k] || which) === 'other' ? h('input', { type: 'date', max: L.today(), value: d[k], onchange: e => { d[k] = e.target.value || L.today(); } }) : null]; };

// ---------- استشر: تحليل من أرقامك ----------
// يعيد { k, title, verdict: ok|warn|red, lines: [...] }. لا يكتب شيئاً. يُحفظ في «أرشيف الاستشارات» فقط إن طلبت ذلك.
const sal0 = () => { try { const s = FM.salary(S); return s ? s.amount : 0; } catch (e) { return 0; } };
const pctOf = (a, b) => b > 0 ? Math.round(a / b * 100) : null;
function consultSpend(amount, o = {}) { const A = FPL.avail(S), sal = sal0(), lines = [], dl = Math.max(1, +L.monthEnd(L.mkey(L.today())).slice(8) - +L.today().slice(8) + 1);
  let v = 'ok'; const after = A.avail - amount;
  lines.push('المتاح للصرف الآن ' + money(A.avail) + '، وبعد هذا ' + money(after) + '.');
  if (after < 0) { v = 'red'; lines.push('يتجاوز المتاح للصرف بـ ' + money(-after) + ': ستمس مدخراتك أو التزامات هذا الشهر.'); }
  else if (after < A.avail * 0.25) { v = 'warn'; lines.push('يبقى لك ' + money(Math.floor(after / dl)) + ' يومياً حتى آخر الشهر (' + dl + ' يوماً).'); }
  else lines.push('يبقى لك نحو ' + money(Math.floor(after / dl)) + ' يومياً حتى آخر الشهر.');
  if (sal) { const p = pctOf(amount, sal); lines.push('المبلغ يساوي ' + p + '% من دخلك الشهري الثابت.'); if (p >= 50 && v === 'ok') v = 'warn'; }
  if (A.due > 0) lines.push('عليك هذا الشهر التزامات لم تُدفع: ' + money(A.due) + ' (محسوبة في المتاح).');
  if (A.saved > 0 && after < 0) lines.push('مدخراتك ' + money(A.saved) + '. السحب منها يؤخر أهدافك.');
  if (o.cat) { try { const b = L.budget(S).find(x => x.g === (S.acc[o.cat] || {}).group); if (b && b.limit > 0 && b.spent + amount > b.limit) { lines.push('يتجاوز حد «' + b.g + '» هذا الشهر (' + money(b.spent + amount) + ' من ' + money(b.limit) + ').'); if (v === 'ok') v = 'warn'; } } catch (e) {} }
  return { k: 'spend', title: o.title || 'صرف ' + money(amount), verdict: v, lines, amount }; }
function consultCommit(monthly, o = {}) { const sal = sal0(), mc = FPL.monthlyCommit(S), lines = [], tot = mc.jam + mc.inst + (o.kind === 'save' ? 0 : monthly); let v = 'ok';
  if (sal) { const p = pctOf(tot, sal); lines.push('التزاماتك الشهرية ستصبح ' + money(tot) + '، أي ' + p + '% من دخلك الثابت.'); if (p > 30) v = 'red'; else if (p > 20) v = 'warn';
    if (o.kind === 'save') { const s = pctOf(mc.save + monthly, sal); lines.push('ادخارك الشهري سيصبح ' + money(mc.save + monthly) + ' (' + s + '% من دخلك). 20% فما فوق ممتاز، وأقل من 10% قليل.'); v = s >= 10 ? 'ok' : 'warn'; } }
  else lines.push('سجّل دخلك الثابت ليقيس المستشار الالتزام على دخلك.');
  if (o.total) lines.push('المجموع على المدة كاملة ' + money(o.total) + '.');
  const A = FPL.avail(S); if (monthly > A.avail && o.kind !== 'save') { lines.push('أكبر من المتاح للصرف الآن (' + money(A.avail) + ').'); if (v === 'ok') v = 'warn'; }
  return { k: o.kind || 'commit', title: o.title || 'التزام ' + money(monthly) + ' شهرياً', verdict: v, lines, amount: monthly }; }
// عنصر قائم: وضعه منذ اقتنائه (قطعة ذهب، أصل، هدف، جمعية، قسط، دين)
function consultItem(k, id) { const lines = [], days = d => Math.max(0, Math.round((Date.parse(L.today()) - Date.parse(d)) / 864e5)), dur = d => { const n = days(d); return n >= 365 ? (Math.round(n / 36.5) / 10) + ' سنة' : n >= 60 ? Math.round(n / 30) + ' شهراً' : n + ' يوماً'; };
  let v = 'ok', title = '';
  if (k === 'piece') { const p = L.pieces(S).find(x => x.id === id); if (!p) return null; const buy = S.tx.find(t => t.meta && t.meta.piece === id && t.type !== 'sell_metal' && !t.voided); title = p.label || (p.metal === 'G' ? 'قطعة ذهب' : 'قطعة فضة');
    const ch = p.cost ? (p.theo / p.cost - 1) * 100 : 0; lines.push('عندك منذ ' + (buy ? dur(buy.date) + ' (' + dmy(buy.date) + ')' : '—') + '.', 'كلّفتك ' + money(p.cost) + '، وقيمتها المعدنية اليوم بأسعارك المعتمدة ' + money(p.theo) + ' (' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%).');
    if (buy) { const r0 = L.rateAt(S, buy.date), dch = (S.rate / r0 - 1) * 100; lines.push('الدولار في المدة نفسها ' + (dch >= 0 ? '+' : '') + dch.toFixed(1) + '%، فقيمتها بالدولار ' + (ch - dch >= 0 ? 'ارتفعت' : 'انخفضت') + ' تقريباً ' + Math.abs(ch - dch).toFixed(1) + '%.'); }
    lines.push('القيمة المعدنية لا تشمل المصنعية: الصائغ يدفع عادة أقل منها قليلاً.'); v = ch < -5 ? 'warn' : 'ok'; }
  else if (k === 'asset') { const a = S.acc[id]; if (!a) return null; const val = L.valuations(S).find(x => x.id === id), first = S.post.find(p => p.a === id); title = a.name;
    lines.push('القيمة الدفترية ' + money(E.bal(S, id)) + (val && val.last ? '، وآخر تقييم ' + money(val.last.v) + ' (' + dmy(val.last.d) + ')' : '، ولم يُقيَّم بعد') + '.'); if (first) lines.push('مسجّل منذ ' + dur(first.date) + '.');
    if (val && val.last && days(val.last.d) > 180) { lines.push('آخر تقييم أقدم من 6 أشهر: حدّثه لتبقى ثروتك دقيقة.'); v = 'warn'; } }
  else if (k === 'goal') { const g = FPL.goalsAll(S).find(x => x.id === id); if (!g) return null; title = g.name; const sal = sal0();
    if (g.t === 'gold') { const P = g.plan; lines.push('كل ' + (g.every === 1 ? 'شهر' : g.every + ' أشهر') + ' ' + (g.mode === 'g' ? (g.val / 1000).toLocaleString('en-US') + ' غرام' : money(g.val)) + '.', 'حقّقته ' + P.hit + ' من ' + P.periods.length + ' مرة منذ البدء.'); v = P.periods.length && P.hit / P.periods.length < 0.5 ? 'warn' : 'ok'; }
    else { lines.push('مدّخر فيه ' + money(g.allocated) + (g.t === 'target' ? ' من ' + money(g.target) + ' (' + g.pct + '%)' : '') + '.', 'المطلوب شهرياً ' + money(g.monthly) + (sal ? ' (' + pctOf(g.monthly, sal) + '% من دخلك)' : '') + (g.paidMonth ? '، ومدفوع لهذا الشهر.' : '، ولم يُدفع لهذا الشهر بعد.'));
      if (g.t === 'target' && g.monthsLeft) lines.push('يبقى ' + g.monthsLeft + ' شهراً حتى ' + dmy(g.targetDate) + '.'); if (!g.paidMonth) v = 'warn'; } }
  else if (k === 'jam') { const j = S.x.jams.find(x => x.id === id); if (!j || !FPL.isV2(j)) return null; const I = FPL.jamInfo(S, j); title = j.name;
    lines.push('تدفع ' + money(I.pay) + ' في كل شهر لغيرك، وتستلم ' + money(I.recv) + ' في شهرك' + (I.nextRecv ? ' (' + dmy(I.nextRecv.m + '-01') + ')' : '') + '.', 'دفعت ' + I.paid + ' من ' + (I.paid + I.toPay) + ' شهراً، ويبقى ' + money(I.leftSum) + '.', 'الجمعية لا تزيد مالك ولا تنقصه على الدورة كاملة: هي ادخار إجباري أو قرض بلا فائدة.');
    if (I.owe.length) { lines.push('عليك ' + I.owe.length + ' شهر لم يُدفع (' + money(I.oweSum) + ').'); v = 'warn'; } }
  else if (k === 'inst') { const q = S.x.insts.find(x => x.id === id); if (!q) return null; const I = FPL.instInfo(S, q), sal = sal0(); title = q.name;
    lines.push((q.kind === 'y' ? 'قسط سنوي ' : 'قسط شهري ') + money(q.amount) + (sal ? ' (' + pctOf(q.kind === 'y' ? q.amount / 12 : q.amount, sal) + '% من دخلك الشهري)' : '') + '.', I.leftN != null ? 'دفعت ' + I.paidN + ' ويبقى ' + I.leftN + ' (' + money(I.leftSum) + ') حتى ' + dmy(I.end + '-01') + '.' : 'قسط مفتوح بلا نهاية.');
    if (I.owe.length) { lines.push('متأخر: ' + I.owe.length + ' (' + money(I.oweSum) + ').'); v = 'warn'; } }
  else if (k === 'debt') { const D = L.debts(S).filter(d => d.person === id && !d.settled); if (!D.length) return null; title = id; const lent = D.filter(d => d.dir === 'lent').reduce((t, d) => t + d.remaining, 0), bor = D.filter(d => d.dir !== 'lent').reduce((t, d) => t + d.remaining, 0);
    if (lent) lines.push('لك عنده ' + money(lent) + '.'); if (bor) lines.push('عليك له ' + money(bor) + '.'); const old = D.map(d => d.date).sort()[0]; lines.push('أقدم دين منذ ' + dur(old) + '.');
    if (D.some(d => d.overdue)) { lines.push('فيه دين متأخر عن موعده.'); v = 'warn'; } const s = E.snap(S); if (bor > s.liq) { lines.push('ما عليك له أكبر من سيولتك كلها.'); v = 'red'; } }
  return { k, title: title || 'استشارة', verdict: v, lines }; }
const VERD = { ok: ['✓ مناسب', 'okc'], warn: ['⚠ انتبه', 'warnc'], red: ['✕ غير مناسب الآن', 'badc'] };
function consultPanel(c, onSave, opt = {}) { if (!c) return toast('لا توجد بيانات كافية للاستشارة', true); const V = VERD[c.verdict] || VERD.ok;
  const p = cPanel('consultp', [h('h2', {}, 'استشر · ' + c.title), h('p', { class: 'cverd ' + V[1] }, V[0]), h('ul', { class: 'clines' }, c.lines.map(t => h('li', {}, t))),
    h('p', { class: 'mut' }, 'تحليل من أرقامك داخل التطبيق، وليس استشارة مالية. لا يُسجَّل شيء.'),
    h('div', { class: 'askb col' }, onSave ? btn(opt.saveLabel || 'حفظ', () => { p._close('save'); onSave(); }) : null, btn('احفظ الاستشارة في الأرشيف', () => act(() => FPL.consultSave(S, c), 'حُفظت في أرشيف الاستشارات').then(() => p._close('x')), 'alt'),
      btn(onSave ? 'تعديل' : 'إغلاق', () => p._close('x'), 'alt'))]); return p; }
const consultBtn = (k, id, label) => btn(label || 'استشر', () => consultPanel(consultItem(k, id)), 'alt mini cbtn');

// ---------- لوحات الإضافة فوق الشاشة (f1-v5.1) ----------
// مثل لوحة «اعتمد السعر»: لوحة في وسط الشاشة، والصفحة تحتها ظاهرة. ✕ يغلقها، وكل ما بعد «حفظ» يعيدك إلى الصفحة.
function drawSheet() { const old = document.getElementById('wsheet'); if (old) old.remove(); document.body.classList.toggle('wsopen', !!SHEET); if (!SHEET) return;
  let c = null; try { c = SHEET.tab === 'accts' ? (typeof WSUB !== 'undefined' && WSUB[SHEET.sub] ? WSUB[SHEET.sub](SHEET.p) : null) : SCREENS.assets(SHEET.sub, SHEET.p); } catch (e) { c = h('p', { class: 'mut' }, 'تعذّر فتح اللوحة: ' + (e.message || e)); }
  if (!c) { SHEET = null; document.body.classList.remove('wsopen'); return; }
  const close = () => { SHEET = null; render(); }, isWz = c.classList && c.classList.contains('wz'); let title = '';
  if (!isWz) { const hh = c.querySelector(':scope > h1'), bk = c.querySelector(':scope > .back'); title = hh ? hh.textContent : ''; if (hh) hh.remove(); if (bk) bk.remove(); }
  const box = h('div', { class: 'wsbox' }, isWz ? null : h('div', { class: 'wsh' }, h('b', {}, title), h('button', { type: 'button', class: 'x', 'aria-label': 'إغلاق', onclick: close }, '✕')), c);
  document.body.append(h('div', { id: 'wsheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'إضافة' }, h('div', { class: 'pdim' }), box)); }
