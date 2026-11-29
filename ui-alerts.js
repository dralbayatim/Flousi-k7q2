'use strict';
// ===== f1-v4.16: مركز التنبيهات 🔔 =====
// زر 🔔 بجانب ⚙ ونقطة حمراء عند وصول تنبيه جديد (تزول بفتح القائمة). يجمع تنبيهات المال والنظام والسوق في صفحة واحدة.
// تبقى التنبيهات حتى تُعالج (يزول سببها) أو تُخفى. لا يمس المحرك المحاسبي: التسجيل بأزراره يمرّ بالدوال المعتمدة نفسها (recurConfirm/recurSkip) ومعه تراجع 7 ثوانٍ.
// حالة الواجهة فقط (المخفي، المرئي، تنبيهات السوق، تعلّم يوم الراتب) تُحفظ في localStorage خارج بياناتك ونسختك الاحتياطية.
const AC_KEY = 'flousi-ac', AC_GRP = [['fin', 'المال'], ['sys', 'النظام'], ['mkt', 'السوق']], AC_LV = { red: 0, warn: 1, ok: 2, info: 3 };
const acLoad = () => { let o = {}; try { o = JSON.parse(localStorage.getItem(AC_KEY) || '{}') || {}; } catch (e) {}
  return { hid: o.hid || {}, seen: o.seen || {}, mk: Array.isArray(o.mk) ? o.mk : [], sent: o.sent || {}, day: o.day || '', n: o.n || 0, sd: Array.isArray(o.sd) ? o.sd : [], nl: o.nl || {}, sl: o.sl || '', tk: o.tk || 0 }; };
const acSave = o => { try { const k = Object.keys(o.hid); if (k.length > 200) k.slice(0, k.length - 200).forEach(x => delete o.hid[x]); localStorage.setItem(AC_KEY, JSON.stringify(o)); } catch (e) {} };
const acDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), acNorm = t => String(t).replace(/[0-9٠-٩,.،٫]+/g, '#').slice(0, 70);
let ACX = false; // يُضبط مؤقتاً قبل فتح شاشة من تنبيه: go() يعلّمها فيعود الرجوع (الزر أو سحب الحافة) إلى مركز التنبيهات
const acRun = f => { ACX = true; try { return f(); } finally { ACX = false; } };
const acGo = (tab, sub, p) => acRun(() => go(tab, sub, p));
const gdPending = () => { const today = L.today(), mk = L.mkey(today), st = gdSt(); if (st.m === mk && (st.s === 'skip' || st.s === 'done' || (st.s === 'later' && st.until > today))) return false; return L.goalView(S).some(g => !g.done && g.monthly > 0 && g.paidMonth < g.monthly); };
// ---- أزرار المتكرر: سجّل الآن بالمبلغ المعتاد (تراجع 7 ثوانٍ)، تخطَّ، غيّر المبلغ ----
async function acRecNow(id) { const r = S.x.recur.find(x => x.id === id); if (!r) return; const prev = r.last, d = L.today(), a = r.amount;
  const tid = await saveTx(() => L.recurConfirm(S, { id, date: d, amount: a }), (r.salary ? 'الراتب ' : r.name + ' ') + money(a), () => { r.last = prev; });
  if (tid && r.salary && r.kind === 'income') { try { acRun(() => pyfAfterSalary(a, r.acct, d)); } catch (e) {} } } // بعد الراتب: التدفق المعتمد «ادفع لنفسك أولاً» كما في شاشة المتكررات، ويعود رجوعه إلى التنبيهات
