'use strict';
// ===== f1-v5: تبويب «أموالي» =====
// البطاقات: السيولة (ثابتة لا تُخفى ولا تُحذف) · المعادن · الديون · الالتزامات (الجمعيات، الأقساط، الادخار) · بطاقات الأصول التي تضيفها (عقار، سيارة، أسهم، أخرى).
// كل بطاقة تعرض حتى 6 عناصر، و«رؤية المزيد» يوسّعها حتى تغادر الشاشة. زر «الزائد» في كل بطاقة آخر عناصرها. «أضف بطاقة» شريط عريض أسفل البطاقات، ثم «تعديل».
// وضع التعديل: كل البطاقات مفتوحة، ترتيب البطاقات بالمقبض ≡، وترتيب المربعات بسحبها، وتحت كل بطاقة «إخفاء» و«حذف». لا يُحفظ شيء حتى «حفظ التعديلات».
// الترتيب والإخفاء في S.x.set.wlay وبطاقات الأصول في S.x.set.wcards (داخل النسخة الاحتياطية). عرض فقط: لا يمس أي قيد.
const RLATER = 'flousi-recon-later';
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* التخزين غير متاح */ } };
const assetsOn = () => fOn('assets');
const gramsOf = mg => (Math.round(mg) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 }) + ' غ';
const wVals = () => { const V = {}; L.valuations(S).forEach(v => { if (v.last && v.book !== 0) V[v.id] = v; }); return V; };
const vColors = { liq: '#3fbf86', gold: '#d9b65a', oth: '#6f9fd8', lia: '#e0706a' };
function goldSummary() { const held = L.pieces(S).filter(p => p.held), by = {};
  held.forEach(p => { const k = p.metal === 'G' ? 'ذهب ' + Math.round(p.fine * 24 / 100) / 100 : 'فضة'; by[k] = (by[k] || 0) + p.mg; });
  const theo = held.reduce((t, p) => t + p.theo, 0), cost = held.reduce((t, p) => t + p.cost, 0); return { held, by, theo, cost, unreal: theo - cost }; }
