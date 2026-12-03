'use strict';
// ===== f1-v4.14: «الرئيسية» — بطاقة واحدة، أربعة اختصارات، سطر السوق، و«يهمّك الآن» =====
// «يهمّك الآن» يجمع ما كان بطاقات وأشرطة منفصلة (المستشار، التنبيهات، المستحقات، المطابقة، الرغبات، بطاقة الشهر، المواسم، الحدود، نتائج القرارات).
// لا يُحذف شيء: كل سطر يفتح مكانه الكامل. عرض فقط.
let UPN_OPEN = null; // سطر مفتوح للتفصيل داخل الرئيسية (مثل الموسم)
function marketLine() { let m = null, r = null; try { if (FN.get()) { m = FP.unit('m21'); r = FN.ref(); } } catch (e) {}
  if (!NB.tried) { NB.tried = true; Promise.all([FN.load(), FN.loadAux()]).then(() => { if (['home', 'nabd', 'insights'].includes(view.tab)) render(); }); }
  let d = null; try { d = FP.decompose('d'); } catch (e) {}
  const body = m && m.iqd != null && r ? [h('span', {}, 'مثقال 21: ', h('b', {}, nI(m.iqd)), ' د.ع', d && d.ok ? h('small', { class: d.total < 0 ? 'badc' : 'okc' }, ' ' + (d.total > 0 ? '▲' : d.total < 0 ? '▼' : '') + Math.abs(Math.round(d.total * 10) / 10) + '%') : null),
    h('span', {}, '100 دولار: ', h('b', {}, nI(r.value)), ' د.ع', m.live !== 'current' || r.live !== 'current' ? h('small', { class: 'mut' }, ' (قديم)') : null)]
    : [h('span', { class: 'mut' }, FN.err() ? 'نبض السوق غير متاح الآن (لا اتصال)' : 'نبض السوق: جارٍ التحميل…')];
  return pubEl(h('button', { type: 'button', class: 'mline', onclick: () => go('nabd') }, body)); }
// عناصر «يهمّك الآن»: { t, lv, ic, go(), x? (إخفاء اليوم), open? (تفصيل داخل الرئيسية) }
function upnItems(st) { const out = [], add = (t, lv, ic, fn, extra) => out.push({ t, lv, ic, go: fn, ...(extra || {}) });
  // f1-v4.16: تنبيهات السوق والمتكررات والمطابقة وقِدم السعر انتقلت إلى مركز التنبيهات 🔔 (ui-alerts.js)؛ ما يبقى هنا يغذّي المركز وبطاقة المستشار
  const rl = lsGet(RLATER, null); if (rl && S.acc[rl.acct]) add('مطابقة معلّقة: ' + S.acc[rl.acct].name + ' (نقص ' + money(Math.max(0, E.bal(S, rl.acct) - rl.counted)) + ')', 'warn', '⚖', () => go('accts', 'recon', { id: rl.acct, c: rl.counted }), { x: () => lsSet(RLATER, null) });
  const own = upnOwn();
  (ADV = advItems(st)).filter(it => it.sys || fOn('advisor')).filter(it => upnKeep(it, own)).forEach(it => add(it.title, it.lv, it.sys ? '📌' : '💡', () => advGo(it), it.sys ? null : { adv: 1 }));
  try { const ds = S.tx.filter(t => !['opening', 'opening_fix', 'reversal'].includes(t.type) && !t.voided).map(t => t.date).sort(), last = ds.length ? ds[ds.length - 1] : S.x.openDate, n = Math.round((Date.parse(L.today()) - Date.parse(last)) / 864e5);
    if (n >= 3 && LS.get(NUDGE) !== L.today()) add('لم تسجّل شيئاً منذ ' + n + ' أيام. ما صرفته وتنساه يضيع من الحساب.', 'warn', '✍', () => go('ops', null, { kind: 'expense' }), { x: () => LS.set(NUDGE, L.today()) }); } catch (e) {}
  try { const r = wishReady(); if (r.length) add('مرّ يوم على «' + r[0].name + '» (' + money(r[0].amount) + '). ما زلت تريده؟' + (r.length > 1 ? ' و' + (r.length - 1) + ' غيره' : ''), 'info', '🛍', () => goFrom('more', 'wish')); } catch (e) {}
  try { if (+L.today().slice(8) <= 7) { const k = L.prevMonth(L.mkey(L.today())); if (L.monthEnd(k) >= S.x.openDate && !LS.get('flousi-wrap-' + k)) add('شهرك (' + mName(k) + ') جاهز في «شهري»', 'ok', '🎴', () => go('insights', 'wrap', { k })); } } catch (e) {}
  try { const X = FD.seasons(S), x = X.find(e => LS.get('flousi-season-' + e.id) !== 'off'); if (x) add(x.n + ' بعد ' + x.days + ' يوماً: جنّب ' + money(x.weekly) + ' أسبوعياً', 'info', x.ic, null, { open: 'season' }); } catch (e) {}
  // حدود الصرف: تأتي من التنبيهات الأساسية أعلاه (سطر واحد لكل حد)
  try { decDue().forEach(d => add('حان موعد نتيجة قرارك: ' + d.label + ' (' + d.when + ')', 'info', '🧭', () => go('insights', 'decisions'))); } catch (e) {}
  try { FD.wealthNotes(S).filter(n => (FM.savings(S) || !n.t.startsWith('سيولتك تكفي')) && !(n.t.includes('تركّز عالٍ') && ADV.some(a => a.id === 'W4' && fOn('advisor')))).forEach(n => add(n.t, n.lv === 'warn' ? 'warn' : n.lv === 'ok' ? 'ok' : 'info', n.lv === 'ok' ? '✓' : 'ℹ', () => go('accts'))); } catch (e) {}
  const O = { red: 0, warn: 1, ok: 2, info: 3 }; return out.map((x, i) => ({ ...x, i })).sort((a, b) => (O[a.lv] ?? 3) - (O[b.lv] ?? 3) || a.i - b.i); }