const acRecSkip = id => act(() => L.recurSkip(S, id), 'تُخطّي هذه المرة');
// ---- بناء القائمة ----
function acItems() { if (!S || !S.x.openDate) return [];
  const st = acLoad(), today = L.today(), mk = L.mkey(today), out = [], add = o => { if (!st.hid[o.id]) out.push({ x: true, acts: [], ...o }); };
  let st0 = null; try { st0 = L.status(S); } catch (e) {}
  // 1) المتكررات المستحقة: أزرار حقيقية
  try { L.recurDue(S).forEach(x => { const r = x.r, sal = r.salary && r.kind === 'income';
    add({ id: 'rec-' + r.id + '-' + mk, g: 'fin', lv: x.overdue ? 'red' : 'warn', ic: sal ? '💼' : '🔁',
      t: (sal ? 'موعد الراتب: ' : r.kind === 'income' ? 'دخل متكرر: ' : 'مصروف متكرر: ') + r.name + ' · ' + money(r.amount) + ' · ' + (x.overdue ? 'فات موعده (' + x.due + ')' : 'الموعد ' + x.due), x: false,
      acts: [['سجّل الآن بالمبلغ المعتاد', () => acRecNow(r.id), 'mini'], ['تخطَّ هذه المرة', () => acRecSkip(r.id), 'alt mini'], ['غيّر المبلغ', () => acGo('more', 'recurring', { confirm: r.id }), 'alt mini']] }); }); } catch (e) {}
  // 2) بدأ الشهر: توزيع الأهداف
  try { if (+today.slice(8) <= 10 && gdPending()) add({ id: 'gd-' + mk, g: 'fin', lv: 'info', ic: '🎯', t: 'بدأ الشهر: وزّع مبلغك الشهري على أهدافك',
    acts: [['وزّع الآن', () => { const c = goalDistCard(); if (c) cPanel('gdpanel', [c], why => { if (why === 'x' || why === 'out') gdLater(); }); }, 'mini']] }); } catch (e) {}
  // 3) انتهى الشهر (أو قارب): المطابقة
  try { const rk = reconKey(); if (rk && !(S.x.reconDone || {})[rk]) add({ id: 'rc-' + rk, g: 'fin', lv: 'info', ic: '🧮', t: (+today.slice(8) >= 25 ? 'قارب الشهر على الانتهاء' : 'انتهى الشهر') + ': عدّ نقدك وتأكد أن أرصدتك مطابقة',
    acts: [['افتح المطابقة', () => acGo('more', 'monthrecon'), 'mini']] }); } catch (e) {}
  // 4) دين أو جمعية اقترب موعدها (خلال 3 أيام)
  try { L.debts(S).filter(d => !d.settled && d.due && d.due >= today && acDays(today, d.due) <= 3).forEach(d => { const n = acDays(today, d.due);
    add({ id: 'dd-' + d.id + '-' + d.due, g: 'fin', lv: 'warn', ic: '🤝', t: (d.dir === 'lent' ? 'اقترب موعد استرداد دينك عند ' : 'اقترب موعد سداد دينك لـ ') + d.person + ' (' + money(d.remaining) + ') ' + (n === 0 ? 'اليوم' : n === 1 ? 'غداً' : 'بعد ' + n + ' أيام'),
      acts: [['افتح الدين', () => acGo('more', 'debts', { id: d.id }), 'mini']] }); }); } catch (e) {}
  try { (S.x.jams || []).map(j => L.jamState(S, j)).filter(j => !j.done && j.next && j.next >= today && acDays(today, j.next) <= 3).forEach(j => { const n = acDays(today, j.next);
    add({ id: 'jm-' + j.id + '-' + j.next, g: 'fin', lv: 'warn', ic: '👥', t: 'اقترب موعد جمعية «' + j.name + '» (' + money(j.s) + ') ' + (n === 0 ? 'اليوم' : n === 1 ? 'غداً' : 'بعد ' + n + ' أيام'), acts: [['افتح الجمعية', () => acGo('more', 'jams'), 'mini']] }); }); } catch (e) {}
  // 5) تنبيهات التطبيق القائمة (الحدود، الأهداف، الديون المتأخرة، لم تسجّل، المطابقة المعلّقة، الرغبات، شهري، المواسم، القرارات...)
  try { upnItems(st0).filter(x => !x.adv).forEach(x => add({ id: 'u-' + mk + '-' + acNorm(x.t), g: 'fin', lv: x.lv, ic: x.ic, t: x.t, hideFn: x.x,
    acts: x.open ? [['التفاصيل', () => { UPN_OPEN = UPN_OPEN === x.open ? null : x.open; render(); }, 'mini']] : x.go ? [['افتح', () => acRun(x.go), 'mini']] : [], open: x.open })); } catch (e) {}
  // نظام: النسخة الاحتياطية (لا تُخفى: سلامة البيانات)
  try { const b = FB.status(S); if (b.level !== 'ok' || strictDue(b)) add({ id: 'bak-' + (S.x.backup ? S.x.backup.t : 0), g: 'sys', lv: b.level === 'block' || b.level === 'red' ? 'red' : 'warn', ic: '💾', x: false,
    t: (b.days == null ? 'لا توجد نسخة احتياطية خارجية بعد' : 'آخر نسخة قبل ' + b.days + ' يوماً و' + b.since + ' عملية جديدة') + (persist === false ? ' (تخزين الهاتف غير مثبّت)' : ''), acts: [['خذ نسخة الآن', () => acGo('more', 'backup'), 'mini']] }); } catch (e) {}
  try { const c = tgCfg(); if (tgReady() && c.err) add({ id: 'tg-' + c.err.t, g: 'sys', lv: 'warn', ic: '✈', t: 'فشل إرسال نسخة تيليجرام: ' + c.err.m,
    acts: [['أعد المحاولة', async () => { await tgSend(false); render(); }, 'mini'], ['افتح الإعداد', () => acGo('more', 'backup'), 'alt mini']] }); } catch (e) {}
  try { st.sd.filter(s => Date.now() - s.t < 30 * 864e5).forEach(s => add({ id: s.id, g: 'sys', lv: 'info', ic: '📅', t: 'عدّلتُ موعد «' + s.name + '» من يوم ' + s.from + ' إلى يوم ' + s.to + ' لأنك استلمته يوم ' + s.to + ' ثلاثة أشهر متتالية', acts: [['تراجع', () => acSalUndo(s), 'alt mini']] })); } catch (e) {}
  // سوق: ما حدث فعلاً (حد 3 يومياً، وتبقى 48 ساعة أو حتى تُخفى)، وتنبيهاتك على الأسعار، وقِدم السعر المعتمد
  try { st.mk.filter(m => Date.now() - m.ts < 48 * 36e5).forEach(m => add({ id: m.id, g: 'mkt', lv: m.lv || 'warn', ic: '📈', t: m.t, acts: [['افتح نبض السوق', () => acGo('nabd'), 'mini']] })); } catch (e) {}
  try { if (typeof FN !== 'undefined' && FN.get()) FP.alertsCheck(S).forEach(x => add({ id: 'pa-' + x.a.id, g: 'mkt', lv: 'warn', ic: '🔔', t: x.t.replace(/^🔔\s*/, ''), acts: [['افتح تنبيهاتي', () => acGo('nabd', null, { t: 'mine' }), 'mini']] })); } catch (e) {}
  try { const own = upnOwn(), old = (arr, key) => { const d = (arr.filter(x => key(x) != null).pop() || {}).d; return d ? acDays(d, today) : null; };
    const nr = S.x.rates.length && userAccts(a => a.cur === 'USD').length ? acDays(S.x.rates[S.x.rates.length - 1].d, today) : null, ng = own.gold ? old(S.x.prices, x => x.G) : null;
    if (nr != null && nr > 7) add({ id: 'old-usd-' + mk, g: 'mkt', lv: 'warn', ic: '💱', t: 'سعر الدولار المعتمد عمره ' + nr + ' يوماً', acts: [['حدّثه', () => acGo('nabd', null, { t: 'now', open: 'prices' }), 'mini']] });
    if (ng != null && ng > 7) add({ id: 'old-gold-' + mk, g: 'mkt', lv: 'warn', ic: '🥇', t: 'سعر الذهب والفضة المعتمد عمره ' + ng + ' يوماً', acts: [['حدّثه', () => acGo('nabd', null, { t: 'now', open: 'prices' }), 'mini']] }); } catch (e) {}
  return out.map((x, i) => ({ ...x, i })).sort((a, b) => (AC_LV[a.lv] ?? 3) - (AC_LV[b.lv] ?? 3) || a.i - b.i); }
