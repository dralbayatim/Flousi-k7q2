'use strict'; // جزء من الواجهة (f1-v4.13): مقسوم حرفياً من app.js بالترتيب نفسه
// ===== f1-v4.5 (المرحلة 2): الأسهم في «الأصول» (12، 13) — الحساب في stocks.js =====
const qTxt = q => (q / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 }), pTxt = (p, cur) => cur === 'USD' ? L.fmtUsd(p) : money(p), pAmt = (s, cur) => L.parseAmount(s, cur === 'USD' ? 2 : 0);
function stocksBlock() { const X = FSK.view(S).filter(x => !x.hidden), live = X.filter(x => x.qty > 0), tm = live.reduce((a, x) => a + x.mkt, 0), tu = live.reduce((a, x) => a + x.unreal, 0), rz = FSK.realized(S);
  return sect('الأسهم', h('p', { class: 'mut' }, 'الأسعار يدوية تحدّثها أنت. الشراء تحويل من حسابك وليس مصروفاً.'), btn('+ سهم جديد', () => stockGo('new')), X.length ? btn('💰 توزيعات الأسهم', () => stockGo('divs'), 'alt') : null,
    X.length ? X.map(x => h('div', { class: 'tx', 'data-stock': x.id }, h('div', {}, h('b', {}, x.name), ' · ' + (x.cur === 'USD' ? 'بالدولار' : 'بالدينار')),
      row('العدد', qTxt(x.qty)), x.qty > 0 ? row('متوسط الشراء للسهم', money(x.avg)) : null, x.price != null ? row('آخر سعر · ' + nWhen(x.priceDate), pTxt(x.price, x.cur)) : null,
      x.qty > 0 ? row('القيمة الحالية', money(x.mkt) + (x.cur === 'USD' ? ' (' + L.fmtUsd(x.mktNative) + ')' : '')) : null, x.qty > 0 ? row('التكلفة', money(x.cost)) : null,
      x.qty > 0 ? row(ti('غير محقق'), sgn(x.unreal), x.unreal < 0 ? 'bad' : '') : null, x.realized ? row(ti('محقق من البيع', 'محقق'), sgn(x.realized), x.realized < 0 ? 'bad' : '') : null, x.divs ? row('توزيعات مستلمة', money(x.divs)) : null,
      h('div', { class: 'quick' }, btn('شراء', () => stockGo('buy', x.id), 'mini'), x.qty > 0 ? btn('بيع', () => stockGo('sell', x.id), 'mini') : null,
        x.qty > 0 ? btn('حدّث السعر', () => stockGo('price', x.id), 'mini alt') : null,
        x.qty === 0 && !S.tx.some(t => t.meta && t.meta.stock === x.id && !t.voided && !t.reverses) ? btn('إخفاء', () => act(() => { S.acc[x.id].hidden = true; }, 'أُخفي السهم'), 'mini alt') : null)))
      : emptyState('📈', 'لا أسهم بعد', 'أضف سهماً بزر «+ سهم جديد» لتتابع قيمته وربحك.'),
    live.length ? h('div', {}, row('مجموع القيمة الحالية', money(tm)), row(ti('مجموع غير المحقق', 'غير محقق'), sgn(tu), tu < 0 ? 'bad' : '')) : null, rz ? row(ti('محقق من الأسهم حتى الآن', 'محقق'), sgn(rz), rz < 0 ? 'bad' : '') : null); }
// f1-v5: كل إجراءات الأسهم بخطوات (3 على الأكثر) مثل باقي التطبيق
const stockGo = (mode, id, x) => { wzReset('stk:' + mode + ':' + (id || '')); go('assets', 'stock', Object.assign({ mode, id }, x || {})); };
function stockScreen(mode, id) { const st = id ? FSK.list(S).find(x => x.id === id) : null, nm = st ? S.acc[id].name : '', toList = () => go('accts', 'stocks'), back = backBtn(toList);
  const pay = () => liqOpts(), isUsd = k => !!(k && S.acc[k] && S.acc[k].cur === 'USD'), K = 'stk:' + mode + ':' + (id || '');
  if (mode === 'view') return h('div', {}, back, h('h1', {}, 'الأسهم'), stocksBlock());
  if (!pay().length) return h('div', {}, back, h('p', { class: 'mut' }, 'أنشئ حساب سيولة أولاً (نقد أو فيزا أو دولار).'));
  const qIn = d => decIn(d.qty || '', 3, '0', v => { d.qty = v; }), pIn = (d, k, cur) => cur === 'USD' ? decIn(d[k] || '', 2, '0.00', v => { d[k] = v; }) : amtIn(d[k] || '', '0', n => { d[k] = n ? String(n) : ''; });
  const num = (v, dec) => { try { return v && String(v).trim() ? L.parseAmount(String(v), dec) : 0; } catch (e) { return -1; } };
  const qOf = d => num(d.qty, 3), pOf = (d, cur, k) => num(d[k || 'price'], cur === 'USD' ? 2 : 0);
  // المبلغ الفعلي بعملة الحساب: إن تطابقت العملتان يُقترح العدد × السعر ويمكن تعديله للعمولة
  const same = (d, ak, cur) => (isUsd(d[ak]) ? 'USD' : 'IQD') === cur, sugg = (d, ak, cur) => same(d, ak, cur) && qOf(d) > 0 && pOf(d, cur) > 0 ? FSK.native(qOf(d), pOf(d, cur)) : 0;
  const realOf = (d, k, ak, cur) => { const v = num(d[k], isUsd(d[ak]) ? 2 : 0); return v > 0 ? v : sugg(d, ak, cur); };
  const realIn = (d, k, ak, cur, label) => { const sg = sugg(d, ak, cur), dec = isUsd(d[ak]) ? 2 : 0; return field(label + (isUsd(d[ak]) ? ' ($)' : ' (د.ع)') + (sg ? '. فارغ = ' + (dec ? L.fmtUsd(sg) : L.fmt(sg)) : ''),
    dec ? decIn(d[k] || '', 2, sg ? (sg / 100).toFixed(2) : '0.00', v => { d[k] = v; }) : amtIn(d[k] || '', sg ? L.fmt(sg) : '0', n => { d[k] = n ? String(n) : ''; })); };
  const qpCheck = cur => d => !(qOf(d) > 0) ? 'اكتب عدد الأسهم' : !(pOf(d, cur) > 0) ? 'اكتب سعر السهم' : null;
  const acctCheck = (k, ak, cur) => d => !d[ak] ? 'اختر الحساب' : !(realOf(d, k, ak, cur) > 0) ? 'اكتب المبلغ بعملة الحساب' : null;
  const fin = (fn, msg, after) => async d => { let out; const r = await act(() => { out = fn(d); return out === undefined ? true : out; }, msg); if (r) { (after || toList)(d, out); return true; } return false; };
  if (mode === 'new') { const cur = d => d.cur || 'IQD';
    return wizard({ key: K, title: 'سهم جديد', exit: toList, init: () => ({ cur: 'IQD', how: 'buy', from: firstLiq(), date: L.today() }),
      steps: [{ t: 'السهم', body: d => h('div', {}, field('اسم السهم أو الشركة', h('input', { value: d.name || '', oninput: e => { d.name = e.target.value; } })), field('عملة السعر', pick([['IQD', 'دينار'], ['USD', 'دولار']], cur(d), k => { if (k !== d.cur) { d.price = ''; d.paid = ''; } d.cur = k; render(); })),
          field('كيف صار عندك؟', pick([['buy', 'اشتريته الآن'], ['old', 'كان عندي قبل البدء']], d.how, k => { d.how = k; render(); }))), check: d => !String(d.name || '').trim() ? 'اكتب اسم السهم' : null },
        { t: 'العدد والسعر', body: d => h('div', {}, field('عدد الأسهم', qIn(d)), field((d.how === 'old' ? 'متوسط سعر شراء السهم' : 'سعر السهم عند الشراء') + (cur(d) === 'USD' ? ' ($)' : ' (د.ع)'), pIn(d, 'price', cur(d)))), check: d => qpCheck(cur(d))(d) },
        { t: ((WZ[K] || {}).d || {}).how === 'old' ? 'مراجعة' : 'الدفع والتاريخ', body: d => d.how === 'old' ? h('div', {}, h('div', { class: 'wzsum' }, row('السهم', d.name), row('العدد', qTxt(qOf(d))), row('متوسط السعر', pTxt(pOf(d, cur(d)), cur(d)))), h('p', { class: 'mut' }, 'يُسجَّل كأنه كان عندك يوم البدء (' + S.x.openDate + ').'))
          : h('div', {}, field('دُفع من', pick(pay(), d.from, k => { d.from = k; d.paid = ''; render(); }, 'data-acct')), realIn(d, 'paid', 'from', cur(d), 'المدفوع فعلاً مع العمولة'), isUsd(d.from) ? rateField(d) : null, ...dayPick(d, 'date')),
          check: d => d.how === 'old' ? null : acctCheck('paid', 'from', cur(d))(d) }],
      finish: fin(d => { const c = cur(d), nid = FSK.add(S, { name: d.name, cur: c }), q = qOf(d), p = pOf(d, c);
        if (d.how === 'old') FSK.addOld(S, { id: nid, qty: q, avg: p }); else FSK.buy(S, { id: nid, date: d.date, qty: q, price: p, from: d.from, paid: realOf(d, 'paid', 'from', c), r: isUsd(d.from) ? rateOf(d) : null }); return nid; }, 'أُضيف السهم') }); }
  if (mode === 'divs') { const X = FSK.list(S).filter(x => !S.acc[x.id].hidden), D = FSK.divs(S), tot = D.reduce((a, d) => a + d.iqd, 0); // f1-v4.16 (D)
    if (!X.length) return h('div', {}, back, h('p', { class: 'mut' }, 'أضف سهماً أولاً.'));
    return h('div', {}, back, h('h1', {}, 'توزيعات الأسهم'), h('p', { class: 'mut' }, 'التوزيع دخل عادي يدخل حسابك، موسوم بالسهم. لا يغيّر عدد الأسهم ولا تكلفتها.'),
      h('div', { class: 'quick' }, btn('+ توزيع جديد', () => stockGo('divnew', id), 'prim')),
      sect('السجل', D.length ? [row('المجموع', money(tot)), ...D.map(d => h('div', { class: 'tx', 'data-div': d.tx }, row(d.name + ' · ' + d.date, d.cur === 'USD' ? L.fmtUsd(d.native) + ' (' + money(d.iqd) + ')' : money(d.iqd)), h('div', { class: 'mut' }, 'إلى ' + d.acctName + (d.note ? ' · ' + d.note : '')),
        btn('تراجع', () => ask('عكس هذا التوزيع؟', 'يبقى ظاهراً في السجل.', 'نعم، اعكسه', () => act(undoTx(d.tx), 'عُكس التوزيع')), 'mini alt')))] : emptyState('💰', 'لا توزيعات بعد', 'سجّل ما يصلك من أرباح أسهمك هنا، فيُحسب دخلاً ويظهر تحت كل سهم.'))); }
  if (mode === 'divnew') { const X = FSK.list(S).filter(x => !S.acc[x.id].hidden), toDivs = () => go('assets', 'stock', { mode: 'divs' });
    if (!X.length) return h('div', {}, back, h('p', { class: 'mut' }, 'أضف سهماً أولاً.'));
    return wizard({ key: K, title: 'توزيع أرباح', exit: toDivs, init: () => ({ stock: id || X[0].id, acct: firstLiq(), date: L.today() }),
      steps: [{ t: 'السهم والحساب', body: d => h('div', {}, field('السهم', pick(X.map(x => [x.id, S.acc[x.id].name]), d.stock, k => { d.stock = k; render(); })), field('دخل إلى', pick(pay(), d.acct, k => { d.acct = k; d.amt = ''; render(); }, 'data-acct'))), check: d => !d.acct ? 'اختر الحساب' : null },
        { t: 'المبلغ', body: d => h('div', {}, field('المبلغ المستلم' + (isUsd(d.acct) ? ' ($)' : ' (د.ع)'), pIn(d, 'amt', isUsd(d.acct) ? 'USD' : 'IQD')), isUsd(d.acct) ? rateField(d) : null), check: d => !(num(d.amt, isUsd(d.acct) ? 2 : 0) > 0) ? 'اكتب المبلغ' : null },
        { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } }))) }],
      finish: fin(d => FSK.dividend(S, { id: d.stock, date: d.date, amount: num(d.amt, isUsd(d.acct) ? 2 : 0), acct: d.acct, r: isUsd(d.acct) ? rateOf(d) : null, note: String(d.note || '').trim() }), 'سُجّل التوزيع', toDivs) }); }
  if (!st) return h('div', {}, back, h('p', {}, 'السهم غير موجود.'));
  const cur = st.cur, held = FSK.qtyAt(S, id), head = 'تملك ' + qTxt(held) + ' سهماً · ' + (cur === 'USD' ? 'بالدولار' : 'بالدينار');
  if (mode === 'price') return wizard({ key: K, title: 'سعر «' + nm + '»', exit: toList, init: () => ({ date: L.today() }),
    steps: [{ t: 'السعر', body: d => h('div', {}, h('p', { class: 'mut' }, head), field('سعر السهم' + (cur === 'USD' ? ' ($)' : ' (د.ع)'), pIn(d, 'price', cur)), ...dayPick(d, 'date')), check: d => !(pOf(d, cur) > 0) ? 'اكتب السعر' : null }],
    finish: fin(d => { FSK.setPrice(S, id, d.date, pOf(d, cur)); }, 'حُدّث السعر'), finishLabel: 'حدّث' });
  if (mode === 'sell') { let rz = 0;
    return wizard({ key: K, title: 'بيع «' + nm + '»', exit: toList, init: () => ({ qty: qTxt(held).replace(/,/g, ''), to: firstLiq(), date: L.today() }),
      steps: [{ t: 'العدد والسعر', body: d => h('div', {}, h('p', { class: 'mut' }, head), field('عدد الأسهم المبيعة', qIn(d)), field('سعر البيع للسهم' + (cur === 'USD' ? ' ($)' : ' (د.ع)'), pIn(d, 'price', cur))),
          check: d => { const e = qpCheck(cur)(d); return e || (qOf(d) > held ? 'تملك ' + qTxt(held) + ' سهماً فقط' : null); } },
        { t: 'الحساب والمبلغ', body: d => h('div', {}, field('تذهب النقود إلى', pick(pay(), d.to, k => { d.to = k; d.proceeds = ''; render(); }, 'data-acct')), realIn(d, 'proceeds', 'to', cur, 'صافي ما استلمته بعد العمولة'), isUsd(d.to) ? rateField(d) : null), check: acctCheck('proceeds', 'to', cur) },
        { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } })),
          h('div', { class: 'wzsum' }, row('تبيع', qTxt(qOf(d)) + ' سهم'), row('تستلم', amtStr(realOf(d, 'proceeds', 'to', cur), isUsd(d.to) ? 'USD' : 'IQD')), row('إلى', S.acc[d.to].name))) }],
      confirm: d => ['تأكيد البيع', 'بيع ' + qTxt(qOf(d)) + ' من «' + nm + '»؟', 'نعم، بِع'], finishLabel: 'أكّد البيع',
      finish: fin(d => { const tid = FSK.sell(S, { id, date: d.date, qty: qOf(d), price: pOf(d, cur), to: d.to, proceeds: realOf(d, 'proceeds', 'to', cur), r: isUsd(d.to) ? rateOf(d) : null, note: String(d.note || '').trim() }); rz = S.tx.find(t => t.id === tid).meta.realized; return tid; }, 'سُجّل البيع',
        () => { toast('سُجّل البيع · المحقق ' + sgn(rz), rz < 0); toList(); }) }); }
  return wizard({ key: 'stk:buy:' + id, title: 'شراء «' + nm + '»', exit: toList, init: () => ({ from: firstLiq(), date: L.today() }),
    steps: [{ t: 'العدد والسعر', body: d => h('div', {}, h('p', { class: 'mut' }, head), field('عدد الأسهم', qIn(d)), field('سعر السهم' + (cur === 'USD' ? ' ($)' : ' (د.ع)'), pIn(d, 'price', cur))), check: qpCheck(cur) },
      { t: 'الحساب والمبلغ', body: d => h('div', {}, field('دُفع من', pick(pay(), d.from, k => { d.from = k; d.paid = ''; render(); }, 'data-acct')), realIn(d, 'paid', 'from', cur, 'المدفوع فعلاً مع العمولة'), isUsd(d.from) ? rateField(d) : null), check: acctCheck('paid', 'from', cur) },
      { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } })),
        h('div', { class: 'wzsum' }, row('تشتري', qTxt(qOf(d)) + ' سهم'), row('تدفع', amtStr(realOf(d, 'paid', 'from', cur), isUsd(d.from) ? 'USD' : 'IQD')), row('من', S.acc[d.from].name))) }],
    consult: d => { let n = realOf(d, 'paid', 'from', cur); try { if (isUsd(d.from)) n = E.usdToIqd(n, rateOf(d)); } catch (e) { return null; } return n > 0 ? consultSpend(n, { title: 'شراء ' + nm }) : null; },
    finish: fin(d => FSK.buy(S, { id, date: d.date, qty: qOf(d), price: pOf(d, cur), from: d.from, paid: realOf(d, 'paid', 'from', cur), r: isUsd(d.from) ? rateOf(d) : null, note: String(d.note || '').trim() }), 'سُجّل الشراء') }); }
// ===== f1-v4.6 (المرحلة 3): التسجيل السريع (2)، شريط التراجع بعد الحفظ (3، 8)، الشرائح المتكررة (21)، ادفع لنفسك أولاً (24) =====
// ---- شريط التراجع: يظهر بعد الحفظ 7 ثوانٍ. «تراجع» يعكس العملية عكساً ظاهراً (تبقى في السجل للأمانة)، كما يفعل زر «تراجع» في القائمة ----
// extra: [نص، دالة] زر إضافي اختياري (f1-v4.14: «لماذا قررت؟»)
function snack(msg, undo, extra) { let b = $('#snack'); if (!b) { b = h('div', { id: 'snack', role: 'status' }); document.body.append(b); }
  clearTimeout(snack.t); const u = undo ? btn('تراجع', () => { b.className = ''; clearTimeout(snack.t); act(undo, 'أُلغي'); }, 'mini') : null;
  const x = extra ? btn(extra[0], () => { b.className = ''; clearTimeout(snack.t); extra[1](); }, 'mini alt') : null; b.replaceChildren(h('span', {}, h('i', { class: 'ck' }, '✓'), ' ' + msg), h('span', { class: 'snb' }, x, u)); b.className = 'on'; snack.t = setTimeout(() => { b.className = ''; }, 7000); if (extra) setTimeout(() => { try { coachShow('snack-why'); } catch (e) {} }, 300); }