// f1-v4.15: ما يظهر في «يهمّك الآن» من المستشار: لا «لا عمليات منذ أيام» (يكرر تذكير التسجيل)، ولا نصائح سوق إلا ما يخص ما تملكه
function upnOwn() { try { const P = FM.alloc(S).parts, has = n => P.some(p => p.n === n && p.v > 0); return { gold: has('ذهب') || has('فضة'), usd: has('دولار') }; } catch (e) { return { gold: false, usd: false }; } }
function upnKeep(it, own) { const id = String(it.id || ''); if (it.sys) return !(it.go && it.go[1] === 'recurring'); // المتكرر المستحق له أزراره في مركز التنبيهات
  if (id === 'H1') return false;
  if (/^M\d/.test(id)) return (own.gold && /^M[134]$/.test(id)) || (own.usd && /^M(8|9|10)$/.test(id)); return true; }
const UPN_ADV = 2; // f1-v4.15: تذكيرات التطبيق تظهر كلها، ونصائح المستشار أهم اثنتين فقط (البقية في صفحته)
function upnLine(x) { const tap = () => { if (x.open) { UPN_OPEN = UPN_OPEN === x.open ? null : x.open; render(); } else if (x.go) x.go(); };
  return h('div', { class: 'upn lv-' + x.lv }, h('button', { type: 'button', class: 'upnb', onclick: tap }, h('i', {}, x.ic || '•'), h('span', {}, x.t)),
    x.x ? h('button', { type: 'button', class: 'upnx', 'aria-label': 'إخفاء اليوم', onclick: () => { x.x(); render(); } }, '×') : null); }