function acHide(o) { if (o.hideFn) { o.hideFn(); } else { const st = acLoad(); st.hid[o.id] = 1; acSave(st); } acCache.k = ''; bellRefresh(); render(); }
// ---- النقطة الحمراء: أي تنبيه لم يُرَ بعد ----
const acCache = { k: '', v: false };
function acUnseen() { if (!S || !S.x.openDate) return false; let raw = ''; try { raw = (localStorage.getItem(AC_KEY) || '') + '|' + (localStorage.getItem('flousi-tg') || '').length + '|' + (localStorage.getItem(NUDGE) || ''); } catch (e) {}
  const k = DGEN + '|' + L.today() + '|' + raw + '|' + (typeof FN !== 'undefined' && FN.get() ? FN.get().generated_at : '') + '|' + INACT; if (acCache.k === k) return acCache.v;
  let v = false; try { const seen = acLoad().seen; v = acItems().some(x => !seen[x.id]); } catch (e) {} acCache.k = k; acCache.v = v; return v; }
function acMarkSeen(items) { const st = acLoad(); st.seen = Object.fromEntries(items.map(x => [x.id, 1])); acSave(st); acCache.k = ''; }
const bellRefresh = () => { try { const on = acUnseen(); document.querySelectorAll('.bell').forEach(b => b.classList.toggle('dot', on)); } catch (e) {} };
function bellBtn() { return h('button', { type: 'button', class: 'bell' + (acUnseen() ? ' dot' : ''), 'aria-label': 'التنبيهات', onclick: () => go('more', 'alerts') }, h('span', { class: 'gi', 'aria-hidden': 'true' }, '🔔'), h('small', {}, 'التنبيهات'), h('i', { class: 'bdot', 'aria-hidden': 'true' })); }
// ---- الصفحة ----
MORE.push(['alerts', 'التنبيهات', () => { const items = acItems(); acMarkSeen(items);
  const card = o => h('div', { class: 'adv a-' + o.lv, 'data-ac': o.id }, h('b', {}, (o.ic ? o.ic + ' ' : '') + o.t),
    h('div', { class: 'quick' }, o.acts.map(([l, f, c]) => btn(l, f, c)), o.x ? btn('إخفاء', () => acHide(o), 'alt mini') : null), o.open === 'season' && UPN_OPEN === 'season' ? seasonCard() : null);
  const secs = AC_GRP.map(([g, n]) => { const L2 = items.filter(x => x.g === g); return L2.length ? sect(n + ' (' + L2.length + ')', L2.map(card)) : null; }).filter(Boolean);
  return h('div', {}, h('p', { class: 'mut' }, 'تُحسب التنبيهات عند فتح التطبيق وتبقى حتى تعالجها أو تخفيها. التنبيهات خارج التطبيق غير ممكنة هنا.'),
    secs.length ? secs : emptyState('🔔', 'لا تنبيهات الآن', 'كل شيء على ما يرام. تظهر هنا مواعيد الراتب والأقساط وتحركات السوق الكبيرة وتذكيرات النسخة الاحتياطية.')); }]);