const undoTx = id => () => { const t = S.tx.find(x => x.id === id); if (!t || t.voided) throw new Error('العملية عُكست من قبل'); L.undo(S, id, L.today() > t.date ? L.today() : t.date); };
// يحفظ عملية (fn تعيد رقمها) ثم يعرض الشريط. extra: ما يُعاد مع التراجع (مثل موعد الراتب)
// f1-v4.16: «من أين جاء الباقي؟» عند تجاوز المصروف رصيد حساب نقدي بالدينار (لا تظهر للفيزا الائتمانية ولا للديون ولا للدولار). لا يُحفظ شيء حتى تختار.
// الخيارات: حساب آخر (تحويل)، اقتراض (دين عليك)، دخل نسيت تسجيله، تخفيض المبلغ إلى المتاح، أو تركه سالباً. الإلغاء (✕) لا يحفظ شيئاً.
function expenseGuard(acct, amount, date, go_) {
  const a = S.acc[acct]; if (!a || a.kind !== 'asset' || a.cur !== 'IQD' || a.metal) return Promise.resolve(go_(null, amount));
  const bal = E.bal(S, acct), short = amount - bal; if (short <= 0) return Promise.resolve(go_(null, amount));
  return new Promise(resolve => { let fin = false;
    const finish = v => { if (fin) return; fin = true; const p = document.getElementById('shortpanel'); if (p) p._close('done'); resolve(v); };
    const choose = (pre, amt) => finish({ pre, amt }), head = () => [h('h2', {}, 'من أين جاء الباقي؟'), h('p', {}, 'المصروف ' + L.fmt(amount) + ' والمتاح في «' + a.name + '» ' + L.fmt(Math.max(bal, 0)) + ' فقط. الناقص ' + L.fmt(short) + '.')];
    const open = kids => cPanel('shortpanel', [...head(), ...kids], why => { if ((why === 'x' || why === 'out' || why === 'replaced') && !fin) { fin = true; resolve(null); } }, { sticky: true });
    const back = () => btn('رجوع', () => menu(), 'alt mini');
    const srcOpts = () => accOpts().filter(([id]) => id !== acct && S.acc[id].kind === 'asset' && S.acc[id].cur === 'IQD' && !S.acc[id].metal && E.bal(S, id) >= short);
    const stepFrom = () => { const o = srcOpts(); if (!o.length) return open([h('p', { class: 'mut' }, 'لا يوجد حساب آخر بالدينار فيه ' + L.fmt(short) + ' أو أكثر.'), back()]);
      const sel = h('select', {}, o.map(([id, t]) => h('option', { value: id }, t + ' (' + L.fmt(E.bal(S, id)) + ')')));
      open([h('p', {}, 'سيُحوَّل ' + L.fmt(short) + ' إلى «' + a.name + '» ثم يُسجَّل المصروف.'), sel, btn('حوّل وسجّل', () => choose(() => L.transfer(S, { date, from: sel.value, to: acct, amount: short, amount2: 0, r: null, note: 'تغطية مصروف' }), amount)), back()]); };
    const stepBorrow = () => { const who = h('input', { placeholder: 'اسم من اقترضت منه' });
      open([h('p', {}, 'يُسجَّل ' + L.fmt(short) + ' كدين عليك (يظهر في الالتزامات) ثم يُسجَّل المصروف.'), who, btn('سجّل الدين والمصروف', () => { if (!who.value.trim()) return toast('اكتب اسم الشخص', true); choose(() => L.debtNew(S, { date, dir: 'borrowed', person: who.value.trim(), amount: short, acct, due: null, note: 'تغطية مصروف' }), amount); }), back()]); };
    const stepIncome = () => { const src = h('select', {}, [['inc_salary', 'الراتب'], ['inc_other', 'دخل آخر']].map(([k, t]) => h('option', { value: k }, t))), amt = h('input', { inputmode: 'decimal', value: L.fmt(short) }), dt = h('input', { type: 'date', value: date, max: date });
      open([h('p', {}, 'سجّل الدخل الذي نسيته (لا يقل عن ' + L.fmt(short) + ') ثم يُسجَّل المصروف. اختر تاريخ الدخل (حتى تاريخ المصروف).'), src, amt, dt, btn('سجّل الدخل والمصروف', () => { const v = L.parseAmount(amt.value, 0); if (!(v >= short)) return toast('المبلغ أقل من الناقص (' + L.fmt(short) + ')', true); choose(() => L.income(S, { date: (dt.value && dt.value <= date) ? dt.value : date, acct, src: src.value, amount: v, note: 'دخل لم يُسجَّل' }), amount); }), back()]); };
    const menu = () => open([h('div', { class: 'shopts' }, btn('من حساب آخر أو مدخراتي', stepFrom, 'alt'), btn('اقترضته (يُسجَّل دَيناً عليّ)', stepBorrow, 'alt'), btn('نسيت تسجيل دخل', stepIncome, 'alt'),
      bal > 0 ? btn('أخفّض المصروف إلى ' + L.fmt(bal), () => choose(null, bal), 'alt') : null, btn('أتركه سالباً', () => choose(null, amount), 'alt'))]);
    menu(); }).then(r => r ? go_(r.pre, r.amt) : null);
}
async function saveTx(fn, msg, extra) { const n = S.tx.length, r = await act(fn); if (S.tx.length === n) return null; const id = typeof r === 'number' ? r : S.tx[S.tx.length - 1].id;
  snack(msg, () => { undoTx(id)(); if (extra) extra(); }, typeof whyBtn === 'function' ? whyBtn(id) : null); return id; }
// ---- التسجيل السريع للمصروف: المبلغ أولاً بلوحة أرقام، ثم الفئة (الأكثر استعمالاً أولاً)، ثم «تم» ----
const QX = { amt: '', cat: null, picked: false, acct: null, day: 'today', date: '', note: '', rate: '' };
const daysAgo = n => L.iso(new Date(Date.now() - n * 864e5));
const PIXA = new WeakMap(), postsOf = id => { let c = PIXA.get(S); if (!c || c.n !== S.post.length || c.arr !== S.post) { const m = new Map(); S.post.forEach(p => { const a = m.get(p.tx); a ? a.push(p) : m.set(p.tx, [p]); }); c = { n: S.post.length, arr: S.post, m }; PIXA.set(S, c); } return c.m.get(id) || []; }; // فهرس القيود (أداء فقط)
const expTx = (days) => { const lim = daysAgo(days); return S.tx.filter(t => t.type === 'expense' && !t.voided && !t.reverses && t.date >= lim).map(t => { const ps = postsOf(t.id), c = ps.find(p => S.acc[p.a].kind === 'expense'), a = ps.find(p => S.acc[p.a].kind === 'asset');
  return c && a ? { id: t.id, date: t.date, cat: c.a, acct: a.a, amt: Math.abs(a.n), usd: S.acc[a.a].cur === 'USD', note: t.note || '' } : null; }).filter(Boolean); };
// f1-v4.16 (17): الفئات = حسابات المصروف نفسها (c_ الأصلية و cu مضافة). المخفية لا تظهر في الاختيار، وتبقى في السجل والتقارير
const catList = all => { const base = L.CATS.map(c => c[0]); return Object.values(S.acc).filter(a => a.kind === 'expense' && (base.includes(a.id) || /^cu\d+$/.test(a.id)) && (all || !a.hideCat)).sort((a, b) => { const i = base.indexOf(a.id), j = base.indexOf(b.id); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j) || (a.id < b.id ? -1 : 1); }).map(a => [a.id, a.name, a.group || 'أخرى']); };
function catOrder() { const n = {}; expTx(90).forEach(x => { n[x.cat] = (n[x.cat] || 0) + 1; }); return catList().map((c, i) => [c[0], c[1], n[c[0]] || 0, i]).sort((a, b) => b[2] - a[2] || a[3] - b[3]); }
// الشرائح المتكررة (21): مصروف تكرر مرتين فأكثر بالمبلغ والفئة والحساب والملاحظة نفسها خلال 120 يوماً. الشريحة تعبّئ النموذج فقط
// الذكاء هنا بسيط وشفاف: الوزن = مجموع (½ ^ (عمر المرة بالأيام ÷ 30))، فالمتكرر كثيراً وحديثاً يتقدّم ويكبر، والقديم يصغر ثم يختفي وحده.
// الحجم بالنسبة لأعلى وزن: كبير (≥ ⅔)، متوسط (≥ ⅓)، صغير. حتى 12 شريحة
function freqChips() { const g = {}, now = Date.parse(L.today()); expTx(120).forEach(x => { const k = [x.cat, x.amt, x.acct, x.note].join('|'), w = Math.pow(0.5, (now - Date.parse(x.date)) / 864e5 / 30);
    (g[k] = g[k] || { ...x, n: 0, w: 0, last: '' }).n++; g[k].w += w; if (x.date > g[k].last) g[k].last = x.date; });
  const xs = Object.values(g).filter(x => x.n >= 2 && S.acc[x.acct] && !S.acc[x.acct].hidden).sort((a, b) => b.w - a.w || (a.last < b.last ? 1 : -1)).slice(0, 12), top = xs.length ? xs[0].w : 1;
  return xs.map(x => ({ ...x, sz: x.w >= top * 2 / 3 ? 'lg' : x.w >= top / 3 ? 'md' : 'sm' })); }