// f1-v4.16: المستشار بطاقة مستقلة قبل «يهمّك الآن» (أهم نصيحتين وزر صفحته)، و«يهمّك الآن» لتذكيرات التطبيق: ثلاثة ظاهرة والباقي تحت «المزيد»
function advisorCard(A) { if (!fOn('advisor')) return null; const X = A.filter(x => x.adv), top = X.slice(0, UPN_ADV);
  const ic = h('span', { class: 'advic', 'aria-hidden': 'true' }); ic.innerHTML = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" stroke-opacity=".35"/><path d="M24 9l5 15-5 15-5-15z" fill="currentColor"/><circle cx="24" cy="24" r="2.6" fill="var(--bar)"/></svg>';
  return h('section', { class: 'advcard' }, h('div', { class: 'advh' }, ic, h('div', {}, h('h2', {}, 'المستشار المالي'), h('small', { class: 'mut' }, X.length ? 'نصائح مبنية على أرقامك' : 'لا نصائح تخصك الآن'))),
    S.x.set.hideAdvice ? advHiddenNote() : top.map(upnLine), X.length > top.length ? h('p', { class: 'mut' }, 'و' + (X.length - top.length) + ' في صفحة المستشار.') : null,
    h('button', { class: 'prim', onclick: () => go('insights', 'advisor') }, 'صفحة المستشار المالي')); }
function upnSect(st, A) { const I = A.filter(x => !x.adv), top = I.slice(0, 3), rest = I.slice(3);
  return h('section', { class: 'upns' }, h('h2', {}, 'يهمّك الآن'), I.length ? top.map(upnLine) : h('p', { class: 'mut' }, '✓ لا شيء يحتاج انتباهك الآن. ' + (L.TIPS && L.TIPS.length ? L.TIPS[new Date().getDate() % L.TIPS.length] : '')),
    rest.length ? fold('المزيد (' + rest.length + ')', false, rest.map(upnLine)) : null, UPN_OPEN === 'season' ? seasonCard() : null); }
// f1-v4.16: المثقال والدولار في الرئيسية بأسعارك المعتمدة (ما يُقيَّم به ذهبك ودولارك)، والضغط يفتح «نبض السوق»
function apprLine() { const hasG = S.x.prices.some(x => x.G != null), hasR = S.x.rates.length > 0; if (!hasG && !hasR) return fOn('nabd') ? marketLine() : null;
  const m21 = hasG && hasR ? Math.round(5 * 21 / 24 / 31.1034768 * S.price.G / 100 * S.rate / 10000) : null, gd = (S.x.prices.filter(x => x.G != null).pop() || {}).d, rd = (S.x.rates[S.x.rates.length - 1] || {}).d;
  const coin = h('span', { class: 'acoin', 'aria-hidden': 'true' }), note = h('span', { class: 'anote', 'aria-hidden': 'true' }, '$');
  return pubEl(h('button', { type: 'button', class: 'aline', onclick: () => go('nabd') },
    h('div', { class: 'ap' }, coin, h('div', {}, h('small', {}, 'مثقال ذهب 21'), h('b', {}, m21 != null ? nI(m21) : '—'))),
    h('div', { class: 'ap' }, note, h('div', {}, h('small', {}, '100 دولار'), h('b', {}, hasR ? L.fmtRate(S.rate) : '—'))),
    h('small', { class: 'adate' }, 'بأسعارك المعتمدة · ', h('bdi', { dir: 'ltr' }, (rd > (gd || '') ? rd : gd || rd) || '')))); }
// f1-v5: تنبيهات تحتاج عملاً الآن (في الرئيسية فقط حين تخصّك اليوم): إغلاق شهر لم يكتمل، ودخل ثابت موعده اليوم أو فات
function homeBanners() { const out = [];
  if (S.x.round) { const i = S.x.incs.find(x => x.id === S.x.round.inc); out.push(h('div', { class: 'rbanner' }, h('span', {}, '🗓 إغلاق الشهر لم يكتمل' + (i ? ' («' + i.name + '»)' : '')), btn('أكمله', () => go('ops', null, { kind: 'round' }), 'mini'))); }
  else FPL.incView(S).filter(i => i.today).slice(0, 2).forEach(i => out.push(h('div', { class: 'rbanner' }, h('span', {}, '💵 ' + (i.late ? 'فات موعد «' + i.name + '»: هل استلمته؟' : 'هل استلمت «' + i.name + '» اليوم؟')), btn('استلمت', () => receiveP(i), 'mini'))));
  return out; }