// ---- الرجوع: من شاشة فُتحت من تنبيه يعود الزر (أو سحب الحافة) إلى مركز التنبيهات ----
function acBackFix(app) { if (!(view.p && view.p.acBack)) return; const to = () => go('more', 'alerts'); let b = app.querySelector('.back');
  if (b) b.onclick = () => { BACKNAV = true; try { to(); } finally { BACKNAV = false; } }; else { b = backBtn(to); app.insertBefore(b, app.firstChild); } }
// ---- تحرّكات السوق: الذهب ±2% والفضة ±3% والدولار ±1% عن إغلاق أمس (أو آخر سعر معتمد إن غاب الإغلاق). حد 3 يومياً ولا تكرار خلال 24 ساعة ----
const AC_MK = [['gold', 'الذهب', 2], ['silver', 'الفضة', 3], ['usd', 'الدولار الموازي', 1]];
function acMarketCheck(st, today) { const F = FN, hist = ((F.aux() || {}).history || {}).days || {}, days = Object.keys(hist).filter(d => d < today).sort();
  const prevOf = id => { for (let i = days.length - 1; i >= 0; i--) { const v = hist[days[i]][id]; if (v != null) return v; } return null; };
  const appr = { gold: () => S.x.prices.some(p => p.G != null) ? S.price.G / 100 : null, silver: () => S.x.prices.some(p => p.S != null) ? S.price.S / 100 : null, usd: () => S.x.rates.length ? S.rate / 100 : null };
  const spec = k => { if (k === 'gold' || k === 'silver') { const o = F.ind(k === 'gold' ? 'xau_usd' : 'xag_usd'); if (!o || o.live !== 'current') return null; const h0 = prevOf(k === 'gold' ? 'xau_usd' : 'xag_usd'); return { cur: o.value, base: h0 != null ? h0 : appr[k](), hist: h0 != null, fmt: v => nD(v) + '$ للأونصة' }; }
    const rf = F.ref(); if (!rf || rf.live !== 'current') return null; const hr = prevOf('usd_iqd_ref'), hp = prevOf('usd_iqd_parallel'), pa = F.ind('usd_iqd_parallel'); let cur = rf.value, base = hr;
    if (base == null && hp != null && pa && pa.live === 'current') { cur = pa.value; base = hp; } const fromHist = base != null; if (!fromHist) base = appr.usd(); return { cur, base, hist: fromHist, fmt: v => nI(v) + ' د.ع لكل 100$' }; };
  AC_MK.forEach(([k, name, thr]) => { const s = spec(k); if (!s || !(s.base > 0) || !(s.cur > 0)) return; const pct = (s.cur / s.base - 1) * 100; if (Math.abs(pct) < thr) return;
    const id = 'mk-' + k + (pct > 0 ? '-up-' : '-dn-') + today; if (st.sent[id] && Date.now() - st.sent[id] < 864e5) return; if (st.n >= 3) return;
    st.mk.push({ id, k, ts: Date.now(), lv: 'warn', t: name + (pct > 0 ? ' ارتفع ' : ' انخفض ') + Math.abs(Math.round(pct * 10) / 10) + '% عن ' + (s.hist ? 'إغلاق أمس' : 'آخر سعر معتمد') + ' (الآن ' + s.fmt(s.cur) + ')' }); st.sent[id] = Date.now(); st.n++; }); }