function quickExpense() { const A = accOpts(); if (!A.length) return h('p', { class: 'mut' }, 'أنشئ حساباً أولاً من «أموالي».');
  const last = (t => t ? expTx(3650).find(x => x.id === t.id) : null)(S.tx.slice().reverse().find(t => t.type === 'expense' && !t.voided && !t.reverses)), C = catOrder();
  if (!QX.acct || !A.some(a => a[0] === QX.acct)) QX.acct = last && A.some(a => a[0] === last.acct) ? last.acct : A[0][0];
  if (!QX.picked || !QX.cat) QX.cat = C[0][0]; // الفئة الأكثر استعمالاً ما لم تختر غيرها
  const usd = () => S.acc[QX.acct].cur === 'USD', disp = h('div', { class: 'qamt', 'aria-live': 'polite' }), rateIn = h('input', { inputmode: 'decimal', placeholder: 'سعر 100 دولار بالدينار', value: QX.rate }), rateL = h('label', { class: 'f' }, h('span', {}, 'سعر 100 دولار بالدينار في ذلك اليوم'), rateIn);
  const show = () => { const s = QX.amt; disp.replaceChildren(h('b', {}, s ? (s.includes('.') ? s.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s.split('.')[1] : s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')) : '0'), h('span', {}, usd() ? ' $' : ' د.ع'));
    rateL.hidden = !usd(); if (usd() && !rateIn.value && S.x.rates.length) rateIn.value = String(L.rateAt(S, dateOf()) / 100); };
  const key = k => () => { let s = QX.amt; if (k === '⌫') s = s.slice(0, -1); else if (k === '.') { if (!usd() || s.includes('.')) return; s = (s || '0') + '.'; }
    else { if (s.includes('.') && s.split('.')[1].length >= 2) return; if (s === '0') s = ''; s = (s + k).slice(0, 15); } QX.amt = s; show(); };
  const pad = h('div', { class: 'qpad noswipe' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', usd() ? '.' : '000', '0', '⌫'].map(k => h('button', { type: 'button', class: 'qk2', onclick: key(k), 'aria-label': k === '⌫' ? 'مسح' : k }, k)));
  const cats = h('div', { class: 'qcats' }, [...C.map(([id, n]) => h('button', { type: 'button', class: 'chipb' + (id === QX.cat ? ' on' : ''), 'data-cat': id, onclick: e => { QX.cat = id; QX.picked = true; cats.querySelectorAll('.chipb').forEach(b => b.classList.toggle('on', b.dataset.cat === id)); } }, catIco(n), n)), h('button', { type: 'button', class: 'chipb addcat', onclick: () => goFrom('more', 'cats') }, '＋ فئة')]);
  const accS = h('select', { onchange: e => { QX.acct = e.target.value; QX.amt = ''; render(); } }, A.map(([v, t]) => h('option', { value: v, selected: v === QX.acct }, t)));
  const dateOf = () => QX.day === 'today' ? L.today() : QX.day === 'yest' ? daysAgo(1) : (QX.date || L.today());
  const dIn = h('input', { type: 'date', max: L.today(), value: QX.date || L.today(), onchange: e => { QX.date = e.target.value; } });
  const autoL = h('small', { class: 'autoc' }), noteIn = h('input', { placeholder: 'ملاحظة (اختياري): أين صُرف؟', value: QX.note, oninput: e => { QX.note = e.target.value; if (QX.picked) return; const g = guessCat(QX.note);
    if (g && g.cat !== QX.cat) { QX.cat = g.cat; cats.querySelectorAll('.chipb').forEach(b => b.classList.toggle('on', b.dataset.cat === g.cat)); } autoL.textContent = g ? '✨ الفئة «' + S.acc[g.cat].name + '» ' + (g.from === 'h' ? 'من سجلّك' : 'من الملاحظة') + '. غيّرها إن شئت.' : ''; } });
  const F = freqChips(), fill = x => { QX.amt = x.usd ? (x.amt / 100).toFixed(2) : String(x.amt); QX.cat = x.cat; QX.picked = true; QX.acct = x.acct; QX.note = x.note; QX.rate = ''; render(); toast('عُبّئ النموذج، راجعه ثم اضغط «تم»'); };
  const freq = F.length ? h('div', { class: 'qfreq' }, h('h2', {}, 'متكرر عندك'), h('div', { class: 'qchips' }, F.map(x => h('button', { type: 'button', class: 'fchip ' + x.sz, onclick: () => fill(x) },
    h('b', {}, x.note || (S.acc[x.cat] || {}).name || ''), h('span', { class: 'fa' }, x.usd ? L.fmtUsd(x.amt) : L.fmt(x.amt)), x.sz === 'lg' ? h('small', {}, 'آخر مرة ' + nWhen(x.last) + ' · ' + x.n + ' مرات') : x.sz === 'md' ? h('small', {}, x.n + ' مرات') : null)))) : null;
  const done = async () => { try { if (!QX.amt || /^0*\.?0*$/.test(QX.amt)) throw new Error('اكتب المبلغ'); const amount = L.parseAmount(QX.amt, usd() ? 2 : 0), d = dateOf(), cn = (S.acc[QX.cat] || {}).name;
      const r = usd() ? L.parseAmount(rateIn.value, 2) : null, a = QX.acct, note = QX.note.trim();
      const id = await expenseGuard(a, amount, d, (pre, amt) => saveTx(() => { if (pre) pre(); return L.expense(S, { date: d, acct: a, cat: QX.cat, amount: amt, r, note }); }, 'مصروف ' + (usd() ? L.fmtUsd(amt) : money(amt)) + ' · ' + cn));
      if (id) { QX.amt = ''; QX.note = ''; QX.rate = ''; QX.cat = null; QX.picked = false; QX.day = 'today'; render(); } } catch (e) { toast(e.message || String(e), true); } };
  show();
  return h('div', { class: 'qx' }, freq, sect('', disp, pad), sect('الفئة', cats),
    sect('', h('label', { class: 'f' }, h('span', {}, 'يُصرف من'), accS), rateL, h('label', { class: 'f' }, h('span', {}, 'التاريخ'), seg([['today', 'اليوم'], ['yest', 'أمس'], ['other', 'تاريخ آخر']], QX.day, k => { QX.day = k; render(); })),
      QX.day === 'other' ? dIn : null, noteIn, autoL, btn('تم', done, 'prim'))); }
// ---- ادفع لنفسك أولاً (24): بعد تسجيل الراتب فقط. «سجّل التحويل» يسجّله في التطبيق فقط ولا يحرك مالاً حقيقياً ----
const pyfCfg = () => S.x.set.pyf || {};
function pyfAfterSalary(amount, acct, date) { const c = pyfCfg(); if (!S.acc[acct]) return false; // يوم الراتب: ادفع لنفسك أولاً (إن لم يُوقف وكان الحساب بالدينار) ثم الأهداف ثم الفواتير ثم الخلاصة
  if (c.never || S.acc[acct].cur !== 'IQD') go('more', 'payday', { salary: amount, acct, date, step: 2 }); else go('more', 'pyf', { salary: amount, acct, date, flow: 1 }); return true; }
// f1-v4.16: الوجهة أي حساب لك (كاش، بطاقة، دولار) أو هدف المدخرات. التحويل إلى الدولار يُسجَّل تحويل عملة بالسعر المعتمد (L.transfer نفسه)
function pyfDests(acct) { const st = S.x.set, G = L.goalView(S), sg = st.savingsGoal && G.find(g => g.id === st.savingsGoal && g.cur !== 'USD');
  return (sg ? [['goal:' + sg.id, '🎯 ' + sg.name]] : []).concat(accOpts(a => a.kind === 'asset' && a.liquid && a.id !== acct && (a.cur === 'IQD' || S.x.rates.length > 0)).map(([id, n]) => [id, (S.acc[id].cur === 'USD' ? '🇺🇸 ' : '') + n])); }
const PYF_PCT = [5, 50, 5], PYF_AMT = [50000, 1000000, 50000];
// المنزلق: نسبة (5% إلى 50%) أو مبلغ (50,000 إلى 1,000,000). عند التبديل إلى المبلغ يبدأ من أقرب مبلغ يعادل النسبة من الراتب
function pyfControls(st, sal, onCh) { const box = h('div', { class: 'pyfc' });
  const draw = () => { const R = st.mode === 'amt' ? PYF_AMT : PYF_PCT, v = st.mode === 'amt' ? st.amt : st.pct, a = st.mode === 'amt' ? st.amt : sal ? Math.round(sal * st.pct / 100) : null;
    const rng = h('input', { type: 'range', min: String(R[0]), max: String(R[1]), step: String(R[2]), value: String(v), class: 'pyfr', 'aria-label': st.mode === 'amt' ? 'المبلغ' : 'النسبة' });
    rng.oninput = () => { const n = +rng.value; if (st.mode === 'amt') st.amt = n; else st.pct = n; big.textContent = st.mode === 'amt' ? L.fmt(n) : n + '%'; eq.textContent = st.mode === 'amt' ? (sal ? '≈ ' + (Math.round(n / sal * 1000) / 10) + '% من راتبك' : 'كل راتب') : (sal ? '= ' + money(Math.round(sal * n / 100)) : 'من كل راتب'); rng.style.setProperty('--p', ((n - R[0]) / (R[1] - R[0]) * 100) + '%'); onCh && onCh(); };
    const big = h('div', { class: 'pyfbig' }, st.mode === 'amt' ? L.fmt(st.amt) : st.pct + '%'), eq = h('div', { class: 'mut pyfeq' }, st.mode === 'amt' ? (sal ? '≈ ' + (Math.round(st.amt / sal * 1000) / 10) + '% من راتبك' : 'كل راتب') : (a != null ? '= ' + money(a) : 'من كل راتب'));
    rng.style.setProperty('--p', ((v - R[0]) / (R[1] - R[0]) * 100) + '%');
    box.replaceChildren(seg([['pct', 'احفظ كنسبة'], ['amt', 'احفظ كمبلغ']], st.mode, k => { if (k === st.mode) return; if (k === 'amt') st.amt = Math.min(PYF_AMT[1], Math.max(PYF_AMT[0], Math.round((sal ? sal * st.pct / 100 : st.amt) / PYF_AMT[2]) * PYF_AMT[2])); else if (sal) st.pct = Math.min(PYF_PCT[1], Math.max(PYF_PCT[0], Math.round(st.amt / sal * 100 / 5) * 5)); st.mode = k; draw(); onCh && onCh(); }),
      big, eq, h('div', { class: 'pyfs noswipe' }, rng), h('div', { class: 'ticks pyft' }, (st.mode === 'amt' ? ['50 ألف', '250 ألف', '500 ألف', '750 ألف', 'مليون'] : ['5%', '15%', '25%', '35%', '50%']).map(t => h('span', {}, t)))); };
  draw(); return box; }
const pyfState = c => ({ mode: c.mode === 'amt' && c.amt ? 'amt' : 'pct', pct: Math.min(50, Math.max(5, Math.round((c.pct || 10) / 5) * 5)), amt: Math.min(1000000, Math.max(50000, Math.round((c.amt || 250000) / 50000) * 50000)) });
MORE.push(['pyf', 'ادفع لنفسك أولاً', () => { const p = view.p, c = pyfCfg(), sal = p.salary;
  if (!sal) return h('div', {}, h('p', { class: 'mut' }, 'يظهر هذا بعد تسجيل الراتب. إعداداته في ⚙ ← «ادفع لنفسك أولاً».'), btn('الرئيسية', () => go('home'), 'alt'));
  const D = pyfDests(p.acct); if (!D.length) return h('div', {}, h('p', {}, 'لا يوجد حساب آخر أو هدف مدخرات. أنشئ حساباً أو حدّد هدف المدخرات أولاً.'), btn('ليس الآن', () => pyfDone(), 'alt'));
  const st = pyfState(c); let dest = D.some(d => d[0] === c.to) ? c.to : D[0][0];
  const amtNow = () => st.mode === 'amt' ? st.amt : Math.round(sal * st.pct / 100);
  const dests = h('div', {}), drawD = () => dests.replaceChildren(h('div', { class: 'qcats noswipe' }, D.map(([id, n]) => h('button', { type: 'button', class: 'chipb' + (id === dest ? ' on' : ''), 'data-dest': id, onclick: () => { dest = id; drawD(); } }, n)))); drawD();
  const rec = async () => { const a = amtNow(), d = p.date || L.today(); if (!(a > 0)) return toast('اختر مبلغاً موجباً', true);
    const save = () => { S.x.set.pyf = { ...pyfCfg(), mode: st.mode, pct: st.mode === 'pct' ? st.pct : null, amt: st.mode === 'amt' ? st.amt : null, to: dest, never: false }; };
    if (dest.startsWith('goal:')) { const gid = dest.slice(5), ok = await act(() => { save(); L.goalMove(S, { id: gid, amount: a, date: d }); S.goals[S.goals.length - 1].pyf = true; return true; });
      if (ok) { snack('خُصّص ' + money(a) + ' للمدخرات', () => { L.goalMove(S, { id: gid, amount: a, date: d, release: true }); S.goals[S.goals.length - 1].pyf = true; }); pyfDone(); } return; }
    const usd = S.acc[dest].cur === 'USD' && S.acc[p.acct].cur === 'IQD', a2 = usd ? Number(E.rd(BigInt(a) * 1000000n, BigInt(S.rate))) : 0;
    const id = await saveTx(() => { save(); const tid = L.transfer(S, { date: d, from: p.acct, to: dest, amount: a, amount2: a2, note: 'ادفع لنفسك أولاً' }); S.tx.find(t => t.id === tid).meta = { pyf: 1 }; return tid; }, 'سُجّل تحويل ' + money(a) + (usd ? ' (' + L.fmtUsd(a2) + ')' : '') + ' للادخار'); if (id) pyfDone(); };
  return h('div', { class: 'pyfp' }, sect('', h('p', {}, 'قبل أن تصرف من راتبك، انقل جزءاً إلى مدخراتك.'), h('div', { class: 'pyfsal' }, h('small', { class: 'mut' }, 'راتبك المسجّل'), h('b', {}, money(sal))),
      pyfControls(st, sal), h('div', { class: 'f' }, h('span', {}, 'إلى أين؟'), dests)),
    h('div', { class: 'pyfgo' }, h('button', { class: 'pyfrec', onclick: rec }, 'سجّل التحويل'), h('div', { class: 'pyfno' }, h('button', { class: 'lnkb', onclick: () => pyfDone() }, 'ليس الآن'), h('span', {}, '·'),
      h('button', { class: 'lnkb', onclick: () => act(() => { S.x.set.pyf = { ...pyfCfg(), never: true }; }, 'لن يُسأل بعد الآن. أعده من ⚙ ← «ادفع لنفسك أولاً»').then(() => pyfDone()) }, 'لا تسأل ثانية'))), h('p', { class: 'mut', style: 'text-align:center' }, '«سجّل التحويل» يسجّله في التطبيق فقط؛ انقل المال الحقيقي بنفسك.')); }]);
function pyfPanel() { const c = pyfCfg(), on = !c.never, st = pyfState(c), sal = (() => { try { const r = S.x.recur.find(x => x.kind === 'income' && x.active !== false && (x.src === 'inc_salary' || /راتب/.test(x.name || ''))); return r ? r.amount : null; } catch (e) { return null; } })();
  const D = pyfDests(null), dest = { v: D.some(d => d[0] === c.to) ? c.to : D.length ? D[0][0] : null }, dbox = h('div', {}), drawD = () => dbox.replaceChildren(D.length ? h('div', { class: 'qcats noswipe' }, D.map(([id, n]) => h('button', { type: 'button', class: 'chipb' + (id === dest.v ? ' on' : ''), onclick: () => { dest.v = id; drawD(); } }, n))) : h('p', { class: 'mut' }, 'أضف حساباً أو هدف مدخرات.')); drawD();
  return sect('ادفع لنفسك أولاً', h('p', { class: 'mut' }, 'بعد تسجيل الراتب يقترح التطبيق نقل نسبة أو مبلغ ثابت إلى مدخراتك. التسجيل لا يتم إلا بضغطك «سجّل التحويل».'),
    seg([['1', 'يُسأل بعد الراتب'], ['0', 'متوقف']], on ? '1' : '0', k => act(() => { S.x.set.pyf = { ...c, never: k === '0' }; }, k === '1' ? 'فُعّل' : 'أُوقف')),
    pyfControls(st, sal), h('div', { class: 'f' }, h('span', {}, 'الوجهة المعتادة'), dbox),
    btn('احفظ', () => act(() => { S.x.set.pyf = { ...pyfCfg(), mode: st.mode, pct: st.mode === 'pct' ? st.pct : null, amt: st.mode === 'amt' ? st.amt : null, to: dest.v || pyfCfg().to, never: false }; }, 'حُفظ: ' + (st.mode === 'amt' ? money(st.amt) : st.pct + '%')), 'prim')); }
const pyfSummary = () => { const c = pyfCfg(); return c.never ? 'متوقف' : c.mode === 'amt' && c.amt ? money(c.amt) : (c.pct || 10) + '%'; };
// ===== f1-v4.7 (المرحلة 4): أدوات القرار (31–36) والرئيسية الأخف (1). الحساب في decide.js، عرض فقط =====
const LVC = { red: 'badc', warn: 'warnc', ok: 'okc', info: '' };
function decisionCard() { let sf; try { sf = FD.safe(S); } catch (e) { return null; } if (!sf) return null;
  const today = L.today(), soon = sf.commit.find(c => c.d <= L.iso(new Date(Date.parse(today) + 3 * 864e5))), after = sf.days > 1 ? Math.max(0, Math.floor((sf.base - sf.commitTotal) / (sf.days - 1))) : 0;
  const d = sf.noIncome ? { lv: 'info', t: 'لم يُسجَّل دخل بعد، فالمصروف الآمن صفر.', a: 'سجّل راتبك عند استلامه ليحسب التطبيق ما تستطيع صرفه يومياً.' }
    : sf.short > 0 ? { lv: 'red', t: 'التزاماتك القادمة أكبر من المتبقي لديك بـ ' + money(sf.short) + '.', a: 'أجّل أي مصروف غير ضروري حتى الراتب القادم.' }
    : sf.leftToday < 0 ? { lv: 'red', t: 'تجاوزت المصروف الآمن اليوم بـ ' + money(-sf.leftToday) + '.', a: 'ليبقى شهرك متوازناً: لا تتجاوز ' + money(after) + ' يومياً من الغد.' }
    : soon ? { lv: 'warn', t: '«' + soon.t + '» بمبلغ ' + money(soon.amt) + ' · ' + nWhen(soon.d) + '.', a: 'أبقِ هذا المبلغ متاحاً، وهو محسوب في المصروف الآمن.' }
    : { lv: 'ok', t: 'تستطيع صرف ' + money(sf.leftToday) + ' أخرى اليوم وتبقى ضمن خطتك حتى آخر الشهر.', a: '' };
  const how = fold('كيف حُسب؟', false, row('المتبقي من دخلك منذ البدء', money(sf.pool)), row('المتاح للصرف', money(sf.avail)), row('المعتمد (الأقل منهما، صباح اليوم)', money(sf.base0)),
    row('− الالتزامات القادمة حتى آخر الشهر', money(sf.commitTotal)), sf.commit.map(c => row('   ' + c.t + ' · ' + nWhen(c.d), money(c.amt), 'mut')), row('÷ الأيام المتبقية مع اليوم', String(sf.days)), row('= المصروف الآمن اليوم', money(sf.safe)),
    h('p', { class: 'mut' }, 'المتبقي = دخلك منذ البدء − مصروفك − ما ادخرته بـ«ادفع لنفسك أولاً». أقساط الأهداف ' + (S.x.set.decGoals ? 'محسوبة' : 'غير محسوبة') + ' (⚙ ← «المصروف الآمن»).'));
  const el = sect('قرار اليوم', h('div', { class: 'r dsafe' }, h('span', {}, 'المصروف الآمن اليوم'), animNum(h('b', {}), sf.safe, 'safe', money)), row('صرفت اليوم', money(sf.spentToday)), row('يتبقى لليوم', money(sf.leftToday), sf.leftToday < 0 ? 'bad' : ''),
    h('div', { class: 'dnote ' + d.lv }, h('b', { class: LVC[d.lv] }, d.t), d.a ? h('p', {}, d.a) : null), how);
  el.classList.add('dcard'); el.dataset.lv = d.lv; return el; }
function wealthStrip() { const p = L.panel(S), ex = exclInfo(), shown = p.nw - ex.amt, N = FD.wealthNotes(S), dm = p.dMonth;
  const el = sect(ti('صافي الثروة'), h('div', { class: 'r wbig' }, animNum(h('b', {}), shown, 'nw', money), !dm ? null : h('span', { class: dm < 0 ? 'badc' : 'okc' }, (dm > 0 ? '▲ +' : dm < 0 ? '▼ ' : '') + L.fmt(dm) + ' هذا الشهر')),
    ex.names.length ? h('p', { class: 'mut' }, 'دون: ' + ex.names.join('، ')) : null, monthsShield(), N.filter(n => FM.savings(S) || !n.t.startsWith('سيولتك تكفي')).map(n => h('p', { class: 'wn ' + (LVC[n.lv] || '') }, (n.lv === 'warn' ? '⚠ ' : n.lv === 'ok' ? '✓ ' : 'ℹ ') + n.t)));
  el.classList.add('wstrip'); return el; }
function monthCard() { let m; try { m = FD.monthSummary(S); } catch (e) { return null; } if (!m) return null; const f = m.forecast, dec = m.decision;
  return sect('ملخص الشهر حتى اليوم', row('مصروفك حتى اليوم', money(m.now) + (m.prev != null ? (m.now > m.prev ? ' ▲' : m.now < m.prev ? ' ▼' : '') : '')), m.prev != null ? row('الفترة نفسها الشهر الماضي', money(m.prev)) : null,
    m.diffs.filter(x => x.d).map(x => row('   ' + x.n, (x.d > 0 ? '+' : '') + L.fmt(x.d) + (x.p != null ? ' (' + (x.p > 0 ? '+' : '') + x.p + '%)' : ''), x.d > 0 ? 'bad' : 'okc')),
    (x => x ? h('div', { class: 'fc' }, h('h2', {}, 'دخل هذا الشهر'), x) : null)(splitRows(L.mkey(L.today()) + '-01', L.today())),
    f ? h('div', { class: 'fc' }, h('h2', {}, 'المتوقع آخر الشهر' + (f.early ? ' (تقدير أولي)' : '')), row('الدخل', money(f.income) + (f.pendInc ? ' (منه ' + L.fmt(f.pendInc) + ' منتظر)' : '')),
      row('المصروف', money(f.expense)), row('الوفر' + (f.rate != null ? ' (' + f.rate + '%)' : ''), sgn(f.savings), f.savings < 0 ? 'bad' : ''),
      h('p', { class: 'mut' }, 'المصروف = ما صرفته (' + L.fmt(f.sofar) + ') + وتيرتك اليومية (' + L.fmt(f.pace) + ') × ' + f.rest + ' يوماً + الالتزامات القادمة (' + L.fmt(f.commit) + ').')) : null,
    h('div', { class: 'dnote ' + dec.lv }, h('b', { class: LVC[dec.lv] }, 'قرار مقترح: ' + dec.t), h('p', {}, dec.a))); }
function whatIfScreen() { const b = FD.baseline(S), back = backBtn(() => go('insights'));
  if (!b) return h('div', {}, back, h('h1', {}, 'ماذا لو؟'), h('p', { class: 'mut' }, 'سجّل الرصيد الافتتاحي وبعض الدخل والمصروف أولاً.'));
  const V = { ok: ['okc', 'يتحمّله وضعك'], warn: ['warnc', 'ممكن بحذر: ادخارك ينزل تحت 10%'], red: ['badc', 'لا يتحمّله وضعك الآن'] };
  const out1 = h('div', {}), inIn = h('input', { inputmode: 'numeric', placeholder: 'مثال: 250,000' });
  const upd1 = () => { let a = 0; try { a = inIn.value.trim() ? L.parseAmount(inIn.value, 0) : 0; } catch (e) { return out1.replaceChildren(h('p', { class: 'bad' }, e.message)); } if (!a) return out1.replaceChildren();
    const r = FD.whatIfInstallment(S, a); out1.replaceChildren(row('وفرك الشهري الآن', sgn(r.sav0)), row('وفرك بعد القسط', sgn(r.sav), r.sav < 0 ? 'bad' : ''), row('نسبة الادخار بعده', r.rate == null ? '—' : r.rate + '%'), row('القسط من دخلك', r.share == null ? '—' : r.share + '%', r.share > 30 ? 'bad' : ''),
      h('p', { class: V[r.lv][0] }, '◀ ' + (r.share != null && r.share > 30 ? 'القسط أكثر من 30% من دخلك: عبء كبير' : V[r.lv][1]))); };
  inIn.oninput = upd1;
  const out2 = h('div', {}), seg2 = h('div', {}); let pct = 20;
  const upd2 = () => { const r = FD.whatIfIncomeDrop(S, pct); seg2.replaceChildren(seg([[10, '10%'], [20, '20%'], [30, '30%'], [50, '50%']].map(([k, t]) => [String(k), t]), String(pct), k => { pct = +k; upd2(); }));
    out2.replaceChildren(row('دخلك يصبح', money(r.newInc)), row('وفرك يصبح', sgn(r.sav), r.sav < 0 ? 'bad' : ''), r.months != null ? row('سيولتك تغطي العجز', r.months + ' شهر', 'bad') : row('نسبة الادخار', r.rate == null ? '—' : r.rate + '%'), h('p', { class: V[r.lv][0] }, '◀ ' + V[r.lv][1])); };
  upd2();
  const u = FD.whatIfUsd(S, 5), u2 = FD.whatIfUsd(S, -5);
  return h('div', {}, back, h('h1', {}, 'ماذا لو؟'), h('p', { class: 'mut' }, 'الأساس: متوسط دخلك ' + money(b.inc) + ' ومصروفك ' + money(b.exp) + (b.n ? ' لآخر ' + b.n + ' أشهر كاملة' : ' (تقدير هذا الشهر)') + (b.est ? '. البيانات قليلة، فالنتيجة تقريبية.' : '.') + ' حساب فقط، لا يُحفظ شيء.'),
    sect('قسط شهري جديد', h('label', { class: 'f' }, h('span', {}, 'القسط الشهري (د.ع)'), inIn), out1),
    sect('هبوط الدخل', seg2, out2),
    sect('سعر الدولار ±5%', h('p', { class: 'mut' }, 'يتأثر ما قيمته بالدولار: الدولار، والأسهم الدولارية، والذهب والفضة. الدينار لا يتغير.'), row('دولار', money(u.usd)), u.stocks ? row('أسهم دولارية', money(u.stocks)) : null, row('ذهب وفضة', money(u.metals)), row('المجموع المتأثر', money(u.total) + (u.share != null ? ' (' + u.share + '% من ثروتك)' : '')),
      row('إن ارتفع 5%', sgn(u.delta), 'okc'), row('إن انخفض 5%', sgn(u2.delta), u2.delta < 0 ? 'bad' : ''))); }
function decPanel() { const st = S.x.set; return sect('المصروف الآمن اليوم', h('p', { class: 'mut' }, 'الالتزامات القادمة: المتكررة غير المسجّلة هذا الشهر، وأقساط الجمعيات، والديون التي عليك المستحقة قبل آخر الشهر. وأقساط الأهداف إن اخترت.'),
  seg([['0', 'بدون أقساط الأهداف'], ['1', 'مع أقساط الأهداف']], st.decGoals ? '1' : '0', k => act(() => { st.decGoals = k === '1'; }, 'حُفظ'))); }
// ===== f1-v4.8 (المرحلة 5): المسار المالي المستقبلي داخل «تحليلاتي» (38–41). الحساب في decide.js، عرض فقط =====
const PV = { cur: 'IQD' };
const pMoney = (n, P) => PV.cur === 'USD' && P.rate ? L.fmtUsd(Number(E.rd(BigInt(n) * 1000000n, BigInt(P.rate)))) : money(n);
const pShort = (n, P) => { if (PV.cur === 'USD' && P.rate) { const d = n * 10000 / P.rate; return (Math.abs(d) >= 1e6 ? (d / 1e6).toFixed(1) + 'م' : Math.abs(d) >= 1e3 ? Math.round(d / 1e3) + 'ألف' : Math.round(d)) + ' $'; } const t = x => String(+x); return Math.abs(n) >= 1e9 ? t((n / 1e9).toFixed(2)) + ' مليار' : Math.abs(n) >= 1e6 ? t((n / 1e6).toFixed(1)) + ' مليون' : Math.round(n / 1e3) + ' ألف'; };
const pathNote = P => h('p', { class: 'mut' }, 'تقدير لا وعد: صافي ثروتك الآن + ادخارك الشهري × الأشهر' + (P.cfg.growth ? '، مع نمو أصول ' + P.cfg.growth + '% سنوياً' : '، بلا نمو للأصول') + (P.cfg.real && P.cfg.infl ? '، بأسعار اليوم (تضخم ' + P.cfg.infl + '%)' : '') + '. محلي على هاتفك، ويتحدّث مع كل شهر مكتمل.');
// ---- f1-v4.8b: تصميم جديد للمسار — بطاقة رئيسية، اختيار الأفق، رسم مروحي للسيناريوهات الثلاثة، بطاقات السيناريو مع التفكيك، ومحطات «متى تصل؟» ----
const SC_COL = { cur: 'var(--acc)', up: 'var(--ok)', down: 'var(--bad)' }, SC_DESC = { cur: 'كما أنت الآن', up: 'مصروف أقل 15%', down: 'دخل أقل 20% ومصروف أكثر 10%' };
if (!PV.h) PV.h = 'y5'; if (!PV.s) PV.s = 'cur';
const yrsTxt = m => { const y = Math.floor(m / 12), mo = Math.round(m % 12); return (y ? (y === 1 ? 'سنة' : y === 2 ? 'سنتان' : y + (y <= 10 ? ' سنوات' : ' سنة')) : '') + (y && mo ? ' و' : '') + (mo ? (mo === 1 ? 'شهر' : mo === 2 ? 'شهران' : mo + (mo <= 10 ? ' أشهر' : ' شهراً')) : '') || 'الآن'; };
// قيمة سيناريو بعد m شهراً كما تُعرض (مع النمو والتضخم إن اختيرا)
const pathAt = (P, s, m) => { const r = FD.fv(P.nw, s, m, P.cfg.growth), d = P.cfg.real && P.cfg.infl ? Math.pow(1 + P.cfg.infl / 100, m / 12) : 1; return Math.round(r.end / d); };
// ---- f1-v4.8c: شكلان للمسار المالي يختارهما المستخدم من الإعدادات: آلة الزمن (الافتراضي) ورحلتك المالية (f1-v4.16: حُذفت «نخلتك المالية») ----
// الحساب واحد للثلاثة (FD.path و pathAt)؛ الشكل وحده يتغير. الاختيار محفوظ على هذا الجهاز (localStorage) ولا يدخل البيانات المالية.
const PSTYLES = [['dial', 'آلة الزمن', 'قرص تديره فتختار السنة، مع قصة الرقم'], ['road', 'رحلتك المالية', 'طريق بمحطات وأعلام للأهداف']];
const PS_KEY = 'flousi-pathview', pStyle = () => { try { const v = localStorage.getItem(PS_KEY); return PSTYLES.some(x => x[0] === v) ? v : 'dial'; } catch (e) { return 'dial'; } };
const setPStyle = v => { try { localStorage.setItem(PS_KEY, v); } catch (e) {} };
if (PV.m == null) PV.m = 60;
const SC_ICO = { cur: '☀', up: '🌱', down: '🌧' };
function milestones(P, s, upTo = 300) { const nw = P.nw, base = Math.max(nw, 1), step = [1e7, 2.5e7, 5e7, 1e8, 2.5e8, 5e8, 1e9, 2.5e9, 5e9, 1e10].filter(v => v > base * 1.05).slice(0, 4), out = [];
  step.forEach(t => { let m = null; for (let i = 1; i <= upTo; i++) if (pathAt(P, s.s, i) >= t) { m = i; break; } out.push({ t, m }); }); return out; }
const yearAt = m => { const t = L.today(); return +t.slice(0, 4) + Math.floor((+t.slice(5, 7) - 1 + Math.round(m)) / 12); };
const scOf = P => P.scen.find(x => x.id === PV.s) || P.scen[0];
// عدّاد يتحرك من القيمة السابقة إلى الجديدة (300 ملّي ثانية)
function countTo(el, v, fmt) { const from = +(el.dataset.v || v), t0 = performance.now(); el.dataset.v = v; cancelAnimationFrame(el._raf);
  const step = t => { const k = Math.min(1, (t - t0) / 300), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(from + (v - from) * e)); if (k < 1) el._raf = requestAnimationFrame(step); }; el._raf = requestAnimationFrame(step); }
const scenChips = P => h('div', { class: 'chips2 noswipe' }, P.scen.map(x => h('button', { type: 'button', class: x.id === PV.s ? 'on' : '', style: '--sc:' + SC_COL[x.id], onclick: () => { PV.s = x.id; render(); } }, SC_ICO[x.id] + ' ' + x.n)));
const hzChips = (P, on) => h('div', { class: 'hz noswipe' }, P.rows.map(x => h('button', { type: 'button', class: Math.abs(x.m - PV.m) < 0.05 ? 'on' : '', onclick: () => { PV.m = x.m; on ? on() : render(); } }, x.id === 'm1' ? 'شهر' : x.id === 'eoy' ? 'آخر السنة' : x.id === 'y5' ? '5 سنوات' : x.id === 'y10' ? '10 سنوات' : '25 سنة')));
function pathBreak(P, m) { const s = scOf(P), r = FD.fv(P.nw, s.s, m, P.cfg.growth), d = P.cfg.real && P.cfg.infl ? Math.pow(1 + P.cfg.infl / 100, m / 12) : 1;
  return fold('كيف وصل الرقم؟', false, row('ثروتك الآن', pMoney(P.nw, P)), row('+ ادخارك ' + yrsTxt(m) + ' × ' + money(s.s), pMoney(r.saved, P), r.saved < 0 ? 'bad' : ''), r.growth ? row('+ نمو الأصول ' + P.cfg.growth + '%', pMoney(r.growth, P)) : null,
    d > 1 ? row('÷ التضخم (بأسعار اليوم)', '÷ ' + d.toFixed(2)) : null, row('= المتوقع', pMoney(Math.round(r.end / d), P)), s.s < 0 ? h('p', { class: 'badc' }, 'في هذا السيناريو تصرف أكثر من دخلك، فتنقص ثروتك كل شهر.') : null); }
function storyText(P, m) { const s = scOf(P), v = pathAt(P, s.s, m), sav = Math.round(s.s * m), y = yearAt(m), up = P.scen.find(x => x.id === 'up'), gain = pathAt(P, up.s, m) - pathAt(P, P.scen[0].s, m), cut = up.s - P.scen[0].s;
  if (m < 0.5) return [['اليوم ثروتك '], [pShort(P.nw, P), 1], ['. حرّك الزمن لترى أين تصل.']];
  if (s.s < 0) return [['في '], [String(y), 1], [' ستكون ثروتك نحو '], [pShort(v, P), 1], ['، أقل من اليوم بـ '], [pShort(P.nw - v, P), 1], [' لأن مصروفك في هذا السيناريو أكبر من دخلك بـ '], [pShort(-s.s, P), 1], [' شهرياً.']];
  const share = v > 0 ? Math.round(sav / v * 100) : 0;
  return [['في '], [String(y), 1], [' ستكون ثروتك نحو '], [pShort(v, P), 1], ['. '], ...(sav > 0 ? [[share + '%', 1], [' منها من ادخارك الشهري '], [pShort(s.s, P), 1], ['. ']] : []),
    ...(PV.s === 'cur' && gain > 0 ? [['لو صرفت أقل بـ '], [pShort(cut, P), 1], [' شهرياً تكسب '], [pShort(gain, P), 1], [' إضافية.']] : [])]; }
const storyEl = (P, m) => h('div', { class: 'story' }, storyText(P, m).map(([t, b]) => b ? h('b', {}, t) : t));
// ===== 1) آلة الزمن (الافتراضي): القرص دورة كاملة = 25 سنة =====
function pathDial(P) { const box = h('div', {}), R = 128, C = 165, L2 = 2 * Math.PI * R;
  const draw = () => { const m = PV.m, s = scOf(P), v = pathAt(P, s.s, m), a = m / 300 * 2 * Math.PI, kx = C + R * Math.sin(a), ky = C - R * Math.cos(a), mult = P.nw > 0 ? v / P.nw : null, ms = milestones(P, s).find(x => x.m && x.m > m);
    const svg = svgEl(`<svg viewBox="-14 0 358 330" width="100%" style="direction:ltr;touch-action:none" role="slider" aria-label="اختر السنة"><circle cx="${C}" cy="${C}" r="150" style="fill:var(--bar);stroke:var(--line)"/>`
      + `<circle cx="${C}" cy="${C}" r="${R}" fill="none" style="stroke:var(--soft)" stroke-width="18"/>`
      + `<circle cx="${C}" cy="${C}" r="${R}" fill="none" style="stroke:${SC_COL[s.id]}" stroke-width="18" stroke-linecap="round" stroke-dasharray="${(L2 * m / 300).toFixed(1)} ${L2.toFixed(1)}" transform="rotate(-90 ${C} ${C})"/>`
      + [0, 5, 10, 15, 20].map(y => { const b = y / 25 * 2 * Math.PI; return `<text x="${(C + 152 * Math.sin(b)).toFixed(0)}" y="${(C - 152 * Math.cos(b) + 4).toFixed(0)}" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--mute);paint-order:stroke;stroke:var(--bar);stroke-width:4px">${y ? y + ' س' : 'الآن'}</text>`; }).join('')
      + `<circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="16" style="fill:var(--btn);stroke:var(--btnt)" stroke-width="4"/></svg>`, 'dialsvg');
    const num = h('b', { class: 'dv' }); num.dataset.v = box._last != null ? box._last : v; box._last = v;
    box.replaceChildren(h('div', { class: 'dial noswipe' }, svg, h('div', { class: 'dc' }, h('span', { class: 'dy' }, String(yearAt(m))), h('small', {}, (m < 0.5 ? 'اليوم' : 'بعد ' + yrsTxt(m)) + ' · ' + s.n), num,
        mult != null && m >= 0.5 ? h('i', { class: v < P.nw ? 'badc' : 'okc' }, '× ' + mult.toFixed(1) + ' ثروتك اليوم') : null)),
      hzChips(P, draw),
      h('div', { class: 'facts' }, P.scen.filter(x => x.id !== s.id).map(x => h('div', {}, h('small', {}, SC_ICO[x.id] + ' ' + (x.id === 'up' ? 'لو خفّضت مصروفك 15%' : x.id === 'down' ? 'لو قلّ دخلك 20%' : 'كما أنت الآن')), h('b', {}, pShort(pathAt(P, x.s, m), P)))),
        h('div', {}, h('small', {}, 'ادخارك حتى ذلك الوقت'), h('b', { class: s.s < 0 ? 'badc' : '' }, pShort(Math.round(s.s * m), P))), h('div', {}, h('small', {}, 'المحطة القادمة'), h('b', {}, ms ? pShort(ms.t, P) + ' · ' + yearAt(ms.m) : '—'))),
      storyEl(P, m), pathBreak(P, m), lettersEl(m));
    countTo(num, v, x => pShort(x, P));
    const el = svg.querySelector('svg'), pick = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; let ang = Math.atan2(x, -y); if (ang < 0) ang += 2 * Math.PI;
      let nm = Math.round(ang / (2 * Math.PI) * 300); if (PV.m > 240 && nm < 60) nm = 300; if (PV.m < 60 && nm > 240) nm = 0; nm = Math.max(0, Math.min(300, nm)); if (nm !== PV.m) { PV.m = nm; draw(); } };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); el._drag = true; pick(e); }); el.addEventListener('pointermove', e => { if (el._drag) pick(e); }); el.addEventListener('pointerup', () => { el._drag = false; }); };
  draw(); return box; }