function wRing(parts) { const tot = parts.reduce((t, p) => t + Math.max(0, p[1]), 0) || 1, R = 50, C = 2 * Math.PI * R; let off = 0;
  const arcs = parts.filter(p => p[1] > 0).map(p => { const l = p[1] / tot * C, el = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${p[2]}" stroke-width="15" stroke-dasharray="${l.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`; off += l; return el; }).join('');
  const s = h('div', { class: 'vring', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="66" fill="none" stroke="var(--acc)" stroke-opacity=".55" stroke-width="1.4"/><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--line)" stroke-width="15"/>${arcs}</svg>`; return s; }

// ---------- البطاقات وعناصرها ----------
const ASSET_KINDS = [['prop', '🏠', 'عقار'], ['car', '🚗', 'سيارة'], ['stock', '📈', 'أسهم'], ['other', '💼', 'أخرى']];
const wcards = () => S.x.set.wcards || [];
const otherAccts = () => Object.values(S.acc).filter(a => a.type === 'other' && !a.hidden && !a.om);
const metalAccts = () => Object.values(S.acc).filter(a => a.type === 'other' && !a.hidden && a.om);
const stockHeld = () => fOn('stocks') ? FSK.view(S).filter(x => !x.hidden && x.qty > 0) : [];
// كل البطاقات الممكنة الآن (قبل الترتيب والإخفاء)
function wAll() { const C = [{ id: 'liq', ic: '💧', name: 'السيولة', fixed: 1 }];
  if (fOn('metals') && assetsOn()) C.push({ id: 'met', ic: '🪙', name: 'المعادن' });
  if (fOn('debts')) C.push({ id: 'debt', ic: '🤝', name: 'الديون' });
  C.push({ id: 'com', ic: '📌', name: 'الالتزامات' });
  wcards().forEach(c => C.push({ ...c, user: 1 }));
  const known = new Set(wcards().map(c => c.id)); if (!known.has('oth') && otherAccts().some(a => !a.card || !known.has(a.card))) C.push({ id: 'oth', ic: '💼', name: 'أصول أخرى', kind: 'other', auto: 1 });
  if (!wcards().some(c => c.kind === 'stock') && stockHeld().length && assetsOn()) C.push({ id: 'stocks', ic: '📈', name: 'أسهم', kind: 'stock', auto: 1 });
  return C; }
const wLay = () => { const l = S.x.set.wlay || {}; return { order: l.order || [], hidden: l.hidden || [], tiles: l.tiles || {} }; };
const ordered = (ids, order) => { const ix = id => { const i = order.indexOf(id); return i < 0 ? 1e6 + ids.indexOf(id) : i; }; return ids.slice().sort((a, b) => ix(a) - ix(b)); };
// العناصر داخل البطاقة: { id, el(edit) } — id ثابت لكل عنصر لحفظ ترتيبه
function cardAccts(c) { const known = new Set(wcards().map(x => x.id)); return otherAccts().filter(a => c.id === 'oth' ? (!a.card || !known.has(a.card) || a.card === 'oth') : a.card === c.id); }
function cardTotal(c) { const V = wVals(), val = a => V[a.id] ? V[a.id].value : E.bal(S, a.id);
  if (c.id === 'liq') return L.accountsView(S).filter(a => a.kind === 'asset' && a.liquid && !S.acc[a.id].hidden).reduce((t, a) => t + a.iqd, 0);
  if (c.id === 'met') return goldSummary().theo + metalAccts().reduce((t, a) => t + val(a), 0);
  if (c.kind === 'stock') return stockHeld().reduce((t, x) => t + x.mkt, 0);
  if (c.id === 'debt' || c.id === 'com') return null; return cardAccts(c).reduce((t, a) => t + val(a), 0); }
const tileBtn = (cls, attrs, kids) => h('button', { type: 'button', class: 'wt ' + (cls || ''), ...attrs }, kids);
function cardItems(c) { const V = wVals();
  if (c.id === 'liq') return userAccts(a => a.kind === 'asset' && a.liquid).map(a => { const b = E.bal(S, a.id), usd = a.cur === 'USD';
    return { id: a.id, acct: a.id, el: () => tileBtn('', { 'data-acct': a.id, onclick: () => go('accts', 'acct', { id: a.id }) }, [h('span', { class: 'wn' }, a.name), h('b', {}, usd ? L.fmtUsd(b) : L.fmt(b)), h('small', {}, usd ? '≈ ' + L.fmt(E.usdToIqd(b, S.rate)) + ' د.ع' : 'د.ع')]) }; });
  if (c.id === 'met') { const P = L.pieces(S).filter(p => p.held).sort((a, b) => (buyDate(a.id) < buyDate(b.id) ? -1 : 1));
    return [...P.map(p => ({ id: p.id, piece: p.id, el: () => tileBtn('mt ' + (p.metal === 'G' ? 'gold' : 'silver'), { 'data-piece': p.id, onclick: () => go('accts', 'piece', { id: p.id }) }, [h('i', { class: 'mic' }, p.form === 'bullion' ? '▬' : '◯'), h('span', { class: 'wn' }, p.label || (p.metal === 'G' ? 'ذهب' : 'فضة')), h('b', {}, L.fmt(p.theo)), h('small', {}, fineTxt(p)), h('small', {}, gramsOf(p.mg))]) })),
      ...metalAccts().map(a => ({ id: a.id, acct: a.id, el: () => tileBtn('mt other', { 'data-acct': a.id, onclick: () => go('accts', 'acct', { id: a.id }) }, [h('i', { class: 'mic' }, '◇'), h('span', { class: 'wn' }, a.name), h('b', {}, L.fmt(V[a.id] ? V[a.id].value : E.bal(S, a.id))), h('small', {}, a.om)]) }))]; }
  if (c.id === 'com') return comItems();
  if (c.kind === 'stock') return stockHeld().map(x => ({ id: x.id, el: () => tileBtn('', { 'data-stock': x.id, onclick: () => go('assets', 'stock', { mode: 'view', id: x.id }) }, [h('span', { class: 'wn' }, x.name), h('b', {}, L.fmt(x.mkt)), h('small', {}, 'غير محقق ' + sgn(x.unreal))]) }));
  if (c.id === 'debt') return [];
  return cardAccts(c).map(a => ({ id: a.id, acct: a.id, el: () => tileBtn('', { 'data-acct': a.id, onclick: () => go('accts', 'acct', { id: a.id }) }, [h('span', { class: 'wn' }, a.name), h('b', {}, L.fmt(V[a.id] ? V[a.id].value : E.bal(S, a.id))), h('small', {}, V[a.id] ? 'تقييم ' + dmy(V[a.id].last.d) : 'بالتكلفة')]) })); }
const buyDate = pid => { const t = S.tx.find(x => x.meta && x.meta.piece === pid && x.type !== 'sell_metal' && !x.voided); return t ? t.date : '9999'; };
// زر «الزائد» داخل كل بطاقة (آخر عنصر دائماً)، و«أضف قطعة» أول عنصر في المعادن
function cardAdd(c) { if (c.id === 'liq') return tileBtn('add', { onclick: () => go('accts', 'newacct') }, [h('b', {}, '+'), h('small', {}, 'حساب')]);
  if (c.id === 'met') return tileBtn('add', { 'data-add': 'piece', onclick: () => go('accts', 'addpiece') }, [h('b', {}, '+'), h('small', {}, 'أضف قطعة')]);
  if (c.id === 'com') return tileBtn('add', { onclick: () => go('accts', 'comnew') }, [h('b', {}, '+'), h('small', {}, 'جمعية، قسط، هدف')]);
  if (c.kind === 'stock') return tileBtn('add', { onclick: () => go('assets', 'stock', { mode: 'new' }) }, [h('b', {}, '+'), h('small', {}, 'سهم')]);
  return tileBtn('add', { onclick: () => go('accts', 'assetnew', { card: c.id }) }, [h('b', {}, '+'), h('small', {}, 'أصل')]); }
// بطاقات الالتزامات الصغيرة: جمعية لكل جمعية، والأقساط، والادخار
function comItems() { const out = [];
  if (fOn('jams')) S.x.jams.filter(j => !j.arch).forEach(j => out.push({ id: 'jam:' + j.id, el: () => jamMini(j) }));
  if (fOn('recurring')) { const Q = S.x.insts.filter(q => !q.arch && q.active !== false); if (Q.length) out.push({ id: 'insts', el: () => instsMini(Q) }); }
  if (fOn('goals')) out.push({ id: 'save', el: () => saveMini() });
  return out; }
function jamMini(j) { if (!FPL.isV2(j)) { const st = L.jamState(S, j); return tileBtn('cm', { 'data-jam': j.id, onclick: () => go('more', 'jams', { id: j.id }) }, [h('b', {}, j.name), h('small', {}, 'مدفوع ' + st.paid + ' من ' + st.N + (st.received ? ' · استلمت' : ''))]); }
  const I = FPL.jamInfo(S, j), cur = I.cur, line = !cur ? (I.ended ? 'انتهت' : 'تبدأ ' + dmy(j.start + '-01')) : cur.mine ? (cur.done ? 'استلمت هذا الشهر ✓' : 'شهرك: استلم ' + L.fmt(I.recv)) : cur.done ? 'دفعت هذا الشهر ✓' : 'لم تدفع · ' + L.fmt(I.pay);
  return tileBtn('cm' + (cur && !cur.mine && !cur.done ? ' due' : ''), { 'data-jam': j.id, onclick: () => go('accts', 'jam', { id: j.id }) }, [h('b', {}, j.name), h('small', {}, line), I.nextRecv && !(cur && cur.mine) ? h('small', { class: 'cm2' }, 'استلامك ' + dmy(I.nextRecv.m + '-01')) : null]); }
function instsMini(Q) { const I = Q.map(q => FPL.instInfo(S, q)), due = I.filter(x => x.owe.length), m = I.reduce((t, x) => t + (x.done ? 0 : x.kind === 'y' ? 0 : x.amount), 0);
  return tileBtn('cm' + (due.length ? ' due' : ''), { 'data-insts': '1', onclick: () => go('accts', 'insts') }, [h('b', {}, 'الأقساط'), h('small', {}, due.length ? due.length + ' مستحق · ' + L.fmt(due.reduce((t, x) => t + x.oweSum, 0)) : Q.length + ' قسط · ' + L.fmt(m) + ' شهرياً')]); }
function saveMini() { const G = FPL.goalsAll(S).filter(g => !g.arch && !g.del), mon = G.reduce((t, g) => t + (g.monthly || 0), 0), saved = FPL.avail(S).saved;
  return tileBtn('cm save', { 'data-save': '1', onclick: () => go('accts', 'save') }, [h('b', {}, 'الادخار'), h('small', {}, G.length ? L.fmt(mon) + ' شهرياً · ' + G.length + ' هدف' : 'أنشئ هدفاً'), saved ? h('small', { class: 'cm2' }, 'مدّخر ' + L.fmt(saved)) : null]); }
// بطاقة الديون: لي وعليّ، وصف لكل شخص
function debtBody() { const D = L.debts(S).filter(d => !d.settled), P = {}; D.forEach(d => { const p = P[d.person] || (P[d.person] = { name: d.person, lent: 0, bor: 0, late: false }); if (d.dir === 'lent') p.lent += d.remaining; else p.bor += d.remaining; if (d.overdue) p.late = true; });
  const LA = L.accountsView(S).filter(a => a.kind === 'liab' && !S.acc[a.id].hidden && a.bal), lent = D.filter(d => d.dir === 'lent').reduce((t, d) => t + d.remaining, 0), bor = D.filter(d => d.dir !== 'lent').reduce((t, d) => t + d.remaining, 0) + LA.reduce((t, a) => t + a.iqd, 0), ps = Object.values(P).sort((a, b) => (b.lent + b.bor) - (a.lent + a.bor)); // LA: التزامات مسجّلة كحسابات (من الإصدارات السابقة)
  return [h('div', { class: 'dsplit' }, h('div', { class: 'dl' }, h('small', {}, 'ديون لي'), h('b', { class: 'okc' }, L.fmt(lent))), h('div', { class: 'db' }, h('small', {}, 'ديون عليّ'), h('b', { class: 'badc' }, L.fmt(bor)))),
    ps.length ? h('div', { class: 'dpeople' }, ps.slice(0, DMORE.has('debt') ? 99 : 6).map(p => h('button', { type: 'button', class: 'lnk srow', 'data-person': p.name, onclick: () => go('accts', 'person', { name: p.name }) }, h('span', {}, p.name + (p.late ? ' ⚠' : '')),
      h('b', { class: 'sv' }, p.lent && p.bor ? 'لي ' + L.fmt(p.lent) + ' · عليّ ' + L.fmt(p.bor) : p.lent ? 'لي ' + L.fmt(p.lent) : 'عليّ ' + L.fmt(p.bor))))) : LA.length ? null : h('p', { class: 'mut' }, 'لا ديون مفتوحة.'),
    LA.length ? h('div', { class: 'dpeople' }, LA.map(a => h('button', { type: 'button', class: 'lnk srow', 'data-acct': a.id, onclick: () => go('accts', 'acct', { id: a.id }) }, h('span', {}, a.name), h('b', { class: 'sv' }, 'عليّ ' + L.fmt(a.iqd))))) : null,
    ps.length > 6 && !DMORE.has('debt') ? btn('رؤية المزيد (' + (ps.length - 6) + ')', () => { DMORE.add('debt'); render(); }, 'alt mini wmore') : null,
    h('div', { class: 'quick' }, btn('+ دين', () => go('accts', 'debtnew'), 'mini'))]; }
const DMORE = new Set(); // «رؤية المزيد»: يعود إلى 6 عناصر عند مغادرة الشاشة (WLASTV)

// ---------- وضع التعديل ----------
let WED = null; // { order, hidden, tiles, ren: {acct: name}, hideAcct: Set, delCards: Set }
const wedDirty = () => !!WED && JSON.stringify([WED.order, WED.hidden, WED.tiles, WED.ren, [...WED.hideAcct], [...WED.delCards]]) !== WED.snap;
function wedStart() { const l = wLay(), all = wAll().map(c => c.id); WED = { order: ordered(all, l.order), hidden: l.hidden.slice(), tiles: JSON.parse(JSON.stringify(l.tiles)), ren: {}, hideAcct: new Set(), delCards: new Set() };
  WED.snap = JSON.stringify([WED.order, WED.hidden, WED.tiles, WED.ren, [], []]); render(); }
const wedEnd = () => { WED = null; LEAVE = null; };
async function wedSave() { const D = WED; if (!D) return true; const ok = await act(() => { D.delCards.forEach(id => { S.x.set.wcards = wcards().filter(c => c.id !== id); });
    S.x.set.wlay = { order: D.order.filter(id => !D.delCards.has(id)), hidden: D.hidden.filter(id => !D.delCards.has(id)), tiles: D.tiles };
    Object.entries(D.ren).forEach(([id, n]) => { if (S.acc[id] && n && n !== S.acc[id].name) L.renameAccount(S, id, n); }); D.hideAcct.forEach(id => L.hideAccount(S, id, true)); return true; }, 'حُفظت التعديلات');
  if (ok) { wedEnd(); render(); return true; } return false; }
const wedCancel = () => { wedEnd(); render(); };
// السحب لإعادة الترتيب: يعمل باللمس والفأرة. العنصر يتبع الإصبع، ويأخذ مكان أقرب عنصر إليه
function dragSort(box, sel, opt) { let drag = null;
  const start = (e, el) => { if (e.button > 0) return; const r = el.getBoundingClientRect(); drag = { el, ox: e.clientX - r.left, oy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
    try { el.setPointerCapture(e.pointerId); } catch (x) {} if (opt.handle) { e.preventDefault(); begin(); } };
  const begin = () => { drag.moved = true; drag.el.classList.add('dragging'); box.classList.add('sorting'); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.moved) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return; begin(); }
    e.preventDefault(); const el = drag.el; el.style.transform = ''; const r = el.getBoundingClientRect(); el.style.transform = 'translate(' + (e.clientX - drag.ox - r.left) + 'px,' + (e.clientY - drag.oy - r.top) + 'px)';
    let best = null, bd = 1e9; [...box.querySelectorAll(sel)].forEach(o => { if (o === el) return; const q = o.getBoundingClientRect(), d = Math.hypot(e.clientX - (q.left + q.width / 2), e.clientY - (q.top + q.height / 2)); if (d < bd) { bd = d; best = o; } });
    if (best) { const q = best.getBoundingClientRect(), all = [...box.querySelectorAll(sel)], bi = all.indexOf(best), ei = all.indexOf(el), inside = e.clientX > q.left && e.clientX < q.right && e.clientY > q.top && e.clientY < q.bottom;
      if (inside) { if (ei < bi) best.after(el); else best.before(el); el.style.transform = ''; const r2 = el.getBoundingClientRect(); el.style.transform = 'translate(' + (e.clientX - drag.ox - r2.left) + 'px,' + (e.clientY - drag.oy - r2.top) + 'px)'; } }
    const H = innerHeight; if (e.clientY < 70) window.scrollBy(0, -12); else if (e.clientY > H - 110) window.scrollBy(0, 12); };
  const end = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; d.el.style.transform = ''; d.el.classList.remove('dragging'); box.classList.remove('sorting');
    if (d.moved) opt.done([...box.querySelectorAll(sel)].map(x => x.dataset.sid)); else if (opt.tap) setTimeout(() => opt.tap(d.el.dataset.sid), 40); }; // اللمسة تفتح لوحة المربع بعد انتهاء النقرة
  box.addEventListener('pointerdown', e => { const el = e.target.closest(sel); if (!el || !box.contains(el)) return; if (opt.handle && !e.target.closest(opt.handle)) return; start(e, el); });
  box.addEventListener('pointermove', move); box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('click', e => { const el = e.target.closest(sel); if (el && opt.tap) { e.preventDefault(); e.stopPropagation(); } }, true); }
// لوحة المربع في وضع التعديل: تسمية الحساب أو إخفاؤه، بيع الأصل، أرشفة الجمعية
function wedTile(cid, sid) { const D = WED; if (!D) return; const it = (cardItems(wAll().find(c => c.id === cid)) || []).find(x => x.id === sid) || { id: sid };
  const a = it.acct && S.acc[it.acct], kids = [h('h2', {}, a ? (D.ren[a.id] || a.name) : it.piece ? 'قطعة' : 'عنصر')];
  if (a) { const nm = h('input', { value: D.ren[a.id] || a.name, autocomplete: 'off' });
    kids.push(field('الاسم', nm), btn('اعتمد الاسم', () => { const v = nm.value.trim(); if (!v) return toast('اكتب الاسم', true); if (Object.values(S.acc).some(x => x.id !== a.id && x.name === v)) return toast('الاسم مستخدم', true); D.ren[a.id] = v; pn._close('x'); render(); }, 'mini'));
    if (a.liquid) kids.push(btn(D.hideAcct.has(a.id) ? 'إلغاء الإخفاء' : 'إخفاء الحساب', () => { if (D.hideAcct.has(a.id)) { D.hideAcct.delete(a.id); pn._close('x'); return render(); }
      if (E.bal(S, a.id) !== 0) return toast('لا يُخفى حساب فيه رصيد. انقل رصيده أولاً', true); ask('إخفاء «' + a.name + '»؟', 'يختفي من القوائم وتبقى عملياته في السجل. يُنفَّذ عند «حفظ التعديلات».', 'نعم، أخفِه', () => { D.hideAcct.add(a.id); render(); }); }, 'alt mini'));
    else kids.push(btn('بيع (حذف)', () => { pn._close('x'); ask('بيع «' + a.name + '»؟', 'الأصل يُباع عند حذفه ويذهب إلى الأرشيف بسعر بيعه.', 'نعم، بِعه', () => go('accts', 'assetsell', { id: a.id })); }, 'alt mini')); }
  else if (it.piece) kids.push(btn('بيع (حذف)', () => { pn._close('x'); ask('بيع هذه القطعة؟', 'القطعة تُباع عند حذفها وتذهب إلى الأرشيف بسعر بيعها.', 'نعم، بِعها', () => go('accts', 'psell', { id: it.piece })); }, 'alt mini'));
  else if (sid.startsWith('jam:')) { const j = S.x.jams.find(x => x.id === sid.slice(4)); if (j) kids.push(btn('أرشفة الجمعية', () => { pn._close('x'); ask('أرشفة «' + j.name + '»؟', 'تنتقل إلى أرشيف الالتزامات وتبقى دفعاتها في السجل.', 'نعم', () => act(() => FPL.jamArchive(S, j.id), 'أُرشفت')); }, 'alt mini')); }
  else kids.push(h('p', { class: 'mut' }, 'اسحبه لتغيير مكانه.'));
  const pn = cPanel('wedtile', kids); }

// ---------- الشاشة الرئيسية ----------
function wHero() { const p = L.panel(S), ex = exclInfo(), dm = p.dMonth, V = wVals(), sn = p.cur;
  const liqT = sn.liq, metT = goldSummary().theo + metalAccts().reduce((t, a) => t + (V[a.id] ? V[a.id].value : E.bal(S, a.id)), 0), othT = Math.max(0, sn.assets - liqT - metT), liaT = sn.liab; // نفس أرقام المحرك (snap) فيطابق المجموع صافي الثروة
  const own = liqT + metT + othT, parts = [['liq', 'السيولة', liqT], ['gold', 'المعادن', metT], ['oth', 'أصول أخرى', othT], ['lia', 'ديون عليك', liaT]];
  const hero = sect('', h('div', { class: 'vtop' }, h('div', {}, h('small', { class: 'hm' }, ti('صافي الثروة')), animNum(h('div', { class: 'big' }), p.nw - ex.amt, 'wnw', money),
      dm ? h('small', { class: dm < 0 ? 'hbad' : 'hok' }, (dm > 0 ? '▲ +' : '▼ ') + L.fmt(dm) + ' هذا الشهر') : null, ex.names.length ? h('small', { class: 'hm' }, ' · دون: ' + ex.names.join('، ')) : null)),
    h('div', { class: 'vmid' }, h('div', { class: 'vrw' }, wRing(parts.map(([k, , v]) => [k, v, vColors[k]])), h('div', { class: 'vrc' }, h('small', {}, 'ما تملكه'), h('b', {}, L.fmt(own)))),
      h('div', { class: 'vleg' }, parts.filter(x => x[2]).map(([k, n, v]) => h('div', {}, h('i', { style: 'background:' + vColors[k] }), h('span', {}, n), h('b', {}, (own + liaT ? Math.round(v / (own + liaT) * 100) : 0) + '%'))))),
    fold('تفاصيل صافي الثروة', false, nwBlock())); hero.classList.add('hero', 'whero'); return hero; }
function wCard(c, edit) { const items = cardItems(c), lay = edit ? WED.tiles : wLay().tiles, ids = ordered(items.map(x => x.id), lay[c.id] || []), byId = Object.fromEntries(items.map(x => [x.id, x]));
  const tot = cardTotal(c), more = !edit && ids.length > 6 && !DMORE.has(c.id), shown = more ? ids.slice(0, 6) : ids;
  const head = h('div', { class: 'wch' }, edit ? h('span', { class: 'whandle', 'aria-label': 'اسحب لتغيير الترتيب' }, '≡') : null, h('span', { class: 'vic' }, c.ic), h('b', { class: 'wct' }, c.name),
    tot != null ? h('b', { class: 'wcm' }, L.fmt(tot)) : null);
  let body;
  if (c.id === 'debt') body = h('div', { class: 'wcb' }, debtBody());
  else { const grid = h('div', { class: 'wgrid' + (c.id === 'com' ? ' cmg' : '') + (edit ? ' editing noswipe' : '') }, c.id === 'met' ? cardAdd(c) : null,
      shown.map(id => { const el = byId[id].el(); el.dataset.sid = id; if (edit) { el.classList.add('wsort'); if (WED.hideAcct.has(id)) el.classList.add('whid'); if (WED.ren[id]) { const n = el.querySelector('.wn,b'); if (n) n.textContent = WED.ren[id]; } } return el; }),
      c.id !== 'met' ? cardAdd(c) : null);
    if (edit) dragSort(grid, '.wsort', { done: o => { WED.tiles[c.id] = o; }, tap: sid => wedTile(c.id, sid) });
    body = h('div', { class: 'wcb' }, grid, !shown.length && c.id !== 'liq' && c.id !== 'met' && c.id !== 'com' ? h('p', { class: 'mut' }, 'لا شيء هنا بعد.') : null,
      more ? btn('رؤية المزيد (' + (ids.length - 6) + ')', () => { DMORE.add(c.id); render(); }, 'alt mini wmore') : null); }
  const arch = !edit && archCount(c) ? h('button', { type: 'button', class: 'warch', onclick: () => go('accts', 'archive', { c: c.id }) }, '🗄 الأرشيف (' + archCount(c) + ')') : null;
  const foot = edit && !c.fixed ? h('div', { class: 'wcf' }, btn(WED.hidden.includes(c.id) ? 'إظهار' : 'إخفاء', () => { const hid = WED.hidden.includes(c.id);
      if (hid) { WED.hidden = WED.hidden.filter(x => x !== c.id); return render(); } ask('إخفاء بطاقة «' + c.name + '»؟', 'تختفي من «أموالي» وتبقى محتوياتها كما هي، وتُظهرها من وضع التعديل متى شئت.', 'نعم، أخفِها', () => { WED.hidden.push(c.id); render(); }); }, 'alt mini'),
    btn('حذف', () => { if (!c.user) return toast('هذه البطاقة أساسية: يمكن إخفاؤها فقط', true); if (items.length) return toast('أفرغ البطاقة أولاً: بِع أصولها أو انقلها، ثم احذفها', true);
      ask('حذف بطاقة «' + c.name + '»؟', 'البطاقة فارغة. يُنفَّذ الحذف عند «حفظ التعديلات».', 'نعم، احذفها', () => { WED.delCards.add(c.id); render(); }, { danger: 1 }); }, 'alt mini')) : edit && c.fixed ? h('p', { class: 'mut wcf' }, 'السيولة ثابتة: تُعدَّل مربعاتها فقط.') : null;
  return h('div', { class: 'wc' + (edit ? ' edit' : '') + (edit && WED.hidden.includes(c.id) ? ' whid' : ''), 'data-card': c.id, 'data-sid': c.id }, head, body, arch, foot); }
function archCount(c) { try { if (c.id === 'met') return L.pieces(S).filter(p => !p.held).length + Object.values(S.acc).filter(a => a.om && a.sold).length;
  if (c.id === 'debt') return L.debts(S).filter(d => d.settled).length; if (c.id === 'com') return S.x.jams.filter(j => j.arch).length + S.x.insts.filter(q => q.arch).length + S.x.goalsDef.filter(g => g.arch && !g.del).length;
  if (c.id === 'liq') return Object.values(S.acc).filter(a => a.type && a.liquid && a.hidden).length;
  if (c.kind === 'stock') return FSK.view(S).filter(x => x.qty === 0 && x.cost === 0).length; return Object.values(S.acc).filter(a => a.sold && !a.om && (c.id === 'oth' ? !a.card || a.card === 'oth' : a.card === c.id)).length; } catch (e) { return 0; } }
function walletMain() { const edit = !!WED, all = wAll(), lay = edit ? WED : wLay(), ids = ordered(all.map(c => c.id), lay.order), byId = Object.fromEntries(all.map(c => [c.id, c]));
  const vis = ids.filter(id => !WED || !WED.delCards.has(id)).filter(id => edit || !lay.hidden.includes(id));
  const list = h('div', { class: 'wcards' + (edit ? ' noswipe' : '') }, vis.map(id => wCard(byId[id], edit)));
  if (edit) { dragSort(list, '.wc', { handle: '.whandle', done: o => { WED.order = o.concat(WED.order.filter(x => !o.includes(x))); } });
    LEAVE = { key: vkey(view), dirty: wedDirty, save: wedSave, drop: () => wedEnd(), back: 'العودة إلى أموالي', dropLabel: 'إلغاء التعديلات' }; }
  const hiddenN = !edit ? lay.hidden.filter(id => byId[id]).length : 0;
  return h('div', { class: 'wvault' }, h('div', { class: 'hdr' }, h('h1', {}, 'أموالي')), edit ? h('p', { class: 'wedhint' }, 'وضع التعديل: اسحب ≡ لترتيب البطاقات، واسحب أي مربع لتغيير مكانه، واضغطه لتعديله.') : wHero(), list,
    !edit ? h('button', { type: 'button', class: 'waddcard', onclick: () => go('accts', 'cardnew') }, '+ أضف بطاقة') : null,
    !edit && hiddenN ? h('p', { class: 'mut wcenter' }, hiddenN + ' بطاقة مخفية: تظهر في وضع التعديل.') : null,
    h('div', { class: 'wedbar' }, edit ? [btn('حفظ التعديلات', () => wedSave(), 'prim'), btn('إلغاء التعديلات', () => { if (!wedDirty()) return wedCancel(); ask('إلغاء التعديلات؟', 'يعود كل شيء كما كان قبل وضع التعديل.', 'نعم، ألغِها', wedCancel); }, 'alt')] : btn('تعديل', wedStart, 'alt wedit'))); }

// ---------- تفاصيل الحساب ----------
function acctMoves(id, n = 12) { const raw = new Map(S.tx.map(t => [t.id, t])); return L.listTx(S).filter(t => postsOf(t.id).some(p => p.a === id)).slice(0, n).map(t => txRow(t, raw.get(t.id))); }
function acctMonth(id) { const k = L.mkey(L.today()); let i = 0, o = 0; S.tx.forEach(t => { if (t.voided || t.reverses || t.date.slice(0, 7) !== k || ['opening', 'opening_fix'].includes(t.type)) return;
    postsOf(t.id).forEach(p => { if (p.a === id) { if (p.n > 0) i += p.n; else o -= p.n; } }); }); return { i, o }; }
function acctDetail(id) { const a = S.acc[id]; if (!a) return h('p', {}, 'الحساب غير موجود.'); const v = L.accountsView(S).find(x => x.id === id), usd = a.cur === 'USD', fmtN = n => usd ? L.fmtUsd(n) : money(n);
  const user = userAccts().some(x => x.id === id), liquid = a.kind === 'asset' && a.liquid, m = acctMonth(id), V = wVals()[id], isOther = a.type === 'other';
  const acts = user && liquid ? h('div', { class: 'wact' }, btn('أضف إليه', () => go('ops', null, { kind: 'income', acct: id, var: 1 }), 'alt'), btn('اصرف منه', () => go('ops', null, { kind: 'expense', acct: id }), 'alt'), btn('حوّل منه', () => go('ops', null, { kind: 'transfer', from: id }), 'alt')) : null;
  const U = usd ? L.usdInfo(S).find(u => u.id === id) : null;
  return h('div', {}, backBtn(() => go('accts')), h('h1', {}, a.name + (a.om ? ' · ' + a.om : '')),
    sect('', h('div', { class: 'big' }, fmtN(v ? v.bal : E.bal(S, id))), usd && v ? h('p', { class: 'mut' }, '≈ ' + money(v.iqd)) : null, a.kind === 'liab' ? h('p', { class: 'mut' }, 'التزام عليك') : null, acts,
      liquid && a.cur === 'IQD' && user ? btn('⚖ عدّل الرصيد (طابق)', () => go('accts', 'recon', { id }), 'alt mini') : null,
      isOther && E.bal(S, id) > 0 ? h('div', { class: 'quick' }, consultBtn('asset', id), btn('بيع', () => ask('بيع «' + a.name + '»؟', 'يذهب الأصل إلى الأرشيف بسعر بيعه.', 'نعم', () => go('accts', 'assetsell', { id })), 'alt mini')) : null),
    U ? sect('الدولار (متوسط التكلفة)', row(ti('متوسط الشراء (لكل 100$)', 'متوسط التكلفة'), L.fmtRate(U.avg) + ' د.ع'), row('القيمة الحالية', money(U.mkt)), row(ti('غير محقق'), sgn(U.unreal), U.unreal < 0 ? 'bad' : '')) : null,
    V || (isOther && L.valuations(S).some(x => x.id === id)) ? valOne(id) : null,
    sect('هذا الشهر', row('دخل إليه', fmtN(m.i)), row('خرج منه', fmtN(m.o))),
    sect('آخر الحركات', ...(acctMoves(id).length ? acctMoves(id) : [h('p', { class: 'mut' }, 'لا حركات بعد.')]))); }
// التقييم: قيمة تقديرية واحدة بتاريخ اليوم (خطوة واحدة)
function valOne(id) { const v = L.valuations(S).find(x => x.id === id); if (!v) return null; let nv = 0;
  return sect('التقييم', h('p', { class: 'mut' }, 'القيمة التقديرية لا تُسجَّل دخلاً ولا مصروفاً، بل تغيّر صافي الثروة فقط.'), row('التكلفة (الدفتر)', money(v.book)), row('آخر تقييم', v.last ? money(v.last.v) + ' (' + dmy(v.last.d) + ')' : 'لم يُقيَّم'),
    v.last && v.book !== 0 ? row(ti('الفرق (غير محقق)', 'غير محقق'), sgn(v.unreal)) : null,
    v.hist.length ? h('details', {}, h('summary', {}, 'سجل التقييمات (' + v.hist.length + ')'), v.hist.slice().reverse().map(x => h('div', { class: 'r' }, h('span', {}, dmy(x.d)), h('b', {}, money(x.v))))) : null,
    v.book !== 0 ? h('div', { class: 'valrow' }, amtIn('', 'قيمته اليوم بالدينار', n => { nv = n; }), btn('حدّث التقييم', () => { if (!(nv > 0)) return toast('اكتب القيمة', true); act(() => L.setValuation(S, { acct: id, date: L.today(), value: nv }), 'سُجّل التقييم'); }, 'mini')) : null); }
// ---- طابق الرصيد: النقص «خُردة» والزيادة «مبلغ غير مسجّل» (L.reconcile، لا دخل ولا مصروف) ----
let RECON = null; // { acct, counted }: «أتذكّرها الآن» — يبقى ظاهراً في المصروف حتى يتم
const reconDo = (acct, counted, msg) => act(() => L.reconcile(S, { date: L.today(), acct, counted }), msg).then(r => { RECON = null; lsSet(RLATER, null); return r; });
function reconPick() { const A = userAccts(a => a.kind === 'asset' && a.liquid && a.cur === 'IQD');
  return h('div', {}, backBtn(() => go('home')), h('h1', {}, 'طابق الرصيد'), sect('أي حساب تعدّه؟', A.length ? A.map(a => h('button', { type: 'button', class: 'lnk srow', onclick: () => go('accts', 'recon', { id: a.id }) }, h('span', {}, a.name), h('b', { class: 'sv' }, money(E.bal(S, a.id))))) : h('p', { class: 'mut' }, 'لا حساب سيولة بالدينار.')),
    sect('', h('p', { class: 'mut' }, 'المطابقة الكاملة لكل حساباتك تأتي تلقائياً أول «إغلاق الشهر» عند استلام راتبك.'))); }
function reconScreen(id) { if (!id) return reconPick(); const a = S.acc[id]; if (!a || a.cur !== 'IQD') return h('p', {}, 'المطابقة للحسابات بالدينار فقط.'); const bal = E.bal(S, id), st = view.p; let c = st.c != null ? st.c : null;
  const res = h('div', {});
  const show = c => { const d = c - bal;
    if (d === 0) return res.replaceChildren(h('p', { class: 'okc' }, 'الرصيد مطابق ✓'));
    if (d < 0) return res.replaceChildren(sect('نقص ' + money(-d), h('p', { class: 'mut' }, 'في جيبك أقل مما في التطبيق. أين ذهب؟'),
      btn('أتذكّرها الآن (مصروفات)', () => { RECON = { acct: id, counted: c }; go('ops', null, { kind: 'expense', acct: id }); }, 'prim'),
      btn('ضعها في الخُردة', () => ask('تسجيل النقص خُردة؟', money(-d) + ' تُسجَّل في «فروقات المطابقة»، لا مصروفاً.', 'نعم', () => reconDo(id, c, 'سُجّل النقص في «الخُردة»').then(r => { if (r !== undefined) go('accts', 'acct', { id }); })), 'alt'),
      btn('لاحقاً', () => { lsSet(RLATER, { acct: id, counted: c, d: L.today() }); toast('سيبقى تذكير في «التنبيهات» 🔔'); go('home'); }, 'alt')));
    res.replaceChildren(sect('زيادة ' + money(d), h('p', { class: 'mut' }, 'في جيبك أكثر مما في التطبيق.'), btn('أتذكّر دخلاً', () => go('ops', null, { kind: 'income', acct: id, var: 1 }), 'alt'),
      btn('سجّلها «مبلغ غير مسجّل»', () => ask('تسجيل الزيادة؟', money(d) + ' تُسجَّل «مبلغ غير مسجّل» في فروقات المطابقة.', 'نعم', () => reconDo(id, c, 'سُجّلت الزيادة').then(r => { if (r !== undefined) go('accts', 'acct', { id }); })), 'prim'))); };
  if (c != null) setTimeout(() => show(c), 0);
  return h('div', {}, backBtn(() => go('accts', 'acct', { id })), h('h1', {}, 'طابق الرصيد'), sect(a.name, row('المسجّل في التطبيق', money(bal)), field('كم يوجد فعلاً؟', amtIn(c, 'المسجّل: ' + L.fmt(bal), n => { c = n; })), btn('طابق', () => { if (c == null) return toast('اكتب المبلغ الموجود فعلاً', true); show(c); }, 'prim')), res); }
// شريط «أتذكّرها الآن» داخل المصروف: الباقي غير المسجّل يقل مع كل مصروف حتى يصل صفراً
function reconBar() { if (!RECON || !S.acc[RECON.acct]) return null; const left = E.bal(S, RECON.acct) - RECON.counted;
  if (left <= 0) { const over = -left, done = RECON; RECON = null; return h('div', { class: 'reconbar' }, h('p', { class: 'okc' }, over ? 'سجّلت أكثر من النقص بـ ' + money(over) + '. راجع آخر العمليات.' : 'اكتملت المطابقة: سُجّل النقص كله ✓'), over ? btn('طابق من جديد', () => go('accts', 'recon', { id: done.acct }), 'alt mini') : null); }
  return h('div', { class: 'reconbar' }, h('div', { class: 'r' }, h('span', {}, 'باقي غير مسجّل في ' + S.acc[RECON.acct].name), h('b', {}, money(left))),
    h('div', { class: 'quick' }, btn('الباقي خُردة', () => ask('الباقي خُردة؟', money(left) + ' تُسجَّل في فروقات المطابقة.', 'نعم', () => reconDo(RECON.acct, RECON.counted, 'سُجّل الباقي في «الخُردة»')), 'mini'), btn('إلغاء', () => { RECON = null; render(); }, 'mini alt'))); }

// ---------- المعادن: القطعة، سجل الذهب، الأرشيف ----------
function pieceTx(id) { return S.tx.filter(t => t.meta && t.meta.piece === id && ['buy_metal', 'opening', 'sell_metal'].includes(t.type)); }
function pieceScreen(id) { const p = L.pieces(S).find(x => x.id === id); if (!p) return h('p', {}, 'القطعة غير موجودة.'); const T = pieceTx(id), buy = T.find(t => t.type !== 'sell_metal' && !t.voided);
  return h('div', {}, backBtn(() => go('accts')), h('h1', {}, p.label || (p.metal === 'G' ? 'قطعة ذهب' : 'قطعة فضة')),
    sect('', row('المعدن', p.metal === 'G' ? 'ذهب' : 'فضة'), row(p.metal === 'G' ? 'العيار' : 'النقاوة', fineTxt(p)), row('الوزن', gramsTxt(p.mg)), row('النوع', p.form === 'bullion' ? 'سبيكة أو عملة' : 'مصوغات'),
      buy ? row(buy.type === 'opening' ? 'كانت عندك يوم البدء' : 'تاريخ الشراء', dmy(buy.date)) : null, p.held ? row('سعر الشراء (التكلفة)', money(p.cost) + (p.buy && p.buy.est ? ' (تقديرية)' : '')) : null,
      p.held && buy ? row('السعر المعتمد يوم الشراء', money(E.metalIqd(p.mg, p.fine, L.priceAt(S, buy.date)[p.metal], L.rateAt(S, buy.date)))) : null,
      p.held ? row(ti('قيمتها بأسعارك المعتمدة الآن', 'القيمة المعدنية النظرية'), money(p.theo)) : null, p.held ? row(ti('الربح أو الخسارة (غير محقق)', 'غير محقق'), sgn(p.unreal), p.unreal < 0 ? 'bad' : '') : null,
      p.held ? h('div', { class: 'quick' }, consultBtn('piece', id), btn('بِع', () => ask('بيع هذه القطعة؟', 'تذهب إلى الأرشيف بسعر بيعها.', 'نعم', () => go('accts', 'psell', { id })), 'mini')) : btn('تقرير البيع', () => go('assets', 'report', { id }), 'alt')),
    sect('سجل القطعة', T.map(t => row(dmy(t.date) + ' · ' + (t.type === 'sell_metal' ? 'بيع' : t.type === 'opening' ? 'رصيد افتتاحي' : 'شراء') + (t.voided ? ' (معكوسة)' : ''), money(postsOf(t.id).reduce((s, x) => s + Math.max(x.iqd, 0), 0)))))); }
function goldLog() { const T = S.tx.filter(t => ['buy_metal', 'sell_metal'].includes(t.type) || (t.type === 'opening' && t.meta && t.meta.piece)).slice().reverse();
  return h('div', {}, backBtn(() => go('accts')), h('h1', {}, 'سجل الذهب والفضة'), sect('', T.length ? T.map(t => { const p = t.meta && S.pieces[t.meta.piece];
    return h('button', { type: 'button', class: 'lnk', onclick: () => p ? go('accts', 'piece', { id: t.meta.piece }) : null }, h('div', { class: 'r' }, h('span', {}, dmy(t.date) + ' · ' + (t.type === 'sell_metal' ? 'بيع' : t.type === 'opening' ? 'رصيد افتتاحي' : 'شراء') + (t.voided ? ' (معكوسة)' : '')),
      h('b', {}, money(postsOf(t.id).reduce((s, x) => s + Math.max(x.iqd, 0), 0)))), p ? h('small', { class: 'mut' }, pieceName({ ...p, mg: p.mg })) : null); }) : h('p', { class: 'mut' }, 'لا عمليات ذهب أو فضة بعد.'))); }
// الأرشيف: ما أُغلق فقط (مُباع، منتهٍ، مسدَّد، مخفي). المباع يظهر بسعر بيعه وقيمته اليوم لو بقي عندك
function archiveScreen(cid) { const c = wAll().concat(wcards()).find(x => x.id === cid) || { id: cid, name: '' }, rows = [];
  if (cid === 'met') { L.pieces(S).filter(p => !p.held).forEach(p => { let r = null; try { r = L.saleReport(S, p.id); } catch (e) {} const now = E.metalIqd(p.mg, p.fine, S.price[p.metal], S.rate);
      rows.push(h('button', { type: 'button', class: 'lnk', onclick: () => go('assets', 'report', { id: p.id }) }, h('div', { class: 'r' }, h('span', {}, p.label || (p.metal === 'G' ? 'ذهب' : 'فضة')), h('b', {}, r ? money(r.proceeds) : '')),
        h('small', { class: 'mut' }, (r ? 'بيعت ' + dmy(r.date) + ' · ' : '') + 'قيمتها اليوم لو بقيت: ' + money(now)))); });
    Object.values(S.acc).filter(a => a.om && a.sold).forEach(a => rows.push(soldRow(a))); }
  else if (cid === 'debt') L.debts(S).filter(d => d.settled).forEach(d => rows.push(h('div', { class: 'tx' }, row((d.dir === 'lent' ? 'لي عند ' : 'عليّ لـ ') + d.person, d.cur === 'USD' ? L.fmtUsd(d.amtN) : money(d.amount)), h('small', { class: 'mut' }, 'من ' + dmy(d.date) + ' · مسدّد'))));
  else if (cid === 'com') { S.x.jams.filter(j => j.arch).forEach(j => rows.push(h('div', { class: 'tx' }, row('جمعية: ' + j.name, 'منذ ' + dmy(j.arch)), btn('إعادتها', () => ask('إعادة «' + j.name + '» من الأرشيف؟', null, 'نعم', () => act(() => FPL.jamArchive(S, j.id, false), 'أُعيدت')), 'mini alt'))));
    S.x.insts.filter(q => q.arch).forEach(q => rows.push(h('div', { class: 'tx' }, row('قسط: ' + q.name, money(q.amount)), h('small', { class: 'mut' }, 'أُرشف ' + dmy(q.arch)))));
    S.x.goalsDef.filter(g => g.arch && !g.del).forEach(g => { const a = FPL.gAlloc(S, g.id); rows.push(h('div', { class: 'tx' }, row('هدف: ' + g.name, a ? 'فيه ' + money(a) : 'فارغ'), h('div', { class: 'quick' }, btn('افتحه', () => go('accts', 'goal', { id: g.id }), 'mini alt')))); }); }
  else if (cid === 'liq') Object.values(S.acc).filter(a => a.type && a.liquid && a.hidden).forEach(a => rows.push(h('div', { class: 'tx' }, row(a.name, 'مخفي'), btn('إظهار', () => ask('إظهار «' + a.name + '»؟', null, 'نعم', () => act(() => L.hideAccount(S, a.id, false), 'ظهر الحساب')), 'mini alt'))));
  else if (c.kind === 'stock') FSK.view(S).filter(x => x.qty === 0 && x.cost === 0).forEach(x => rows.push(h('div', { class: 'tx' }, row(x.name, 'محقق ' + sgn(x.realized)))));
  else Object.values(S.acc).filter(a => a.sold && !a.om && (cid === 'oth' ? !a.card || a.card === 'oth' : a.card === cid)).forEach(a => rows.push(soldRow(a)));
  return h('div', {}, backBtn(() => go('accts')), h('h1', {}, 'الأرشيف' + (c.name ? ' · ' + c.name : '')), sect('', rows.length ? rows : h('p', { class: 'mut' }, 'الأرشيف فارغ.'))); }
const soldRow = a => h('div', { class: 'tx' }, row(a.name, money(a.sold.proceeds)), h('small', { class: 'mut' }, 'بيع ' + dmy(a.sold.date) + ' · ربح أو خسارة ' + sgn(a.sold.proceeds - a.sold.book) + ' · آخر تقييم قبل البيع ' + money(a.sold.value)));

// ---------- الشاشة ----------
SCREENS.accts = (sub) => {
  if (sub === 'open' || !S.x.openDate && sub !== 'list') return openingWizard();
  if (sub !== null && WED) wedEnd();
  if (sub === 'acct') return acctDetail(view.p.id);
  if (sub === 'recon') return reconScreen(view.p.id);
  if (sub === 'piece') return pieceScreen(view.p.id);
  if (sub === 'goldlog') return goldLog();
  if (sub === 'archive') return archiveScreen(view.p.c);
  if (sub === 'stocks') return h('div', {}, backBtn(() => go('accts')), h('h1', {}, 'الأسهم'), stocksBlock());
  if (sub && typeof WSUB !== 'undefined' && WSUB[sub]) return WSUB[sub](view.p);
  if (WLASTV !== view) { DMORE.clear(); WLASTV = view; } return walletMain(); };
let WLASTV = null;
// «الأصول» لم يعد تبويباً: صفحاته الفرعية (تقرير البيع، الأسهم) تبقى بمساراتها، والرئيسية تفتح المحفظة
{ const assetsSub = SCREENS.assets; SCREENS.assets = (sub, p) => { // f1-v5: الشراء والبيع صارا بخطوات في «أموالي»
    const to = sub === 'buy' || sub === 'old' ? ['accts', 'addpiece', {}] : sub === 'sell' ? ['accts', 'psell', { id: p.id }] : null;
    if (to) { setTimeout(() => go(...to), 0); return h('p', { class: 'mut' }, '…'); } return sub ? assetsSub(sub, p) : SCREENS.accts(null); }; }