let acBusy = false;
async function acMarketTick(force) { if (acBusy || !S || !S.x.openDate || typeof FN === 'undefined') return; acBusy = true;
  try { const st0 = acLoad(); if (!force && st0.tk && Date.now() - st0.tk < 10 * 60e3) return; await FN.load(); try { await FN.loadAux(); } catch (e) {} if (!FN.get()) return;
    const st = acLoad(), today = L.today(); if (st.day !== today) { st.day = today; st.n = 0; } st.tk = Date.now();
    st.mk = st.mk.filter(m => Date.now() - m.ts < 48 * 36e5); Object.keys(st.sent).forEach(k => { if (Date.now() - st.sent[k] > 3 * 864e5) delete st.sent[k]; });
    acMarketCheck(st, today); acSave(st); acCache.k = ''; bellRefresh(); } catch (e) { /* السوق لا يُسقط التطبيق */ } finally { acBusy = false; } }
// ---- تعلّم يوم الراتب: استُلم (أو سُجّل) يوماً واحداً مختلفاً عن المسجّل ثلاثة أشهر متتالية (1–28) ← يُغيَّر اليوم تلقائياً مع تنبيه وتراجع ----
function acSalaryFind(r, today) { const ds = {}; S.tx.filter(t => !t.voided && !t.reverses && t.note === r.name && t.type === (r.kind === 'income' ? 'income' : 'expense') && t.date <= today).forEach(t => { const k = L.mkey(t.date); if (!ds[k] || t.date > ds[k]) ds[k] = t.date; });
  const m3 = L.mkey(today); for (let m = m3, i = 0; i < 2; i++) { /* آخر شهر فيه تسجيل */ if (ds[m]) break; m = L.prevMonth(m); if (i === 1) return null; }
  const ks = Object.keys(ds).sort(), last = ks[ks.length - 1]; if (!last) return null; const k2 = L.prevMonth(last), k1 = L.prevMonth(k2); if (!ds[k2] || !ds[k1]) return null;
  const d = +ds[last].slice(8); if (+ds[k2].slice(8) !== d || +ds[k1].slice(8) !== d || d < 1 || d > 28 || d === r.day) return null; return { d, first: k1, last }; }
async function acSalaryLearn() { if (!S || !S.x.openDate) return; const st = acLoad(), today = L.today(); if (st.sl === today) return; st.sl = today; acSave(st);
  for (const r of S.x.recur.filter(x => x.active)) { let f = null; try { f = acSalaryFind(r, today); } catch (e) {} if (!f || (st.nl[r.id] && f.first <= st.nl[r.id])) continue;
    const from = r.day, ok = await act(() => { r.day = f.d; return true; }); if (!ok) continue; const s2 = acLoad(); s2.nl[r.id] = f.last; s2.sd.unshift({ id: 'sd-' + r.id + '-' + f.last, rid: r.id, name: r.name, from, to: f.d, t: Date.now() }); s2.sd = s2.sd.slice(0, 10); acSave(s2); acCache.k = ''; bellRefresh(); } }
async function acSalUndo(s) { const r = S.x.recur.find(x => x.id === s.rid); if (!r) return; const ok = await act(() => { r.day = s.from; return true; }, 'رجع موعد «' + s.name + '» إلى يوم ' + s.from); if (!ok) return;
  const st = acLoad(); st.sd = st.sd.filter(x => x.id !== s.id); st.hid[s.id] = 1; acSave(st); acCache.k = ''; render(); }
function acBoot() { setTimeout(() => { acSalaryLearn().catch(() => {}); acMarketTick().catch(() => {}); }, 1200); }