// ===== 2) رحلتك المالية: طريق متعرج ومحطات وأعلام الأهداف =====
function pathRoad(P) { const s = scOf(P), rows = P.rows, ms = milestones(P, s), W = 362, step = 210, H = 70 + rows.length * step;
  const pts = rows.map((r, i) => [i % 2 ? 70 : 292, 90 + i * step]), start = [292, 30];
  let d = 'M' + start.join(' '); [start, ...pts].forEach((p, i, a) => { if (!i) return; const q = a[i - 1]; d += ` C ${q[0]} ${q[1] + step * 0.55}, ${p[0]} ${p[1] - step * 0.55}, ${p[0]} ${p[1]}`; });
  const svg = svgEl(`<svg width="100%" viewBox="0 0 ${W} ${H}" style="direction:ltr" aria-hidden="true"><path d="${d}" fill="none" style="stroke:var(--soft)" stroke-width="34" stroke-linecap="round"/><path class="rd" d="${d}" fill="none" style="stroke:${SC_COL[s.id]}" stroke-width="6" stroke-dasharray="14 10" stroke-linecap="round"/>`
    + `<circle cx="${start[0]}" cy="${start[1]}" r="13" style="fill:var(--btn)"/>` + pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 15 : 11}" style="fill:${i === pts.length - 1 ? 'var(--btn)' : 'var(--wait)'}"/>`).join('') + '</svg>', 'roadsvg');
  const cards = rows.map((r, i) => { const v = pathAt(P, s.s, r.m), prev = i ? rows[i - 1].m : 0, fl = ms.filter(x => x.m && x.m > prev && x.m <= r.m), last = i === rows.length - 1;
    return h('div', { class: 'st' + (last ? ' fin' : ''), style: 'top:' + (pts[i][1] - 44) + 'px;' + (i % 2 ? 'right:8px' : 'left:8px') + ';animation-delay:' + (i * 90) + 'ms' },
      h('span', { class: 't' }, r.n + (r.m >= 12 ? ' · ' + yearAt(r.m) : '')), h('b', {}, pShort(v, P)), h('small', { class: v < P.nw ? 'badc' : '' }, (v >= P.nw ? '+' : '−') + pShort(Math.abs(v - P.nw), P) + ' عن اليوم'),
      r.m >= 60 ? h('div', { class: 'tri' }, P.scen.filter(x => x.id !== s.id).map(x => h('i', { style: '--sc:' + SC_COL[x.id] }, SC_ICO[x.id] + ' ' + pShort(pathAt(P, x.s, r.m), P)))) : null,
      fl.map(x => h('small', { class: 'flag' }, (last ? '🏆 ' : '🏁 ') + 'تتجاوز ' + pShort(x.t, P) + ' في ' + yearAt(x.m)))); });
  const A = pathAdv(60), signs = A.slice(0, Math.min(4, rows.length - 1)).map((a, i) => { const p2 = pts[i + 1], x = p2[0] + (i % 2 ? 6 : -6), y = p2[1] - 62; // على الطريق قرب المحطة التالية، بعيداً عن بطاقتها
    return h('span', { class: 'rsg sgi ' + SIGN[a.lv][0], style: 'left:' + (x / W * 100).toFixed(1) + '%;top:' + (y - 17) + 'px', title: ADVT.road[a.k] }, h('b', {}, String(i + 1))); });
  return h('div', {}, h('div', { class: 'road', style: 'height:' + H + 'px' }, svg, ...signs, h('div', { class: 'you', style: 'right:20px;top:0' }, '📍 أنت هنا · ' + pShort(P.nw, P)), ...cards), storyEl(P, 60), signsEl(A), pathBreak(P, 60)); }
// ---- استشارات المسار بتصميمين: رسائل من المستقبل (آلة الزمن)، إشارات الطريق (الرحلة) ----
const ADVT = {
  dial: { leak: 'أوقف النزيف', rate: 'ادّخر أولاً', shield: 'ابنِ درعك قبل أي شيء', idle: 'نقدك نائم', debt: 'تحرّر من الدين', fragile: 'لا تعتمد على راتب واحد', cut: '15% تصنع فرقاً', mile: 'محطتك القادمة', compound: 'دع الزمن يعمل لك', diversify: 'لا تضع البيض في سلة واحدة', fx: 'احمِ قيمة ثروتك', goal: 'هدفك ينتظرك', pyf: 'ادفع لنفسك أولاً', real: 'القيمة الحقيقية' },
  road: { leak: 'منحدر خطر', rate: 'زِد السرعة', shield: 'محطة وقود قبل الطريق الطويل', idle: 'سيارة متوقفة', debt: 'حاجز على الطريق', fragile: 'طريق بمسار واحد', cut: 'طريق مختصر', mile: 'المحطة القادمة', compound: 'طريق سريع', diversify: 'لا تسلك طريقاً واحداً', fx: 'منعطف العملة', goal: 'محطة فاتتك', pyf: 'املأ الخزان أولاً', real: 'المسافة الحقيقية' }, };
const advDisc = () => h('p', { class: 'mut advd' }, 'استشارات مبنية على أرقامك وتتغير بتغيّرها، وهي قواعد عامة وليست استشارة مالية ملزمة.');
const ADVM = {}; // ذاكرة قصيرة أثناء السحب: الحساب يتكرر فقط عند تغيّر السيناريو أو كل 6 أشهر أو تغيّر البيانات
const pathAdv = m => { const k = PV.s + ':' + Math.round(m / 6) + ':' + S.tx.length + ':' + JSON.stringify(S.x.set.path || {}); if (ADVM.k === k) return ADVM.v; let v; try { v = FD.pathAdvice(S, L.today(), m, PV.s); } catch (e) { v = []; } ADVM.k = k; ADVM.v = v; return v; };
function lettersEl(m) { const A = pathAdv(m), yr = yearAt(Math.max(m, 1)); if (!A.length) return null;
  const card = a => h('div', { class: 'letter lv-' + a.lv }, h('div', { class: 'lh' }, h('span', {}, '✉ من نفسك في ' + yr), h('i', { class: 'stamp' }, a.lv === 'red' ? '!' : a.lv === 'warn' ? '⚠' : a.lv === 'ok' ? '✓' : '★')),
    h('h3', {}, ADVT.dial[a.k] || ''), h('p', {}, a.body), h('p', { class: 'step' }, h('b', {}, 'الخطوة: '), a.step));
  return h('div', { class: 'advp' }, h('h2', { class: 'sub' }, 'رسائل من المستقبل'), ...A.slice(0, 3).map(card), A.length > 3 ? fold('رسائل أخرى (' + (A.length - 3) + ')', false, ...A.slice(3).map(card)) : null, advDisc()); }