SCREENS.home = () => {
  if (!S.x.openDate && !S.x.set.featDone) return firstRunFeat();
  if (!S.x.openDate) return h('div', {}, h('div', { class: 'hdr' }, h('h1', {}, 'أهلاً بك في فلوسي'), gearBtn()), h('p', { class: 'mut' }, 'ثلاث خطوات فقط لتبدأ. لديك نسخة احتياطية؟ ⚙ ثم «النسخ الاحتياطي والتصدير» لاستعادتها.'),
    h('div', { class: 'card' }, h('h2', {}, '1. ما تملكه اليوم'), h('p', { class: 'mut' }, 'نقد، فيزا، دولار. تبدأ منها.'), btn('ابدأ الخطوة 1', () => go('accts', 'open'))),
    h('div', { class: 'card dim' }, h('h2', {}, '2. الدخل الثابت'), h('p', { class: 'mut' }, 'يُفتح بعد الخطوة 1: «دخل» في الرئيسية ← «+ دخل» ← «دخل ثابت».')),
    h('div', { class: 'card dim' }, h('h2', {}, '3. الذهب والفضة'), h('p', { class: 'mut' }, 'يُفتح بعد الخطوة 1: «أموالي» ← المعادن ← «أضف قطعة».')));
  tickTimers.forEach(clearInterval); tickTimers = [];
  const st = L.status(S), p = L.panel(S), ex = exclInfo(), dm = p.dMonth, A = FPL.avail(S), lv = A.avail < 0 ? ['badc', 'التزامات هذا الشهر وأهدافك أكبر من سيولتك'] : availLevel(st);
  const hero = sect(ti('المتاح للصرف'), animNum(h('div', { class: 'big ' + lv[0], onclick: () => go('insights', 'wrap') }), A.avail, 'avail', money), h('p', { class: 'mut ' + lv[0] }, lv[1]),
    h('div', { class: 'r wbig' }, h('span', {}, ti('الثروة الكاملة', 'صافي الثروة')), h('span', {}, animNum(h('b', {}), p.nw - ex.amt, 'nw', money), !dm ? null : h('small', { class: dm < 0 ? 'badc' : 'okc' }, ' ' + (dm > 0 ? '▲ +' : dm < 0 ? '▼ ' : '') + L.fmt(dm)))), nwTrend(),
    fold('المزيد', false, row(ti('السيولة'), money(A.liq)), A.saved ? row('محجوز للادخار', '− ' + L.fmt(A.saved)) : null, A.due ? row('التزامات مستحقة هذا الشهر', '− ' + L.fmt(A.due)) : null,
      row('دخل هذا الشهر', money(st.income)), row('مصروف هذا الشهر', money(st.expense)), row('المتبقي من دخل الشهر', sgn(st.left)), ex.names.length ? h('p', { class: 'mut' }, 'الثروة الكاملة دون: ' + ex.names.join('، ')) : null, monthsShield(), nwBlock())); hero.classList.add('hero');
  const liqIq = userAccts(a => a.kind === 'asset' && a.liquid && a.cur === 'IQD'), recon = () => liqIq.length === 1 ? go('accts', 'recon', { id: liqIq[0].id }) : go('accts', 'recon', {});
  const opn = k => () => { wzReset(k === 'expense' ? 'exp' : k === 'transfer' ? 'tr' : 'x'); go('ops', null, { kind: k }); };
  return h('div', {}, h('div', { class: 'hdr' }, h('h1', {}, 'فلوسي'), gearBtn()), ...homeBanners(),
    hero, apprLine(),
    h('section', { class: 'hero opscard' }, h('div', { class: 'qgrid2 qhome' }, qk('minus', 'مصروف', opn('expense')), qk('plus', 'دخل', opn('income')), qk('ops', 'تحويل', opn('transfer'), 1), qk('tag', 'طابق', recon, 1)),
      h('button', { type: 'button', class: 'loglink', onclick: () => go('ops', null, { kind: 'log' }) }, '🧾 السجل ›')),
    decisionCard(), (A2 => advisorCard(A2))(upnItems(st))); };