const SIGN = { red: ['sg-red', '⛔'], warn: ['sg-warn', '!'], ok: ['sg-ok', '✓'], info: ['sg-info', 'i'] };
function signsEl(A) { if (!A.length) return null;
  const card = (a, i) => h('div', { class: 'sign' }, h('span', { class: 'sgi ' + SIGN[a.lv][0] }, h('b', {}, String(i + 1))), h('div', {}, h('h3', {}, ADVT.road[a.k] || ''), h('p', {}, a.body), h('p', { class: 'step' }, h('b', {}, '➜ '), a.step)));
  return h('div', { class: 'advp' }, h('h2', { class: 'sub' }, 'إشارات على طريقك'), ...A.slice(0, 4).map(card), A.length > 4 ? fold('إشارات أخرى (' + (A.length - 4) + ')', false, ...A.slice(4).map((a, i) => card(a, i + 4))) : null, advDisc()); }
function pathCard() { let P; try { P = FD.path(S); } catch (e) { return null; } if (!P) return null; const st = PSTYLES.find(x => x[0] === pStyle()), v = P.rows.find(r => r.id === 'y5').v, cur = v[0], mult = P.nw > 0 ? cur.show / P.nw : null;
  const el = sect('', h('div', { class: 'pc-h' }, h('span', {}, (st[0] === 'road' ? '🛣 ' : '⏳ ') + st[1] + ' · بعد 5 سنوات · ' + yearAt(60)), h('b', {}, pShort(cur.show, P)), mult != null ? h('small', { class: cur.show < P.nw ? 'badc' : 'okc' }, '× ' + mult.toFixed(1) + ' ثروتك اليوم') : null),
    h('div', { class: 'pc-l' }, v.map(x => h('span', {}, SC_ICO[x.id] + ' ' + x.n + ' ' + pShort(x.show, P)))), btn('افتح المسار المالي', () => go('insights', 'path'), 'alt'));
  el.classList.add('pcard', 'hero'); return el; }
function pathScreen(sub) { let P; try { P = FD.path(S); } catch (e) { P = null; } const fromSet = view.p.from === 'set', back = backBtn(() => sub === 'assume' ? go('insights', 'path') : fromSet ? go('more', 'set', { s: 'pathview' }) : go('insights'));
  if (!P) return h('div', {}, back, h('h1', {}, 'المسار المالي المستقبلي'), h('p', { class: 'mut' }, 'سجّل الرصيد الافتتاحي وبعض الدخل والمصروف أولاً.'));
  if (sub === 'assume') return pathAssume(P, back);
  const hz = sub && P.rows.find(r => r.id === sub); if (hz) PV.m = hz.m;
  const st = PSTYLES.find(x => x[0] === pStyle()), body = st[0] === 'road' ? pathRoad(P) : pathDial(P);
  return h('div', { class: 'pathv ps-' + st[0] }, back, h('div', { class: 'hdr' }, h('h1', {}, st[1]), seg([['IQD', 'د.ع'], ['USD', '$']], PV.cur, k => { PV.cur = k; render(); })),
    h('p', { class: 'mut' }, st[0] === 'dial' ? 'أدِر القرص لتختار السنة، فتظهر ثروتك وقصتها.' : 'كل محطة على الطريق = ثروتك المتوقعة. انزل لتسافر في الزمن.'),
    scenChips(P), body, sect('', pathNote(P), h('div', { class: 'quick' }, btn('الافتراضات', () => go('insights', 'path', { h: 'assume' }), 'alt'), btn('غيّر الشكل', () => go('more', 'set', { s: 'pathview' }), 'alt')))); }
function pathViewPanel() { const cur = pStyle(), box = h('div', { class: 'skins' });
  PSTYLES.forEach(([id, n, d]) => box.append(h('button', { class: 'sk' + (id === cur ? ' on' : ''), 'aria-pressed': id === cur ? 'true' : 'false', 'data-pv': id, onclick: () => { setPStyle(id); toast('شكل المسار: ' + n); go('insights', 'path', { from: 'set' }); } },
    id === cur ? h('span', { class: 'ck' }, '✓') : null, h('div', { class: 'pvp' }, id === 'dial' ? '⏳' : id === 'road' ? '🛣' : '🌴'), h('span', { class: 'sn' }, n + (id === 'dial' ? ' (الافتراضي)' : '')), h('span', { class: 'sd' }, d))));
  return sect('شكل المسار المالي', h('p', { class: 'mut' }, 'الأرقام والحساب واحد في الأشكال الثلاثة، ويتغير العرض فقط. يُحفظ على هذا الجهاز.'), box, btn('افتح المسار المالي', () => go('insights', 'path'), 'alt')); }
function pathAssume(P, back) { const c = P.cfg, gIn = h('input', { inputmode: 'decimal', value: String(c.growth) }), iIn = h('input', { inputmode: 'decimal', value: String(c.infl) });
    const save = (patch, ok) => act(() => { S.x.set.path = { ...FD.pathCfg(S), ...patch }; }, ok);
    const num = (el, k, lo, hi) => () => { const v = Number(L.norm(el.value)); if (!Number.isFinite(v) || v < lo || v > hi) return toast('أدخل رقماً من ' + lo + ' إلى ' + hi, true); save({ [k]: v }, 'حُفظ'); };
    return h('div', {}, back, h('h1', {}, 'الافتراضات'),
      sect('من أين الأرقام', row('صافي الثروة الآن', money(P.nw)), row('متوسط الدخل الشهري', money(P.base.inc)), row('متوسط المصروف الشهري', money(P.base.exp)),
        h('p', { class: 'mut' }, P.base.n ? 'متوسط آخر ' + P.base.n + ' أشهر كاملة' + (P.base.est ? ' (أقل من 3: تقدير أولي)' : '') + '. يتحدّث تلقائياً مع كل شهر جديد.' : 'لا يوجد شهر كامل بعد: الأرقام من توقع هذا الشهر.')),
      sect('السيناريوهات', P.scen.map(x => row(x.n + (x.id === 'up' ? ' (المصروف −15%)' : x.id === 'down' ? ' (الدخل −20%، المصروف +10%)' : ' (كما هو)'), money(x.s) + ' شهرياً', x.s < 0 ? 'bad' : ''))),
      sect('نمو الأصول سنوياً %', h('p', { class: 'mut' }, 'افتراضياً 0%: لا نفترض أرباحاً. إن رفعته يُطبّق على ثروتك وادخارك معاً.'), h('label', { class: 'f' }, h('span', {}, 'النسبة السنوية (−10 إلى 15)'), gIn), btn('احفظ', num(gIn, 'growth', -10, 15), 'alt mini')),
      sect('بأسعار اليوم', h('p', { class: 'mut' }, 'يعرض المبالغ المستقبلية بقيمتها الشرائية اليوم، بخصم التضخم المفترض. مع تضخم 0% لا يتغير شيء.'), h('label', { class: 'f' }, h('span', {}, 'التضخم السنوي المفترض % (0 إلى 30)'), iIn), btn('احفظ', num(iIn, 'infl', 0, 30), 'alt mini'),
        seg([['0', 'بالأرقام الاسمية'], ['1', 'بأسعار اليوم']], c.real ? '1' : '0', k => save({ real: k === '1' }, k === '1' ? 'بأسعار اليوم' : 'بالأرقام الاسمية'))),
      btn('إعادة الافتراضات الافتراضية', () => act(() => { delete S.x.set.path; }, 'أُعيدت'), 'alt')); }
// ===== f1-v4.9 (المرحلة 6): 4 شريط الحدود، 6 الحالات الفارغة، 15 تعديل عملية، 17 بحث وتصفية، 19 شاشة البداية، 23 تذكير التسجيل، 26 الادخار بالأشهر، 27 الراتب والدخل الإضافي، 28 عمر سعر الصرف، 29 المطابقة الشهرية =====
// ---- 6: حالة فارغة واضحة بأيقونة وجملة وزر ----
const emptyState = (ic, t, d, b) => h('div', { class: 'empty' }, h('span', { class: 'eic' }, ic), h('b', {}, t), d ? h('p', {}, d) : null, b ? btn(b[0], b[1], 'alt mini') : null);
// ---- 4: شريط تقدّم حدود المصروف ----
function limitBar(x) { const p = x.limit > 0 ? x.spent / x.limit : 0, cls = x.over ? 'over' : x.near || x.pace ? 'near' : 'okb';
  return h('div', { class: 'lbar ' + cls }, h('div', { class: 'r' }, h('span', {}, x.g), h('b', {}, money(x.spent) + ' / ' + money(x.limit))), h('div', { class: 'lt' }, h('i', { style: 'width:' + Math.min(100, p * 100).toFixed(1) + '%' }), h('u', { style: 'right:' + Math.min(100, (+L.today().slice(8)) / (+L.monthEnd(L.mkey(L.today())).slice(8)) * 100).toFixed(1) + '%' })),
    h('small', { class: x.over ? 'badc' : cls === 'near' ? 'warnc' : 'mut' }, x.over ? 'تجاوزت الحد بـ ' + money(x.spent - x.limit) : x.limit > x.spent ? 'بقي ' + money(x.limit - x.spent) + ' · ' + Math.round(p * 100) + '%' : '')); }
function limitsHome() { let B; try { B = L.budget(S).filter(x => x.limit > 0 && x.spent >= x.limit * 0.5); } catch (e) { return null; } if (!B.length) return null;
  return sect('حدود هذا الشهر', B.map(limitBar), h('p', { class: 'mut' }, 'الخط الرفيع = أين يجب أن تكون حسب أيام الشهر.'), btn('كل الحدود', () => go('more', 'reports', { mode: 'limits' }), 'alt mini')); }
// ---- 28: عمر سعر الصرف ----
function rateAge() { if (!S.x.rates.length) return null; const d = S.x.rates[S.x.rates.length - 1].d, n = Math.max(0, Math.round((Date.parse(L.today()) - Date.parse(d)) / 864e5));
  return h('span', { class: 'chip ' + (n <= 3 ? 'c-cur' : n <= 14 ? 'c-old' : 'c-na rate-bad') }, n === 0 ? 'اليوم' : n === 1 ? 'أمس' : 'منذ ' + n + ' يوماً'); }
// ---- 27: الراتب مقابل الدخل الإضافي ----
function incSplit(from, to) { const o = { salary: 0, other: 0 }; S.tx.filter(t => !t.voided && !t.reverses && t.type === 'income' && t.date >= from && t.date <= to).forEach(t => postsOf(t.id).filter(p => S.acc[p.a].kind === 'income').forEach(p => { if (p.a === 'inc_salary') o.salary -= p.iqd; else o.other -= p.iqd; })); return o; }
const splitRows = (from, to) => { const s = incSplit(from, to), t = s.salary + s.other; if (!t) return null; const pc = v => Math.round(v / t * 100);
  return h('div', { class: 'isplit' }, h('div', { class: 'ib2' }, h('i', { style: 'width:' + pc(s.salary) + '%' })), row('الراتب الأساسي', money(s.salary) + ' · ' + pc(s.salary) + '%'), row('دخل إضافي', money(s.other) + ' · ' + pc(s.other) + '%'),
    s.other === 0 ? h('p', { class: 'mut' }, 'دخلك كله من الراتب: أي توقف فيه يوقف كل شيء.') : null); };
// ---- 26: الادخار بالأشهر نحو هدف الستة أشهر ----
function monthsShield() { const ms = typeof FM !== 'undefined' ? FM.months(S, 4).slice(0, -1).filter(m => m.expense > 0) : [], avg = ms.length ? ms.reduce((a, m) => a + m.expense, 0) / ms.length : 0; if (!avg) return null;
  const sv = FM.savings(S), amt = sv ? sv.amount : E.snap(S).liq, mo = Math.round(amt / avg * 10) / 10;
  return h('div', { class: 'shield' }, h('div', { class: 'r' }, h('span', {}, (sv ? 'مدخراتك «' + sv.name + '»' : 'سيولتك') + ' تكفي'), h('b', {}, mo + ' من 6 أشهر')), h('div', { class: 'lt' }, h('i', { style: 'width:' + Math.min(100, mo / 6 * 100).toFixed(1) + '%' })),
    h('small', { class: 'mut' }, mo >= 6 ? '✓ درع الطوارئ مكتمل: ما يزيد يذهب لأهدافك.' : 'ينقصك ' + money(Math.round((6 - mo) * avg)) + ' لتكتمل 6 أشهر (متوسط مصروفك ' + money(Math.round(avg)) + ').')); }
// ---- 23: تذكير داخل التطبيق إن لم تسجّل منذ 3 أيام ----
const NUDGE = 'flousi-nudge';
function nudgeBanner() { if (!S.x.openDate) return null; const ds = S.tx.filter(t => !['opening', 'opening_fix', 'reversal'].includes(t.type) && !t.voided).map(t => t.date).sort(), last = ds.length ? ds[ds.length - 1] : S.x.openDate;
  const n = Math.round((Date.parse(L.today()) - Date.parse(last)) / 864e5); let off = null; try { off = localStorage.getItem(NUDGE); } catch (e) {} if (n < 3 || off === L.today()) return null;
  return h('div', { class: 'ticker warn nudge' }, h('span', {}, '✍ لم تسجّل شيئاً منذ ' + n + ' أيام. ما صرفته وتنساه يضيع من الحساب.'), h('div', { class: 'quick' }, btn('سجّل الآن', () => go('ops', null, { kind: 'expense' }), 'mini'), btn('لاحقاً', () => { try { localStorage.setItem(NUDGE, L.today()); } catch (e) {} render(); }, 'mini alt'))); }
// ---- 29: المطابقة الشهرية ----
const reconKey = () => { const t = L.today(), d = +t.slice(8); return d >= 25 ? L.mkey(t) : d <= 3 ? L.prevMonth(L.mkey(t)) : null; };
function reconBanner() { if (!S.x.openDate) return null; const k = reconKey(); if (!k || (S.x.reconDone || {})[k]) return null;
  return h('div', { class: 'ticker nudge', onclick: () => go('more', 'monthrecon') }, '🧮 مطابقة آخر الشهر: عدّ نقدك وتأكد أن أرصدتك في التطبيق مطابقة. دقيقة واحدة ›'); }
MORE.push(['monthrecon', 'المطابقة الشهرية', () => { const A = userAccts(a => a.kind === 'asset' && a.liquid), k = reconKey() || L.mkey(L.today()), done = (S.x.reconDone || {})[k], ins = {};
  if (!A.length) return emptyState('🧮', 'لا حسابات سيولة', 'أنشئ حساباً من «أموالي» أولاً.');
  const rows = A.map(a => { const b = E.bal(S, a.id); if (a.cur === 'USD') return h('div', { class: 'tx' }, row(a.name, L.fmtUsd(b)), h('small', { class: 'mut' }, 'حساب الدولار: صحّحه بتحويل أو مصروف إن اختلف.'));
    ins[a.id] = h('input', { inputmode: 'numeric', placeholder: 'المسجّل: ' + L.fmt(b) }); return h('div', { class: 'tx' }, row(a.name, money(b)), h('label', { class: 'f' }, h('span', {}, 'الموجود فعلاً (اتركه فارغاً إن كان مطابقاً)'), ins[a.id])); });
  const mark = () => { S.x.reconDone = { ...(S.x.reconDone || {}), [k]: L.today() }; };
  return h('div', {}, h('p', { class: 'mut' }, 'شهر ' + k + (done ? ' · طوبق في ' + done + ' ✓' : '') + '. اكتب الموجود فعلاً فقط حيث يختلف؛ يُسجَّل الفرق «مطابقة» لا دخلاً ولا مصروفاً.'), sect('', ...rows),
    btn('طابق وسجّل الفروق', () => { let n = 0; act(() => { Object.entries(ins).forEach(([id, el]) => { if (!el.value.trim()) return; const c = L.parseAmount(el.value, 0); if (c !== E.bal(S, id)) { L.reconcile(S, { date: L.today(), acct: id, counted: c }); n++; } }); mark(); }, 'تمت المطابقة').then(() => { toast(n ? 'سُجّل ' + n + ' فرق' : 'كل الأرصدة مطابقة ✓'); go('home'); }); }, 'prim'),
    btn('كلها مطابقة ✓', () => act(mark, 'كل الأرصدة مطابقة ✓').then(() => go('home')), 'alt')); }]);
// ---- 17: بحث وتصفية العمليات + 15: زر التعديل ----
const TXF = { q: '', t: 'all', per: 'm' };
const ndig = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').toLowerCase();
const editable = r => r && !r.voided && !r.reverses && ['expense', 'income', 'transfer'].includes(r.type) && !(r.meta && r.meta.stock);
function txRow(t, r) { return h('div', { class: 'tx' + (t.voided || t.reversal ? ' void' : '') },
  h('div', { class: 'r' }, h('span', {}, h('span', { class: 'cat' }, catIco(t.label)), t.date + ' · ' + t.label), h('b', {}, money(t.amount) + (t.usd ? ' (' + L.fmtUsd(t.usd) + ')' : ''))),
  h('div', { class: 'mut' }, (t.from ? t.from + ' ← ' : '') + t.to + (t.note ? ' — ' + t.note : '') + (t.voided ? ' (معكوسة)' : '')),
  (!t.voided && !t.reversal && t.label !== 'رصيد افتتاحي' && t.label !== 'تصحيح افتتاحي') ? h('div', { class: 'quick' }, editable(r) ? btn('تعديل', () => { wzReset('edit:' + t.id); go('ops', 'edit', { id: t.id, back: view.p }); }, 'mini alt') : null,
    btn('تراجع', () => ask('عكس هذه العملية؟', 'تبقى ظاهرة في السجل.', 'نعم، اعكسها', () => act(() => { const o = S.tx.find(x => x.id === t.id); L.undo(S, t.id, L.today() > o.date ? L.today() : o.date); }, 'عُكست العملية')), 'mini alt')) : null); }
function txList2() { const all = L.listTx(S), raw = new Map(S.tx.map(t => [t.id, t])), list = h('div', {}), sum = h('p', { class: 'mut' });
  if (!all.filter(t => t.label !== 'رصيد افتتاحي').length) return sect('العمليات', emptyState('🧾', 'لا عمليات بعد', 'سجّل أول مصروف من الأعلى، وستظهر عملياتك هنا مع البحث والتصفية.'));
  const q = h('input', { type: 'search', placeholder: '🔍 ابحث: ملاحظة، مبلغ، فئة، حساب', value: TXF.q, autocomplete: 'off', 'aria-label': 'بحث في العمليات' });
  const draw = () => { const m = L.mkey(L.today()), pm = L.prevMonth(m), w = ndig(TXF.q).trim().split(/\s+/).filter(Boolean);
    const xs = all.filter(t => { const r = raw.get(t.id), ty = r.type; if (TXF.t !== 'all' && !(TXF.t === 'transfer' ? ['transfer', 'convert'].includes(ty) : TXF.t === 'other' ? !['expense', 'income', 'transfer', 'convert'].includes(ty) : ty === TXF.t)) return false;
      if (TXF.per === 'm' && t.date.slice(0, 7) !== m) return false; if (TXF.per === 'pm' && t.date.slice(0, 7) !== pm) return false;
      if (w.length) { const hay = ndig([t.label, t.note, t.from, t.to, t.date, t.amount, L.fmt(t.amount)].join(' ')); return w.every(x => hay.includes(x)); } return true; });
    const live = xs.filter(t => !t.voided && !t.reversal), tot = live.reduce((a, t) => a + t.amount, 0);
    sum.textContent = xs.length + ' عملية' + (TXF.t !== 'all' && live.length ? ' · المجموع ' + money(tot) : '') + (xs.length > 200 ? ' · يُعرض أحدث 200' : '');
    list.replaceChildren(...(xs.length ? xs.slice(0, 200).map(t => txRow(t, raw.get(t.id))) : [emptyState('🔎', 'لا نتائج', 'غيّر كلمة البحث أو الفترة.')])); };
  q.oninput = () => { TXF.q = q.value; draw(); }; draw();
  return sect('العمليات', h('div', { class: 'sq' }, q), seg([['all', 'الكل'], ['expense', 'مصروف'], ['income', 'دخل'], ['transfer', 'تحويل'], ['other', 'أخرى']], TXF.t, k => { TXF.t = k; render(); }),
    seg([['m', 'هذا الشهر'], ['pm', 'الشهر الماضي'], ['all', 'كل الفترات']], TXF.per, k => { TXF.per = k; render(); }), sum, list); }
// ---- 15: تعديل عملية = عكس الأصل (يبقى ظاهراً في السجل) + قيد جديد صحيح. f1-v5: بالخطوات الثلاث نفسها التي أُدخلت بها ----
function editScreen(id) { const r = S.tx.find(x => x.id === id), P0 = view.p || {}, back = () => go('ops', null, P0.back || { kind: 'log' });
  const no = t => h('div', {}, backBtn(back), h('h1', {}, 'تعديل عملية'), h('p', { class: 'mut' }, t));
  if (!editable(r)) return no('لا يمكن تعديل هذه العملية. استعمل «تراجع» ثم سجّلها من جديد.');
  const ps = S.post.filter(p => p.tx === id), isUsd = a => !!(a && S.acc[a] && S.acc[a].cur === 'USD'), nat = (a, n) => isUsd(a) ? (Math.abs(n) / 100).toFixed(2) : String(Math.abs(n));
  const withOrig = (A, a) => A.some(x => x[0] === a) || !S.acc[a] ? A : A.concat([[a, S.acc[a].name + (isUsd(a) ? ' ($)' : ''), accBal(a)]]);
  const orig = L.listTx(S).find(x => x.id === id), K = 'edit:' + id, ty = r.type;
  let init, steps, mk;
  if (ty === 'expense' || ty === 'income') { const c = ps.find(p => S.acc[p.a].kind === ty), a = ps.find(p => S.acc[p.a].kind === 'asset'); if (!c || !a) return no('لا يمكن تعديل هذه العملية. استعمل «تراجع» ثم سجّلها من جديد.');
    init = () => ({ amt: nat(a.a, a.n), acct: a.a, cat: c.a, date: r.date, note: r.note || '', rate: a.rate ? String(a.rate / 100) : undefined });
    const usd = d => isUsd(d.acct), A = () => withOrig(liqOpts(), a.a);
    const amtStep = { t: 'المبلغ', body: d => { const P = numPad(d, () => usd(d)); return h('div', {}, P.disp, P.pad); }, check: d => emptyAmt(d.amt) ? 'اكتب المبلغ' : null };
    const chk2 = d => { try { if (!(amtOf(d, d.acct) > 0)) return 'اكتب المبلغ'; } catch (e) { return 'المبلغ لا يناسب عملة الحساب. ارجع وعدّله'; } return null; };
    if (ty === 'expense') { const C = () => { const L0 = catOrder().filter(x => !S.acc[x[0]].hideCat || x[0] === c.a); return L0.some(x => x[0] === c.a) ? L0 : L0.concat([[c.a, S.acc[c.a].name]]); };
      steps = [amtStep, { t: 'الفئة والحساب', body: d => h('div', {}, field('الفئة', h('div', { class: 'qcats' }, C().map(([cid, n]) => h('button', { type: 'button', class: 'chipb' + (cid === d.cat ? ' on' : ''), 'data-cat': cid, onclick: () => { d.cat = cid; render(); } }, catIco(n), n)))),
          field('يُصرف من', pick(A(), d.acct, k => { d.acct = k; render(); }, 'data-acct')), usd(d) ? rateField(d) : null), check: chk2 }];
      mk = d => { const meta = r.meta ? Object.assign({}, r.meta) : null; if (meta && d.cat !== c.a) { delete meta.jam; delete meta.slot; delete meta.inst; delete meta.m; } // تغيّرت الفئة: لم تعد دفعة جمعية أو قسط
        return () => L.expense(S, { date: d.date, acct: d.acct, cat: d.cat, amount: amtOf(d, d.acct), r: usd(d) ? rateOf(d) : null, note: String(d.note || '').trim(), meta: meta && Object.keys(meta).length ? meta : null }); }; }
    else { const SRC = [['inc_salary', 'الراتب'], ['inc_other', 'دخل آخر']], srcOk = SRC.some(x => x[0] === c.a);
      steps = [amtStep, { t: 'الحساب', body: d => h('div', {}, field('يدخل إلى', pick(A(), d.acct, k => { d.acct = k; render(); }, 'data-acct')), srcOk ? field('المصدر', pick(SRC, d.cat, k => { d.cat = k; render(); }, 'data-src')) : null, usd(d) ? rateField(d) : null), check: chk2 }];
      mk = d => () => L.income(S, { date: d.date, acct: d.acct, src: d.cat, amount: amtOf(d, d.acct), r: usd(d) ? rateOf(d) : null, note: String(d.note || '').trim(), meta: r.meta ? Object.assign({}, r.meta) : null }); }
    steps.push({ t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } })),
      h('div', { class: 'wzsum' }, row('كانت', money(orig.amount) + ' · ' + orig.date), row('تصبح', (() => { try { return amtStr(amtOf(d, d.acct), S.acc[d.acct].cur); } catch (e) { return ''; } })() + ' · ' + d.date),
        row(ty === 'expense' ? 'الفئة' : 'المصدر', (S.acc[d.cat] || {}).name || ''), row(ty === 'expense' ? 'من' : 'إلى', S.acc[d.acct].name))) }); }
  else { const f = ps.find(p => p.n < 0), t = ps.find(p => p.n > 0); if (!f || !t || S.acc[f.a].cur !== 'IQD' || S.acc[t.a].cur !== 'IQD') return no('تعديل التحويل متاح بين حسابين بالدينار فقط. استعمل «تراجع» ثم سجّله من جديد.');
    init = () => ({ amt: String(t.n), from: f.a, to: t.a, date: r.date, note: r.note || '' });
    const IQ = () => withOrig(withOrig(liqOpts('IQD'), f.a), t.a);
    steps = [{ t: 'من وإلى', body: d => h('div', {}, field('من', pick(IQ(), d.from, k => { d.from = k; if (d.to === k) d.to = null; render(); }, 'data-from')), field('إلى', pick(IQ().filter(x => x[0] !== d.from), d.to, k => { d.to = k; render(); }, 'data-to'))),
        check: d => !d.from || !d.to ? 'اختر الحسابين' : null },
      { t: 'المبلغ', body: d => { const P = numPad(d, () => false); return h('div', {}, P.disp, P.pad); }, check: d => emptyAmt(d.amt) ? 'اكتب المبلغ' : null },
      { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } })),
        h('div', { class: 'wzsum' }, row('كانت', money(orig.amount) + ' · ' + orig.date), row('تصبح', money(L.parseAmount(d.amt, 0)) + ' · ' + d.date), row('من', S.acc[d.from].name), row('إلى', S.acc[d.to].name))) }];
    mk = d => () => L.transfer(S, { date: d.date, from: d.from, to: d.to, amount: L.parseAmount(d.amt, 0), note: String(d.note || '').trim() }); }
  return wizard({ key: K, init, title: 'تعديل ' + (ty === 'expense' ? 'مصروف' : ty === 'income' ? 'دخل' : 'تحويل'), exit: back, steps, finishLabel: 'احفظ التعديل',
    confirm: () => ['حفظ التعديل؟', 'تُعكس العملية القديمة وتبقى ظاهرة في السجل، وتُسجَّل الجديدة مكانها.', 'نعم، احفظ'],
    finish: async d => { const fn = mk(d), x = await act(() => { const o = S.tx.find(z => z.id === id); if (!editable(o)) throw new Error('عُدّلت هذه العملية أو عُكست من قبل'); L.undo(S, id, L.today() > o.date ? L.today() : o.date); const nid = fn(); S.x.audit.push({ t: Date.now(), action: 'edit', id, nid }); if (S.x.audit.length > 500) S.x.audit.shift(); return nid; }, 'عُدّلت العملية');
      if (x) { back(); return true; } return false; } }); }
// ---- 19: شاشة البداية ----
function startPanel() { const cur = (S.x.set.start === 'assets' ? 'accts' : S.x.set.start) || 'home'; // «الأصول» القديمة تُقرأ «أموالي»
  return sect('شاشة البداية', h('p', { class: 'mut' }, 'الشاشة التي يفتح عليها التطبيق.'), seg(TABS.filter(([k]) => fOn(k)).map(([k, t]) => [k, t]), cur, k => act(() => { S.x.set.start = k === 'home' ? undefined : k; if (!S.x.set.start) delete S.x.set.start; }, 'حُفظت شاشة البداية'))); }
// ===== f1-v4.10 (ب): قائمة الرغبات وقاعدة 24 ساعة، يوم الراتب، الفئة التلقائية من الملاحظة =====
// ---- قائمة الرغبات: تؤجّل الشراء يوماً، ثم تسأل «ما زلت تريده؟». ما تتراجع عنه يُجمع في «وفّرت بالتريث» ----
const WAIT_MS = 24 * 3600e3, wishes = () => (S.x.wish || []);
const wishReady = () => wishes().filter(w => !w.done && Date.now() - w.t >= WAIT_MS);
const wishSaved = () => wishes().filter(w => w.done === 'skip').reduce((a, w) => a + w.amount, 0);
const addWish = (name, amount, type) => act(() => { if (!String(name || '').trim()) throw new Error('اكتب اسم الشيء'); if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('اكتب مبلغاً موجباً');
  S.x.wish = wishes().concat([{ id: 'w' + Date.now().toString(36), name: String(name).trim(), amount, type: type || null, t: Date.now(), done: null, at: null }]); }, 'أُضيف إلى قائمة الرغبات. سأسألك بعد 24 ساعة');
const wishSet = (id, v) => act(() => { S.x.wish = wishes().map(w => w.id === id ? { ...w, done: v, at: L.today() } : w); }, v === 'skip' ? 'أحسنت: وفّرت بالتريث' : v === 'buy' ? 'سجّل المصروف الآن' : 'حُذف');
const leftTxt = ms => { const h2 = Math.ceil(ms / 3600e3); return h2 >= 1 ? 'يُسأل بعد ' + h2 + ' ساعة' : 'يُسأل بعد دقائق'; };
function wishBanner() { const r = wishReady(); if (!r.length) return null;
  return h('div', { class: 'ticker nudge', onclick: () => goFrom('more', 'wish') }, '🛍 مرّ يوم على «' + r[0].name + '» (' + money(r[0].amount) + '). ما زلت تريده؟' + (r.length > 1 ? ' و' + (r.length - 1) + ' غيره' : '') + ' ›'); }
MORE.push(['wish', 'قائمة الرغبات', () => { const W = wishes(), pend = W.filter(w => !w.done), ready = pend.filter(w => Date.now() - w.t >= WAIT_MS), wait = pend.filter(w => Date.now() - w.t < WAIT_MS), past = W.filter(w => w.done).slice(-10).reverse(), sv = wishSaved();
  const buy = w => { QX.amt = String(w.amount); QX.note = w.name; QX.picked = false; wishSet(w.id, 'buy').then(() => go('ops', null, { kind: 'expense' })); };
  const f = buildForm([{ k: 'name', l: 'ماذا تريد أن تشتري؟', t: 'text', req: true }, { k: 'amount', l: 'سعره (د.ع)', t: 'num', req: true }], v => addWish(v.name, L.parseAmount(v.amount, 0)), 'انتظر يوماً');
  return h('div', {}, sect('', h('div', { class: 'wsave' }, h('span', {}, '🧘 وفّرت بالتريث'), h('b', {}, money(sv))), h('p', { class: 'mut' }, 'قاعدة الـ24 ساعة: أغلب الرغبات تبرد خلال يوم. اكتب ما تريده، وسأسألك غداً إن كنت ما زلت تريده.')),
    ready.length ? sect('حان وقت القرار', ready.map(w => h('div', { class: 'wish rdy' }, row(w.name, money(w.amount)), h('p', { class: 'mut' }, 'ما زلت تريده بعد يوم كامل؟'),
      h('div', { class: 'quick' }, btn('نعم، سأشتريه', () => buy(w), 'mini'), btn('لا، تراجعت', () => wishSet(w.id, 'skip'), 'mini alt'))))) : null,
    wait.length ? sect('في الانتظار', wait.map(w => h('div', { class: 'wish' }, row(w.name, money(w.amount)), h('div', { class: 'r' }, h('small', { class: 'mut' }, '⏳ ' + leftTxt(WAIT_MS - (Date.now() - w.t))), btn('احذف', () => wishSet(w.id, 'del'), 'mini alt'))))) : null,
    !pend.length ? emptyState('🛍', 'لا رغبات منتظرة', 'قبل أي شراء غير ضروري أضفه هنا، أو اضغط «انتظر يوماً» في «قبل أن تصرف».') : null,
    sect('رغبة جديدة', f), past.length ? sect('القرارات السابقة', past.filter(w => w.done !== 'del').map(w => row(w.name + ' · ' + (w.done === 'skip' ? 'تراجعت ✓' : 'اشتريت'), money(w.amount), w.done === 'skip' ? 'okc' : ''))) : null); }]);
// ---- يوم الراتب: ادفع لنفسك أولاً ← أقساط الأهداف ← الفواتير الثابتة ← ورقة الراتب ----
function pyfDone() { const p = view.p; if (p.flow) go('more', 'payday', { salary: p.salary, acct: p.acct, date: p.date, step: 2 }); else go('home'); }
const pdSteps = n => h('div', { class: 'pdsteps' }, ['ادّخر', 'الأهداف', 'الفواتير', 'الخلاصة'].map((t, i) => h('span', { class: i + 1 < n ? 'done' : i + 1 === n ? 'on' : '' }, (i + 1 < n ? '✓ ' : (i + 1) + ' ') + t)));
function paydaySheet(sal, d) { const m = L.mkey(d), from = m + '-01', to = L.monthEnd(m), live = S.tx.filter(t => !t.voided && !t.reverses && t.date >= from && t.date <= to);
  const saved = live.filter(t => t.meta && t.meta.pyf).reduce((a, t) => a + postsOf(t.id).filter(p => p.iqd > 0).reduce((x, p) => x + p.iqd, 0), 0) + S.goals.filter(g => g.pyf && g.date >= from && g.date <= to).reduce((a, g) => a + g.amount, 0);
  const goals = S.goals.filter(g => !g.pyf && g.date && g.date >= from && g.date <= to).reduce((a, g) => a + g.amount, 0);
  const names = new Set(S.x.recur.filter(r => r.kind === 'expense').map(r => r.name)), bills = live.filter(t => t.type === 'expense' && names.has(t.note)).reduce((a, t) => a + postsOf(t.id).filter(p => S.acc[p.a].kind === 'expense').reduce((x, p) => x + p.iqd, 0), 0);
  const free = sal - saved - goals - bills, days = FD.daysLeft(L.today()); return { saved, goals, bills, free, days, perDay: free > 0 ? Math.floor(free / days) : 0 }; }
MORE.push(['payday', 'يوم الراتب', () => { const p = view.p, sal = p.salary, d = p.date || L.today(), step = p.step || 2, nx = n => go('more', 'payday', { ...p, step: n });
  if (!sal) return emptyState('💰', 'يوم الراتب', 'يبدأ تلقائياً بعد تسجيل راتبك.');
  if (step === 2) { const G = L.goalView(S).filter(g => !g.done && g.cur !== 'USD' && g.monthly > g.paidMonth), sel = {};
    return h('div', {}, pdSteps(2), sect('أقساط أهدافك هذا الشهر', G.length ? G.map(g => { const a = Math.max(0, g.monthly - g.paidMonth), cb = h('input', { type: 'checkbox', checked: true, class: 'pdc' }); sel[g.id] = [cb, a];
        return h('label', { class: 'pdrow' }, cb, h('span', {}, g.name + (g.id === S.x.set.savingsGoal ? ' (المدخرات)' : '')), h('b', {}, money(a))); }) : emptyState('🎯', 'لا أقساط مستحقة', 'أهدافك مغطاة هذا الشهر، أو لا توجد أهداف بالدينار.'),
      G.length ? btn('خصّص المحدد', () => { let n = 0; act(() => { Object.entries(sel).forEach(([id, [cb, a]]) => { if (cb.checked && a > 0) { L.goalMove(S, { id, amount: a, date: d }); n++; } }); return true; }, 'خُصّص لـ ' + Object.values(sel).filter(([cb]) => cb.checked).length + ' هدف').then(r => { if (r) nx(3); }); }, 'prim') : null,
      btn(G.length ? 'تخطَّ' : 'التالي', () => nx(3), 'alt'))); }
  if (step === 3) { const m = L.mkey(d), R = S.x.recur.filter(r => r.active && r.kind === 'expense' && r.last !== m), sel = {};
    return h('div', {}, pdSteps(3), sect('فواتيرك الثابتة هذا الشهر', R.length ? R.map(r => { const cb = h('input', { type: 'checkbox', checked: true, class: 'pdc' }); sel[r.id] = cb;
        return h('label', { class: 'pdrow' }, cb, h('span', {}, r.name + ' · يوم ' + r.day), h('b', {}, money(r.amount))); }) : emptyState('🧾', 'لا فواتير منتظرة', 'كل بنودك المتكررة مسجّلة لهذا الشهر.'),
      R.length ? h('p', { class: 'mut' }, 'سجّل ما دفعته فعلاً اليوم فقط؛ الباقي يبقى تذكيراً في موعده.') : null,
      R.length ? btn('سجّل المحدد كمدفوع', () => act(() => { R.forEach(r => { if (sel[r.id].checked) L.recurConfirm(S, { id: r.id, date: L.today() < d ? d : L.today(), amount: r.amount }); }); return true; }, 'سُجّلت الفواتير').then(r => { if (r) nx(4); }), 'prim') : null,
      btn(R.length ? 'تخطَّ' : 'التالي', () => nx(4), 'alt'))); }
  const x = paydaySheet(sal, d), parts = [['ادّخرت', x.saved, 'var(--ok)'], ['أهداف', x.goals, 'var(--acc)'], ['فواتير', x.bills, 'var(--wait)'], ['حرّ للصرف', Math.max(0, x.free), 'var(--mute)']];
  return h('div', {}, pdSteps(5), sect('', h('div', { class: 'pdsheet' }, h('small', {}, 'ورقة الراتب · ' + nWhen(d)), h('b', {}, money(sal)),
      h('div', { class: 'pdbar' }, parts.map(([, v, c]) => h('i', { style: 'width:' + (sal > 0 ? Math.max(0, v) / sal * 100 : 0).toFixed(1) + '%;background:' + c }))),
      parts.map(([t, v, c]) => row(h('span', {}, h('i', { class: 'dotc', style: 'background:' + c }), t), money(v) + (sal > 0 ? ' · ' + Math.round(v / sal * 100) + '%' : ''))),
      x.free < 0 ? h('p', { class: 'badc' }, 'ما خصّصته أكبر من الراتب بـ ' + money(-x.free) + ': الفرق خرج من رصيدك السابق.') : h('p', { class: 'okc' }, 'الحرّ للصرف ' + money(x.free) + ' ≈ ' + money(x.perDay) + ' يومياً حتى آخر الشهر.'))),
    h('p', { class: 'mut' }, 'كل دينار من راتبك صار له مكان. التحويلات والتخصيصات مسجّلة في التطبيق فقط؛ انقل المال الحقيقي بنفسك.'), btn('إلى الرئيسية', () => go('home'), 'prim')); }]);
// ---- الفئة التلقائية من الملاحظة: من سجلّك أولاً (الأكثر تكراراً لهذه الكلمة)، ثم قاموس كلمات عراقية شائعة ----
const CAT_WORDS = { c_food: ['صمون', 'خبز', 'مطعم', 'غداء', 'عشاء', 'فطور', 'سوق', 'خضرة', 'فواكه', 'لحم', 'دجاج', 'مسواك', 'كص', 'فلافل', 'بيتزا', 'برغر', 'أكل', 'اكل'], c_trans: ['تكسي', 'تاكسي', 'بنزين', 'وقود', 'كروة', 'باص', 'كيا', 'تصليح', 'غسيل سيارة', 'كراج', 'اوبر', 'كريم'],
  c_comm: ['كارت', 'رصيد', 'انترنت', 'إنترنت', 'اشتراك', 'زين', 'آسيا', 'اسيا', 'كورك'], c_bills: ['كهرباء', 'مولدة', 'ماء', 'غاز', 'قنينة', 'نفط', 'ايجار', 'إيجار'], c_health: ['دواء', 'صيدلية', 'طبيب', 'دكتور', 'تحليل', 'مستشفى', 'عيادة', 'أشعة', 'اسنان'],
  c_cloth: ['ملابس', 'حذاء', 'قميص', 'بنطرون', 'جاكيت', 'دشداشة'], c_gift: ['هدية', 'عرس', 'عيدية', 'تعزية', 'مناسبة', 'نقوط'], c_edu: ['كتاب', 'دورة', 'كورس', 'قرطاسية', 'مدرسة', 'جامعة'], c_ent: ['قهوة', 'كافيه', 'سينما', 'نزهة', 'ألعاب', 'العاب', 'شيشة', 'نركيلة'], c_home: ['أثاث', 'اثاث', 'منظفات', 'أدوات', 'تصليح بيت'] };
const ntext = s => String(s || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
function guessCat(note) { const n = ntext(note); if (n.length < 2) return null; const c = {}; expTx(365).forEach(x => { const xn = ntext(x.note); if (xn && (xn === n || (n.length >= 3 && xn.startsWith(n)))) c[x.cat] = (c[x.cat] || 0) + 1; });
  const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (best) return { cat: best[0], from: 'h' };
  for (const [cat, ws] of Object.entries(CAT_WORDS)) if (S.acc[cat] && ws.some(w => n.includes(ntext(w)))) return { cat, from: 'w' }; return null; }
// ===== f1-v4.10 (ج): مواسم العراق، بطاقة الشهر، الإنجازات، الحركة الموحّدة =====
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const REDUCED = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
// ---- 4: الموسم القادم ----
function seasonCard() { let X; try { X = FD.seasons(S); } catch (e) { return null; } const x = X.find(e => LS.get('flousi-season-' + e.id) !== 'off'); if (!x) return null;
  const has = S.x.goalsDef.some(g => g.name === x.n + ' ' + x.d.slice(0, 4));
  const el = sect('', h('div', { class: 'seah' }, h('span', { class: 'seai' }, x.ic), h('div', {}, h('b', {}, x.n + ' بعد ' + x.days + ' يوماً'), h('small', {}, nWhen(x.d) + (x.k === 's' ? ' تقريباً' : ' (تقريباً، حسب رؤية الهلال)')))),
    x.last ? row('في ' + x.n + ' الماضي صرفت', money(x.last.v) + (x.last.extra ? ' (+' + L.fmt(x.last.extra) + ' فوق عادتك)' : '')) : row('تقدير مصروفه الإضافي', money(x.est)),
    h('p', { class: 'okc' }, 'جنّب ' + money(x.weekly) + ' أسبوعياً من الآن، فيأتي ' + x.n + ' ومصروفه جاهز ولا يمسّ شهرك.'),
    h('div', { class: 'quick' }, has ? btn('هدفه موجود', () => go('more', 'goals'), 'mini alt') : btn('اجعله هدفاً', () => act(() => { const id = L.goalNew(S, { name: x.n + ' ' + x.d.slice(0, 4), cur: 'IQD', target: Math.ceil(x.est / 1000) * 1000, targetDate: x.d, priority: 2, kind: 'short' }); return id; }, 'أُضيف هدف «' + x.n + '»').then(r => { if (r) go('more', 'goals'); }), 'mini'),
      btn('إخفاء', () => { LS.set('flousi-season-' + x.id, 'off'); render(); }, 'mini alt')));
  el.classList.add('season'); return el; }
// ---- 5: بطاقة الشهر ----
const MNAMES = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'], mName = k => MNAMES[+k.slice(5) - 1] + ' ' + k.slice(0, 4);
function wrapBanner() { if (!S.x.openDate || +L.today().slice(8) > 7) return null; const k = L.prevMonth(L.mkey(L.today())); if (L.monthEnd(k) < S.x.openDate || LS.get('flousi-wrap-' + k)) return null;
  return h('div', { class: 'ticker nudge wrapb', onclick: () => go('insights', 'wrap', { k }) }, '🎴 بطاقة شهرك (' + mName(k) + ') جاهزة ›'); }
function wrapScreen(k0) { const ks = monthsList().filter(k => k < L.mkey(L.today()) && L.monthEnd(k) >= S.x.openDate), k = k0 && ks.includes(k0) ? k0 : ks[0], back = backBtn(() => go('insights'));
  if (!k) return h('div', {}, back, h('h1', {}, 'بطاقة الشهر'), emptyState('🎴', 'لا شهر مكتمل بعد', 'تظهر بطاقة شهرك في أول الشهر القادم.'));
  LS.set('flousi-wrap-' + k, '1'); const c = FD.monthCard(S, k), rate = c.rate;
  const card = h('div', { class: 'wrapc' }, h('small', {}, 'شهرك في فلوسي'), h('h2', {}, mName(k)),
    h('div', { class: 'wrbig' }, rate == null ? '—' : (rate >= 0 ? 'ادّخرت ' : 'عجز ') + Math.abs(rate) + '%'), h('p', {}, rate == null ? 'لا دخل مسجّل في هذا الشهر.' : rate >= 20 ? 'شهر من شهور بناة الثروة 💎' : rate >= 10 ? 'شهر متوازن 👍' : rate >= 0 ? 'شهر ضيّق: الشهر القادم أفضل' : 'صرفت أكثر من دخلك'),
    h('div', { class: 'wgrid' }, h('div', {}, h('small', {}, 'الدخل'), h('b', {}, pShortI(c.income))), h('div', {}, h('small', {}, 'المصروف'), h('b', {}, pShortI(c.expense))), h('div', {}, h('small', {}, 'الوفر'), h('b', {}, pShortI(c.savings))),
      c.top ? h('div', {}, h('small', {}, 'أكبر فئة'), h('b', {}, c.top.n + ' ' + c.top.p + '%')) : null, c.bigDay ? h('div', {}, h('small', {}, 'أغلى يوم'), h('b', {}, nWhen(c.bigDay.d))) : null, h('div', {}, h('small', {}, 'أيام بلا صرف'), h('b', {}, c.calm + ' من ' + c.days))),
    c.diff != null ? h('p', { class: 'wcmp' }, 'مصروفك ' + (c.diff > 0 ? 'أعلى' : c.diff < 0 ? 'أقل' : 'مثل') + ' الشهر الماضي' + (c.diff ? ' بـ ' + Math.abs(c.diff) + '%' : '') + (c.diff < 0 ? ' 👏' : '')) : null, h('small', { class: 'wft' }, 'فلوسي · سجّلت في ' + c.logged + ' يوماً'));
  return h('div', {}, back, h('h1', {}, 'بطاقة الشهر'), ks.length > 1 ? h('label', { class: 'f' }, h('span', {}, 'الشهر'), h('select', { onchange: e => go('insights', 'wrap', { k: e.target.value }) }, ks.map(m => h('option', { value: m, selected: m === k }, mName(m))))) : null,
    card, btn('📷 احفظها صورة', () => wrapImage(c), 'prim'), h('p', { class: 'mut' }, 'تُحفظ في هاتفك أو تشاركها من ورقة المشاركة. لا تُرسل إلى أي مكان.')); }
const pShortI = n => { const a = Math.abs(n), t = x => String(+x); return (n < 0 ? '−' : '') + (a >= 1e6 ? t((a / 1e6).toFixed(1)) + ' مليون' : Math.round(a / 1e3) + ' ألف'); };
async function wrapImage(c) { try { const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), sk = FTheme.SKINS[FTheme.pick(FTheme.cfg())], dark = FTheme.resolve(FTheme.get()) === 'dark', P = sk[dark ? 'D' : 'L'];
    const m = P[1].match(/#[0-9a-fA-F]{6}/g), cols = m && m.length >= 2 ? m : ['#10202A', '#1D4A40'], gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1] || cols[0]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const ink = '#FFF8E6', acc = '#F0D78C', T = (t, y, sz, col, w) => { g.font = (w || 700) + ' ' + sz + 'px "Geeza Pro","SF Arabic",system-ui,sans-serif'; g.fillStyle = col || ink; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(t, W / 2, y); };
    g.globalAlpha = .12; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * .85, H * .12, 120 + i * 60, 0, 7); g.strokeStyle = acc; g.lineWidth = 3; g.stroke(); } g.globalAlpha = 1;
    T('شهرك في فلوسي', 150, 44, acc); T(mName(c.k), 240, 72); T(c.rate == null ? '—' : (c.rate >= 0 ? 'ادّخرت ' : 'عجز ') + Math.abs(c.rate) + '%', 440, 150, acc, 800);
    T(c.rate == null ? '' : c.rate >= 20 ? 'شهر من شهور بناة الثروة' : c.rate >= 10 ? 'شهر متوازن' : c.rate >= 0 ? 'شهر ضيّق' : 'صرفت أكثر من دخلك', 530, 44, ink, 600);
    const cells = [['الدخل', pShortI(c.income)], ['المصروف', pShortI(c.expense)], ['الوفر', pShortI(c.savings)], ['أكبر فئة', c.top ? c.top.n + ' ' + c.top.p + '%' : '—'], ['أغلى يوم', c.bigDay ? nWhen(c.bigDay.d) : '—'], ['أيام بلا صرف', c.calm + ' من ' + c.days]];
    cells.forEach(([a, b], i) => { const x = i % 2 ? W * .27 : W * .73, y = 680 + Math.floor(i / 2) * 170; g.globalAlpha = .14; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x - 230, y - 80, 460, 140, 30) : g.rect(x - 230, y - 80, 460, 140); g.fill(); g.globalAlpha = 1;
      g.textAlign = 'center'; g.direction = 'rtl'; g.font = '600 34px "Geeza Pro",system-ui'; g.fillStyle = acc; g.fillText(a, x, y - 20); g.font = '800 46px "Geeza Pro",system-ui'; g.fillStyle = ink; g.fillText(b, x, y + 38); });
    if (c.diff != null) T('مصروفك ' + (c.diff > 0 ? 'أعلى' : c.diff < 0 ? 'أقل' : 'مثل') + ' الشهر الماضي' + (c.diff ? ' بـ ' + Math.abs(c.diff) + '%' : ''), 1210, 40, ink, 600); T('فلوسي', 1300, 34, acc);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')); await shareFile(new File([blob], 'flousi-' + c.k + '.png', { type: 'image/png' })); } catch (e) { toast('تعذّر إنشاء الصورة: ' + (e.message || e), true); } }
// ---- 6: الإنجازات (تُحسب من بياناتك؛ تاريخ أول ظهور يُحفظ على هذا الجهاز) ----
const BKEY = 'flousi-badges';
const streak = () => { const ds = new Set(S.tx.filter(t => !t.voided && !t.reverses && !['opening', 'opening_fix'].includes(t.type)).map(t => t.date)); let d = L.today(); if (!ds.has(d)) d = L.iso(new Date(Date.parse(d) - 864e5)); let n = 0; while (ds.has(d)) { n++; d = L.iso(new Date(Date.parse(d) - 864e5)); } return n; };
const BADGES = [['first', '✍', 'البداية', 'سجّلت أول مصروف', () => S.tx.some(t => t.type === 'expense' && !t.voided)], ['streak7', '🔥', '7 أيام متتالية', 'سجّلت شيئاً كل يوم أسبوعاً كاملاً', () => streak() >= 7], ['streak30', '🔥', 'شهر بلا انقطاع', 'سجّلت كل يوم 30 يوماً', () => streak() >= 30],
  ['nw10', '🎯', 'أول 10 ملايين', 'صافي ثروتك تجاوز 10 ملايين', () => L.panel(S).nw >= 1e7], ['nw50', '🌴', '50 مليوناً', 'صافي ثروتك تجاوز 50 مليوناً', () => L.panel(S).nw >= 5e7], ['nw100', '🏆', '100 مليون', 'صافي ثروتك تجاوز 100 مليون', () => L.panel(S).nw >= 1e8],
  ['shield', '🛡', 'درع الطوارئ', 'مدخراتك تكفي 6 أشهر من مصروفك', () => { const ms = FM.months(S, 4).slice(0, -1).filter(m => m.expense > 0), avg = ms.length ? ms.reduce((a, m) => a + m.expense, 0) / ms.length : 0, sv = FM.savings(S); return avg > 0 && (sv ? sv.amount : E.snap(S).liq) >= avg * 6; }],
  ['saver20', '💎', 'بانٍ للثروة', 'ادّخرت 20% فأكثر في شهر كامل', () => FM.months(S, 13).slice(0, -1).some(m => m.rate != null && m.rate >= 20)],
  ['pyf3', '🚿', 'ادفع لنفسك 3 أشهر', 'ادّخرت أولاً يوم الراتب 3 أشهر متتالية', () => { const ms = new Set(S.tx.filter(t => t.meta && t.meta.pyf && !t.voided).map(t => t.date.slice(0, 7)).concat(S.goals.filter(g => g.pyf && g.date).map(g => g.date.slice(0, 7)))); let k = L.mkey(L.today()), n = 0, best = 0; for (let i = 0; i < 24; i++, k = L.prevMonth(k)) { if (ms.has(k)) { n++; best = Math.max(best, n); } else n = 0; } return best >= 3; }],
  ['budget', '✅', 'شهر داخل الحدود', 'شهر كامل لم تتجاوز فيه أي حد', () => { let k = L.prevMonth(L.mkey(L.today())); for (let i = 0; i < 6 && L.monthEnd(k) >= S.x.openDate; i++, k = L.prevMonth(k)) { const b = L.budget(S, L.monthEnd(k)); if (b.some(x => x.limit > 0) && !b.some(x => x.over)) return true; } return false; }],
  ['debtfree', '🕊', 'بلا ديون', 'سددت كل ما عليك', () => { const D = L.debts(S).filter(d => d.dir === 'borrowed'); return D.length > 0 && D.every(d => d.settled); }], ['wish', '🧘', 'قاومت رغبة', 'تراجعت عن شراء بعد يوم من التفكير', () => wishSaved() > 0],
  ['recon', '🧮', 'حساباتي مضبوطة', 'أجريت المطابقة الشهرية', () => Object.keys(S.x.reconDone || {}).length > 0]];
const badgeState = memo('badges', S0 => { const r = {}; BADGES.forEach(([id, , , , f]) => { try { r[id] = !!f(); } catch (e) { r[id] = false; } }); return r; });
let BCHK = -1; // يُفحص فقط ما لم يُحقَّق بعد، وبعد الرسم (لا يؤخّر الشاشة)، ومرة لكل تعديل
function badgeCheck() { if (!S || !S.x.openDate || BCHK === DGEN) return; BCHK = DGEN; const g = DGEN;
  setTimeout(() => { if (g !== DGEN || !S) return; let st = {}; try { st = JSON.parse(LS.get(BKEY) || '{}') || {}; } catch (e) {}
    const fresh = BADGES.filter(([id, , , , f]) => { if (st[id]) return false; try { return !!f(); } catch (e) { return false; } }); if (!fresh.length) return;
    fresh.forEach(b => { st[b[0]] = L.today(); }); LS.set(BKEY, JSON.stringify(st)); const b = fresh[fresh.length - 1]; toast('🏅 إنجاز جديد: ' + b[1] + ' ' + b[2]); }, 700); }
const badgeOn = () => { let st = {}; try { st = JSON.parse(LS.get(BKEY) || '{}') || {}; } catch (e) {} const now = badgeState(S), r = {}; BADGES.forEach(([id]) => { r[id] = !!(st[id] || now[id]); }); return { on: r, st }; };
MORE.push(['badges', 'إنجازاتي', () => { const { on: now, st } = badgeOn(); const n = BADGES.filter(b => now[b[0]]).length;
  return h('div', {}, h('p', { class: 'mut' }, n + ' من ' + BADGES.length + ' · تُحسب من بياناتك، وتظهر مرة واحدة عند تحقيقها.' + (streak() ? ' سلسلة التسجيل الحالية: ' + streak() + ' يوماً 🔥' : '')),
    h('div', { class: 'bgrid' }, BADGES.map(([id, ic, t, d]) => h('div', { class: 'badge' + (now[id] ? ' on' : '') }, h('span', { class: 'bic' }, now[id] ? ic : '🔒'), h('b', {}, t), h('small', {}, now[id] ? (st[id] ? 'منذ ' + nWhen(st[id]) : 'تحقق') : d))))); }]);
// ---- 8: حركة موحّدة: الأرقام الكبيرة تعدّ صعوداً من آخر قيمة رأيتها، وتتوقف مع «تقليل الحركة» أو إخفاء الثروة ----
const LASTN = new Map();
function animNum(el, v, key, fmt) { const from = LASTN.has(key) ? LASTN.get(key) : v; LASTN.set(key, v); if (from === v || REDUCED() || privOn()) { el.textContent = fmt(v); return el; } el.textContent = fmt(from); el.dataset.v = from; requestAnimationFrame(() => countTo(el, v, fmt)); return el; }
// ===== f1-v4.16 (المرحلة 4): إدارة الفئات (17)، التصفير مع نسخة كاملة قبله، وسجل التعديلات (18) =====
// الفئة حساب مصروف عبر E.addAcc نفسه (كما في التهيئة). الإخفاء لا يحذف شيئاً: العمليات السابقة تبقى بفئتها.
const auditAdd = (action, o) => { S.x.audit.push({ t: Date.now(), action, ...o }); if (S.x.audit.length > 500) S.x.audit.shift(); };
const CGROUPS = Object.keys(L.GROUPS);
function catCheck(name, except) { const n = String(name || '').trim(); if (!n) throw new Error('اكتب اسم الفئة'); if (n.length > 30) throw new Error('الاسم طويل (30 حرفاً كحد أقصى)');
  if (catList(true).some(c => c[0] !== except && c[1].trim() === n)) throw new Error('توجد فئة بهذا الاسم'); return n; }
MORE.push(['cats', 'الفئات', () => { const all = catList(true), used = {}; S.post.forEach(p => { if (S.acc[p.a] && S.acc[p.a].kind === 'expense') used[p.a] = (used[p.a] || 0) + 1; });
  const name = h('input', { placeholder: 'اسم الفئة الجديدة (مثل: السيارة)', maxlength: '30' }), grp = h('select', {}, CGROUPS.map(g => h('option', { value: g, selected: g === 'أخرى' }, g)));
  const add = () => act(() => { const n = catCheck(name.value); let i = 1; while (S.acc['cu' + i]) i++; const id = 'cu' + i; E.addAcc(S, id, 'expense'); S.acc[id].name = n; S.acc[id].group = grp.value; auditAdd('cat_add', { id, n }); return id; }, 'أُضيفت الفئة');
  const ren = id => { const v = prompt('الاسم الجديد للفئة «' + S.acc[id].name + '»', S.acc[id].name); if (v == null) return; act(() => { const o = S.acc[id].name, n = catCheck(v, id); S.acc[id].name = n; auditAdd('cat_ren', { id, o, n }); }, 'تغيّر الاسم'); };
  const tog = id => act(() => { const a = S.acc[id]; if (!a.hideCat && catList().length <= 1) throw new Error('يجب أن تبقى فئة واحدة ظاهرة على الأقل'); a.hideCat = !a.hideCat; if (!a.hideCat) delete a.hideCat; auditAdd(a.hideCat ? 'cat_hide' : 'cat_show', { id, n: a.name }); }, S.acc[id].hideCat ? 'ظهرت الفئة' : 'أُخفيت الفئة');
  return h('div', {}, h('p', { class: 'mut' }, 'أضف فئة، أو غيّر اسمها، أو أخفِ فئة لا تستعملها. الإخفاء لا يحذف شيئاً: عملياتك السابقة تبقى بفئتها في السجل والتقارير.'),
    sect('فئة جديدة', name, h('label', { class: 'f' }, h('span', {}, 'المجموعة (لحدود الصرف)'), grp), btn('أضف', add, 'prim')),
    sect('فئاتك (' + all.filter(c => !S.acc[c[0]].hideCat).length + ' ظاهرة)', all.map(([id, n, g]) => { const hid = !!S.acc[id].hideCat; return h('div', { class: 'tx catrow' + (hid ? ' void' : ''), 'data-catid': id },
      catIco(n), h('div', { class: 'cn' }, h('b', {}, n), h('small', { class: 'mut' }, [g !== n ? g : null, used[id] ? used[id] + ' عملية' : 'لم تُستعمل', hid ? 'مخفية' : null].filter(Boolean).join(' · '))),
      h('div', { class: 'cb' }, btn('غيّر الاسم', () => ren(id), 'alt mini'), btn(hid ? 'أظهِر' : 'أخفِ', () => tog(id), 'alt mini'))); }))); }]);
// التصفير: (1) التحليلات فقط، أو (2) كل شيء (الأرقام والسجل والتحليلات). قبله نسخة كاملة إلزامية، وبعده لقطة 30 يوماً للتراجع (آلية الاستعادة نفسها)
const RESET_LS = ['flousi-badges', 'flousi-adv', 'flousi-wpin', 'flousi-recon-later', 'flousi-ac', 'flousi-advstamp'], resetLsClear = () => { try { Object.keys(localStorage).filter(k => RESET_LS.includes(k) || /^flousi-(wrap|season)-/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {} };
const RESET = { bak: 0 };
// حذف السجل: تُحذف العمليات القديمة وتُستبدل بعملية افتتاحية واحدة تحمل أرصدتك الحالية كما هي. تبقى قطع الذهب والجمعيات بعملياتها (لحساب أرباحها)، والتحليلات المحفوظة والأهداف والحسابات.
// تُجرَّب على نسخة، ولا يُحفظ شيء إلا إذا تطابقت الأرصدة وصافي الثروة تماماً قبل وبعد.
function compactLog() {
  const cp = o => JSON.parse(JSON.stringify(o)), d0 = FStore.dump(S), C = FStore.build(cp(d0.tx), { state: cp(d0.state), sec: S.sec });
  if (!C.x.openDate) throw new Error('لا يوجد سجل لحذفه');
  L.snapMonths(C); const bal = X => Object.fromEntries(Object.keys(X.acc).map(id => [id, E.bal(X, id)])), nw = X => L.nwv(X, E.snap(X)), b0 = bal(C), nw0 = nw(C), n0 = C.tx.length;
  const actv = new Set(C.tx.filter(t => !t.voided && !t.reverses).map(t => t.id)), keepIds = new Set(C.tx.filter(t => actv.has(t.id) && (t.meta && (t.meta.piece || t.meta.jam || t.meta.inst || t.meta.asset) || C.post.some(p => p.tx === t.id && p.piece))).map(t => t.id));
  const net = {}; C.post.filter(p => actv.has(p.tx) && !keepIds.has(p.tx)).forEach(p => { const a = C.acc[p.a]; if (!(a.kind === 'asset' || a.kind === 'liab')) return; const z = net[p.a] || (net[p.a] = { n: 0, iqd: 0 }); z.n += p.n; z.iqd += p.iqd; });
  const DV = E.derive({ acc: C.acc, tx: C.tx.filter(t => !keepIds.has(t.id)), post: C.post.filter(p => !keepIds.has(p.tx)) }).usd, nwc0 = E.snap(C).nwc; // f1-v4.16: كلفة الدولار المحمولة
  for (const id in net) if (C.acc[id].cur === 'USD' && net[id].n !== 0) { const w = DV[id]; if (!w || BigInt(Math.abs(net[id].n)) !== w.B) throw new Error('رصيد دولار غير متسق'); net[id].iqd = (C.acc[id].kind === 'liab' ? -1 : 1) * Number(w.C); }
  const od = new Date(C.x.openDate + 'T00:00:00Z'); od.setUTCDate(od.getUTCDate() - 1); const date = od.toISOString().slice(0, 10), ps = []; let sum = 0;
  for (const id in net) { const z = net[id], a = C.acc[id]; if (a.cur === 'USD') { if (z.n === 0) continue; if (a.kind === 'liab' ? (z.n > 0 || z.iqd >= 0) : (z.n < 0 || z.iqd <= 0)) throw new Error('رصيد دولار غير متسق'); ps.push({ tx: 1, date, a: id, n: z.n, rate: Math.round(z.iqd * 1e6 / z.n), iqd: z.iqd, piece: null }); sum += z.iqd; } else { if (z.n === 0) continue; ps.push({ tx: 1, date, a: id, n: z.n, rate: null, iqd: z.iqd, piece: null }); sum += z.iqd; } }
  const kept = C.tx.filter(t => keepIds.has(t.id)), idMap = new Map(kept.map((t, i) => [t.id, i + 2])), kp = C.post.filter(p => keepIds.has(p.tx)).map(p => ({ ...p, tx: idMap.get(p.tx) }));
  if (sum !== 0) ps.push({ tx: 1, date, a: 'eq_open', n: -sum, rate: null, iqd: -sum, piece: null });
  C.tx = [{ id: 1, date, type: 'opening', note: 'رصيد افتتاحي بعد حذف السجل', voided: false, reverses: null, meta: null }, ...kept.map(t => ({ ...t, id: idMap.get(t.id) }))]; C.post = [...ps, ...kp];
  for (const k in C.x.snaps) delete C.x.snaps[k].stale; E.derive(C);
  const b1 = bal(C); for (const id in b0) if (b0[id] !== b1[id] && ['asset', 'liab'].includes(C.acc[id].kind)) throw new Error('الأرصدة لم تتطابق، لم يتغير شيء');
  if (nw(C) !== nw0 || E.snap(C).nwc !== nwc0) throw new Error('صافي الثروة لم يتطابق، لم يتغير شيء');
  C.x.audit = [...(C.x.audit || []), { t: Date.now(), action: 'reset_log', n: n0 }].slice(-500); return { C, removed: n0 - C.tx.length };
}
const RESET_INFO = {
  ana: { t: 'حذف التحليلات', del: ['لقطات الأشهر وبطاقات «حصاد الشهر» والإنجازات والنصائح التي أخفيتها'], keep: ['كل عملياتك وأرصدتك وحساباتك وأهدافك'], note: 'تُحسب التحليلات من جديد من عملياتك تلقائياً.' },
  log: { t: 'حذف السجل', del: ['تاريخ العمليات القديمة (كل مصروف ودخل وتحويل)', 'مصروفات ودخل الشهر الحالي في التقارير'], keep: ['أرصدتك الحالية بالضبط وصافي ثروتك (يُتحقق منها قبل الحفظ)', 'التحليلات المحفوظة', 'الحسابات والأهداف والفئات وقطع الذهب والجمعيات والأقساط ودفعاتها'], note: 'تُستبدل العمليات القديمة بعملية افتتاحية واحدة. لن تستطيع رؤية تفاصيلها بعد الآن، لكن النسخة الاحتياطية تُرجعها.' },
  num: { t: 'تصفير الأرقام', del: ['كل الأرصدة والعمليات والذهب والديون والجمعيات', 'المبالغ المحجوزة للأهداف'], keep: ['أسماء حساباتك وأنواعها (الفيزا والنقد وغيرها)', 'الأهداف التي أضفتها بأهدافها ومواعيدها', 'بطاقات الدخل الثابت والأقساط', 'الفئات والإعدادات والأسعار'], note: 'يُفتح الرصيد الافتتاحي من جديد بنفس حساباتك، فتكتب أرقامك الجديدة فقط.' },
  all: { t: 'البدء من جديد', del: ['كل شيء: الحسابات والعمليات والأهداف والذهب والديون والتحليلات والسجل'], keep: ['حسابك والنسخ الاحتياطية خارج التطبيق', 'إعداداتك (اختياري)'], note: 'يعود التطبيق كأنك فتحته أول مرة.' }
};
MORE.push(['reset', 'التصفير', () => { const k = view.p.k || 'ana', keep = view.p.keep !== false, bakOk = S.x.backup && S.x.backup.t >= RESET.bak && RESET.bak > 0, I = RESET_INFO[k];
  const word = h('input', { placeholder: 'اكتب: صفّر', autocomplete: 'off', 'aria-label': 'كلمة التأكيد' });
  const info = () => cPanel('rinfo', [h('h2', {}, I.t), h('b', {}, 'يُحذف'), h('ul', {}, I.del.map(x => h('li', {}, x))), h('b', {}, 'يبقى'), h('ul', {}, I.keep.map(x => h('li', {}, x))), h('p', { class: 'mut' }, I.note + ' قبل أي حذف تُؤخذ نسخة كاملة، وتبقى لقطة منها 30 يوماً للتراجع.')]);
  const run = async () => { if (L.norm(word.value).trim().replace(/[ً-ْ]/g, '') !== 'صفر') return toast('اكتب كلمة «صفّر» للتأكيد', true); if (!bakOk) return toast('خذ نسخة كاملة أولاً (الخطوة 1)', true);
    const cp = o => JSON.parse(JSON.stringify(o)), commit = async (fresh, msg) => { await FStore.replaceAll(BE, FStore.dump(fresh), { sec: S.sec, prerestore: { t: Date.now(), dump: FStore.dump(S) } }); resetLsClear(); toast(msg + ' يُعاد التشغيل…'); setTimeout(() => location.reload(), 700); };
    try {
      if (k === 'ana') { const r = await act(() => { S.x.snaps = {}; auditAdd('reset_ana', {}); return true; }, 'صُفّرت التحليلات'); if (r) { resetLsClear(); go('home'); } return; }
      if (k === 'log') { const { C } = compactLog(); await commit(C, 'حُذف السجل.'); return; }
      const fresh = FStore.build([], {});
      if (k === 'num') { Object.values(S.acc).forEach(a => { if (!a.debt) fresh.acc[a.id] = cp(a); });
        fresh.rate = S.rate; fresh.price = cp(S.price); ['set', 'limits', 'goalsDef', 'rates', 'prices', 'seq', 'recur', 'incs', 'insts', 'consults', 'v5'].forEach(f => { if (S.x[f] !== undefined) fresh.x[f] = cp(S.x[f]); });
        const k0 = L.mkey(L.today()), pm = L.prevMonth(k0); // f1-v5: بطاقات الدخل والأقساط تبقى بأسمائها وتبدأ من هذا الشهر بلا متأخرات
        fresh.x.goalsDef.forEach(g => { g.skipped = 0; if (g.t === 'gold') { g.buys = []; g.start = k0; } }); fresh.x.incs.forEach(i => { i.last = null; i.hist = []; });
        fresh.x.insts.forEach(q => { q.pre = []; for (let m = L.mkey(q.start), i = 0; m <= pm && i < 600; i++, m = FPL.mAdd(m, 1)) q.pre.push(m); }); fresh.x.round = null; fresh.x.closed = {}; fresh.x.audit = [...cp(S.x.audit), { t: Date.now(), action: 'reset_num', n: S.tx.length }].slice(-500); await commit(fresh, 'صُفّرت الأرقام.'); return; }
      if (keep) { fresh.x.set = cp(S.x.set); fresh.x.limits = cp(S.x.limits); }
      fresh.x.audit = [{ t: Date.now(), action: 'reset_all', n: S.tx.length }]; await commit(fresh, 'صُفّر كل شيء.'); }
    catch (e) { toast('تعذّر التصفير: ' + (e.message || e) + ' — لم يتغير شيء', true); } };
  return h('div', {}, h('p', { class: 'mut' }, 'لا يحدث أي حذف إلا بعد نسخة كاملة لكل بياناتك، وتبقى لقطة منها 30 يوماً يمكنك التراجع إليها من «النسخ الاحتياطي».'),
    sect('1. خذ نسخة كاملة الآن', h('p', { class: 'mut' }, 'كل العمليات والحسابات والأهداف والذهب والإعدادات، مشفّرة بمفتاحك.'), bakOk ? h('p', { class: 'okc' }, '✓ أُخذت النسخة') : null,
      btn(bakOk ? 'خذ نسخة أخرى' : 'احفظ النسخة', async () => { if (!RESET.bak) RESET.bak = Date.now() - 1; await oneTapBackup(); render(); }, bakOk ? 'alt' : ''), btn('أرسلها إلى بوت تيليجرام', async () => { if (!RESET.bak) RESET.bak = Date.now() - 1; if (await tgSend(false)) render(); }, 'alt mini')),
    sect('2. ماذا تريد أن تفعل؟', seg([['ana', 'حذف التحليلات'], ['log', 'حذف السجل'], ['num', 'تصفير الأرقام'], ['all', 'البدء من جديد']], k, v => go('more', 'reset', { ...view.p, k: v })),
      h('div', { class: 'rinfo' }, h('b', {}, 'يُحذف: '), h('span', {}, I.del.join('، ')), h('br'), h('b', {}, 'يبقى: '), h('span', {}, I.keep.join('، ')), h('button', { type: 'button', class: 'ib hint', 'aria-label': 'شرح ما سيحدث', onclick: info }, '!')),
      k === 'all' ? h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: keep, onchange: e => go('more', 'reset', { ...view.p, keep: e.target.checked }) }), ' أبقِ إعداداتي (الحدود، ادفع لنفسك أولاً، الأقسام، الخصوصية)') : null),
    sect('3. التأكيد', h('p', { class: 'mut' }, 'اكتب «صفّر» ثم اضغط الزر.'), word, h('button', { class: 'prim badbtn', disabled: !bakOk, onclick: run }, I.t),
      !bakOk ? h('p', { class: 'mut' }, 'الزر يعمل بعد أخذ النسخة في الخطوة 1.') : null)); }]);
