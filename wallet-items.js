'use strict';
// ===== f1-v5: صفحات «أموالي» الفرعية — كلها بخطوات (ثلاث كحد أقصى)، لا استمارات طويلة =====
// الحساب الجديد · القطعة (شراء، كانت عندي، بيع) · الأصل الآخر (إضافة، بيع) · بطاقة جديدة · الديون (الأشخاص، دين جديد، سداد)
// الالتزامات: الجمعية (إنشاء، صفحتها، تعديل) · الأقساط · الادخار وأهدافه (مفتوح، بمبلغ وتاريخ، ذهب دوري)
const WSUB = {};
const decIn = (val, dec, ph, on) => h('input', { inputmode: 'decimal', placeholder: ph || '0', value: val || '', autocomplete: 'off', class: 'amtin', oninput: e => { let v = L.norm(e.target.value).replace(/[^\d.]/g, ''); const i = v.indexOf('.'); if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/\./g, '').slice(0, dec); e.target.value = v; on(v); } });
const stepper = (v, min, max, on) => h('div', { class: 'stepper noswipe' }, btn('−', () => on(Math.max(min, v - 1)), 'alt'), h('b', {}, String(v)), btn('+', () => on(Math.min(max, v + 1)), 'alt'));
const backTo = (...a) => backBtn(() => go(...a));
const iqLiq = () => liqOpts('IQD');
const firstLiq = (cur) => (liqOpts(cur)[0] || [])[0] || null;
const normName = s => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/[\s\p{P}]/gu, '');
const people = () => [...new Set(S.x.debts.map(d => d.person))];
const samePerson = n => people().find(p => normName(p) === normName(n) && p !== n);

// ---------- حساب جديد في السيولة ----------
WSUB.newacct = () => wizard({ key: 'newacct', title: 'حساب جديد', exit: () => go('accts'), init: () => ({ type: 'asset_cash', cur: 'IQD', amt: 0 }),
  steps: [{ t: 'الحساب', body: d => h('div', {}, field('الاسم', h('input', { value: d.name || '', placeholder: 'مثل: كاش البيت، فيزا الراتب', oninput: e => { d.name = e.target.value; } })),
      field('النوع', pick([['asset_cash', 'نقد'], ['visa', 'فيزا'], ['wallet', 'محفظة إلكترونية']], d.type, k => { d.type = k; render(); })), field('العملة', pick([['IQD', 'دينار'], ['USD', 'دولار']], d.cur, k => { d.cur = k; render(); }))),
    check: d => !String(d.name || '').trim() ? 'اكتب اسم الحساب' : Object.values(S.acc).some(a => a.name === d.name.trim()) ? 'الاسم مستخدم' : null },
  { t: 'كم فيه الآن؟', body: d => h('div', {}, h('p', { class: 'mut' }, 'إن كان فيه مال من قبل البدء اكتبه هنا (يُسجَّل في رصيدك الافتتاحي، لا دخلاً). وإلا اتركه صفراً.'),
      d.cur === 'USD' ? field('الرصيد بالدولار', decIn(d.usd, 2, '0.00', v => { d.usd = v; })) : field('الرصيد بالدينار', amtIn(d.amt, '0', n => { d.amt = n; })),
      d.cur === 'USD' ? h('p', { class: 'mut' }, S.x.rates.length ? 'يُحسب بسعرك المعتمد: 100$ = ' + L.fmtRate(S.rate) : '⚠ أدخل سعر الدولار أولاً من «نبض السوق».') : null) }],
  finish: async d => { const r = await act(() => { const id = L.addAccount(S, { name: d.name.trim(), type: d.type, cur: d.cur });
      const n = d.cur === 'USD' ? (d.usd ? L.parseAmount(d.usd, 2) : 0) : d.amt; if (n > 0) L.openingFix(S, { acct: id, amount: n, r: d.cur === 'USD' ? S.rate : undefined, note: 'رصيد حساب جديد' }); return id; }, 'أُضيف الحساب');
    if (r) { go('accts', 'acct', { id: r }); return true; } return false; } });

// ---------- المعادن: أضف قطعة ----------
WSUB.addpiece = p => { const m = p.m || 'G';
  return h('div', {}, backTo('accts'), h('h1', {}, 'أضف قطعة'), sect('ما المعدن؟', pick([['G', '🟡 ذهب'], ['S', '⚪ فضة'], ['O', '◇ معدن آخر']], m, k => go('accts', 'addpiece', { ...p, m: k }))),
    m === 'O' ? sect('', h('p', { class: 'mut' }, 'معدن آخر (بلاتين، نحاس…) يُسجَّل كأصل بقيمته وتُحدّث قيمته بنفسك.'), btn('التالي', () => go('accts', 'assetnew', { card: 'met', metal: 1 }), 'prim'))
      : sect('', btn('اشتريتها الآن', () => { wzReset('pbuy'); go('accts', 'pbuy', { metal: m, goal: p.goal, gm: p.gm }); }, 'prim'), S.x.openDate ? btn('كانت عندي قبل البدء', () => { wzReset('pold'); go('accts', 'pold', { metal: m }); }, 'alt') : null)); };
const pieceStep = (d, old) => ({ t: 'القطعة', body: () => h('div', {}, field('الوزن بالغرام', decIn(d.g, 3, 'مثل 7.5', v => { d.g = v; })),
  d.metal === 'G' ? field('العيار', pick([[24, '24'], [22, '22'], [21, '21'], [18, '18']], d.karat, k => { d.karat = k; render(); })) : field('النقاوة من 1000', pick([[999, '999'], [925, '925'], [900, '900']], d.mille, k => { d.mille = k; render(); })),
  field('النوع', pick([['jewelry', 'مصوغات'], ['bullion', 'سبيكة أو عملة']], d.form, k => { d.form = k; render(); })), field('وصف القطعة (اختياري)', h('input', { value: d.label || '', placeholder: 'مثل: سوار، ليرة', oninput: e => { d.label = e.target.value; } }))),
  check: () => { try { if (!(L.parseAmount(d.g || '0', 3) > 0)) return 'اكتب الوزن'; } catch (e) { return e.message; } return null; } });
const priceBox = (d, date) => { const P = L.priceAt(S, date)[d.metal], R = L.rateAt(S, date);
  if (!d.px) return h('div', { class: 'pxbox' }, h('small', { class: 'mut' }, 'بأسعارك المعتمدة يوم ' + dmy(date) + ': الأونصة ' + (P ? '$' + L.fmt(Math.round(P / 100)) : '—') + ' · 100$ = ' + (S.x.rates.length ? L.fmtRate(R) : '—')), btn('عدّل الأسعار', () => { d.px = 1; d.price = P ? String(P / 100) : ''; d.rate = S.x.rates.length ? String(R / 100) : ''; render(); }, 'alt mini'));
  return h('div', { class: 'pxbox' }, field('سعر الأونصة بالدولار في ذلك اليوم', decIn(d.price, 2, '', v => { d.price = v; })), field('سعر 100 دولار بالدينار في ذلك اليوم', decIn(d.rate, 2, '', v => { d.rate = v; }))); };
const metalArgs5 = d => ({ metal: d.metal, mg: L.parseAmount(d.g, 3), karat: d.metal === 'G' ? d.karat : null, mille: d.metal === 'S' ? d.mille : null, form: d.form, label: String(d.label || '').trim() });
const pxArgs = d => d.px ? { price: d.price ? L.parseAmount(d.price, 2) : undefined, rate: d.rate ? L.parseAmount(d.rate, 2) : undefined } : {};
function consultMetal(d) { const paid = d.paid || 0; if (!paid) return null; const c = consultSpend(paid, { title: 'شراء ' + (d.metal === 'G' ? 'ذهب' : 'فضة') + ' بـ ' + money(paid) });
  try { const mg = L.parseAmount(d.g || '0', 3), fine = d.metal === 'G' ? L.fineKarat(d.karat) : L.fineMille(d.mille), theo = E.metalIqd(mg, fine, S.price[d.metal], S.rate), mk = paid - theo;
    if (theo > 0) { c.lines.unshift('قيمتها المعدنية بأسعارك المعتمدة ' + money(theo) + '، فالمصنعية وربح الصائغ ' + money(mk) + ' (' + Math.round(mk / theo * 100) + '%).'); if (mk / theo > 0.2 && c.verdict === 'ok') c.verdict = 'warn'; }
    const P = FM.alloc(S).parts, tot = P.reduce((t, x) => t + Math.max(0, x.v), 0), g = P.filter(x => x.n === 'ذهب' || x.n === 'فضة').reduce((t, x) => t + x.v, 0); if (tot > 0) { const sh = Math.round((g + paid) / (tot) * 100); c.lines.push('ستصبح المعادن ' + sh + '% من ثروتك.' + (sh > 50 ? ' تركّز عالٍ في نوع واحد.' : '')); if (sh > 50 && c.verdict === 'ok') c.verdict = 'warn'; } } catch (e) {}
  return c; }
WSUB.pold = p => { const st = wzState('pold', () => ({ metal: p.metal || 'G', karat: 21, mille: 999, form: 'jewelry' })), d = st.d;
  return wizard({ key: 'pold', title: 'قطعة كانت عندي', exit: () => go('accts'), steps: [pieceStep(d, 1), { t: 'التكلفة', body: () => h('div', {}, h('p', { class: 'mut' }, 'تُسجَّل بتاريخ البدء (' + dmy(S.x.openDate) + ') ولا تُحسب دخلاً.'), field('تكلفتها إن عرفتها (وإلا تُقدَّر بقيمتها يوم البدء)', amtIn(d.cost, 'اختياري', n => { d.cost = n; })), priceBox(d, S.x.openDate)) }],
    finish: async () => { const r = await act(() => L.addPiece(S, { ...metalArgs5(d), cost: d.cost || 0, ...pxArgs(d) }), 'أُضيفت القطعة'); if (r) { go('accts', 'piece', { id: r }); return true; } return false; } }); };
WSUB.pbuy = p => { const st = wzState('pbuy', () => ({ metal: p.metal || 'G', karat: 21, mille: 999, form: 'jewelry', from: firstLiq('IQD'), date: L.today() }));
  return wizard({ key: 'pbuy', title: 'شراء ' + (st.d.metal === 'S' ? 'فضة' : 'ذهب'), exit: () => go('accts'), steps: [pieceStep(st.d), { t: 'السعر', body: d => h('div', {}, field('ما دفعته فعلاً (شامل المصنعية)', amtIn(d.paid, '0', n => { d.paid = n; })), field('ادفع من', iqLiq().length ? pick(iqLiq(), d.from, k => { d.from = k; render(); }, 'data-acct') : h('p', { class: 'bad' }, 'لا حساب بالدينار.'))),
      check: d => !(d.paid > 0) ? 'اكتب المبلغ' : !d.from ? 'اختر الحساب' : null }, { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), priceBox(d, d.date)) }],
    consult: consultMetal, finish: async d => { const r = await act(() => { const id = L.buyPiece(S, { ...metalArgs5(d), date: d.date, paid: d.paid, from: d.from, ...pxArgs(d) }); if (p.goal) FPL.goldLink(S, p.goal, p.gm || L.mkey(d.date), S.tx[S.tx.length - 1].id); return id; }, 'سُجّل الشراء');
      if (r) { if (p.goal) go('accts', 'goal', { id: p.goal }); else go('accts', 'piece', { id: r }); return true; } return false; } }); };
WSUB.psell = p => { const pc = L.pieces(S).find(x => x.id === p.id); if (!pc || !pc.held) return h('div', {}, backTo('accts'), h('p', {}, 'القطعة غير متاحة للبيع.'));
  return wizard({ key: 'psell:' + p.id, title: 'بيع ' + (pc.label || 'قطعة'), exit: () => go('accts', 'piece', { id: p.id }), init: () => ({ metal: pc.metal, to: firstLiq('IQD'), date: L.today() }),
    steps: [{ t: 'المبلغ', body: d => h('div', {}, row('تكلفتها', money(pc.cost)), row('قيمتها بأسعارك المعتمدة', money(pc.theo)), field('مبلغ البيع الفعلي', amtIn(d.amt, '0', n => { d.amt = n; })), field('تذهب النقود إلى', pick(iqLiq(), d.to, k => { d.to = k; render(); }))),
      check: d => !(d.amt >= 0) || d.amt === undefined ? 'اكتب مبلغ البيع' : !d.to ? 'اختر الحساب' : null },
    { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('الغرض من البيع (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } })), priceBox(d, d.date)) }],
    consult: () => consultItem('piece', p.id), confirm: d => ['تأكيد البيع', 'بيع «' + (pc.label || 'القطعة') + '» بـ ' + money(d.amt) + '؟', 'نعم، بِعها'],
    finish: async d => { const r = await act(() => L.sellPiece(S, { date: d.date, id: p.id, proceeds: d.amt, to: d.to, note: d.note || '', ...pxArgs(d) }), 'سُجّل البيع'); if (r) { go('assets', 'report', { id: p.id }); return true; } return false; } }); };

// ---------- أصل آخر (عقار، سيارة، معدن آخر): إضافة وبيع ----------
WSUB.assetnew = p => { const met = !!p.metal, card = p.card || 'oth';
  return wizard({ key: 'assetnew', title: met ? 'معدن آخر' : 'أصل جديد', exit: () => go('accts'), init: () => ({ how: 'had', from: firstLiq('IQD') }),
    steps: [{ t: 'الأصل', body: d => h('div', {}, met ? field('المعدن', h('input', { value: d.metal || '', placeholder: 'مثل: بلاتين', oninput: e => { d.metal = e.target.value; } })) : null,
        field('الاسم', h('input', { value: d.name || '', placeholder: met ? 'مثل: سبيكة بلاتين' : 'مثل: بيت الأهل، كورولا', oninput: e => { d.name = e.target.value; } }))),
      check: d => met && !String(d.metal || '').trim() ? 'اكتب اسم المعدن' : !String(d.name || '').trim() ? 'اكتب الاسم' : Object.values(S.acc).some(a => a.name === d.name.trim()) ? 'الاسم مستخدم' : null },
    { t: 'القيمة', body: d => h('div', {}, field('قيمته بالدينار', amtIn(d.value, '0', n => { d.value = n; })), field('كيف؟', pick([['had', 'كان عندي'], ['buy', 'اشتريته الآن']], d.how, k => { d.how = k; render(); })),
        d.how === 'buy' ? field('ادفع من', pick(iqLiq(), d.from, k => { d.from = k; render(); })) : h('p', { class: 'mut' }, 'يُسجَّل في رصيدك الافتتاحي (' + dmy(S.x.openDate) + ')، لا دخلاً.')),
      check: d => !(d.value > 0) ? 'اكتب القيمة' : d.how === 'buy' && !d.from ? 'اختر الحساب' : null }],
    consult: d => d.how === 'buy' && d.value ? consultSpend(d.value, { title: 'شراء ' + (d.name || 'أصل') }) : null,
    finish: async d => { const r = await act(() => FPL.assetNew(S, { name: d.name.trim(), value: d.value, date: L.today(), card, metal: met ? d.metal : null, from: d.how === 'buy' ? d.from : null }), 'أُضيف'); if (r) { go('accts', 'acct', { id: r }); return true; } return false; } }); };
WSUB.assetsell = p => { const a = S.acc[p.id]; if (!a || !(E.bal(S, p.id) > 0)) return h('div', {}, backTo('accts'), h('p', {}, 'الأصل غير متاح للبيع.')); const v = (L.valuations(S).find(x => x.id === p.id) || {}).value;
  return wizard({ key: 'assetsell:' + p.id, title: 'بيع ' + a.name, exit: () => go('accts', 'acct', { id: p.id }), init: () => ({ to: firstLiq('IQD'), date: L.today() }),
    steps: [{ t: 'المبلغ', body: d => h('div', {}, row('قيمته الدفترية', money(E.bal(S, p.id))), v ? row('آخر تقييم', money(v)) : null, field('مبلغ البيع', amtIn(d.amt, '0', n => { d.amt = n; })), field('تذهب النقود إلى', pick(iqLiq(), d.to, k => { d.to = k; render(); }))),
      check: d => d.amt === undefined ? 'اكتب مبلغ البيع' : !d.to ? 'اختر الحساب' : null }, { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date')) }],
    consult: () => consultItem('asset', p.id), confirm: d => ['تأكيد البيع', 'بيع «' + a.name + '» بـ ' + money(d.amt) + '؟ يذهب إلى الأرشيف.', 'نعم، بِعه'],
    finish: async d => { const r = await act(() => FPL.assetSell(S, { acct: p.id, to: d.to, proceeds: d.amt, date: d.date }), 'سُجّل البيع'); if (r) { go('accts'); return true; } return false; } }); };
WSUB.cardnew = () => wizard({ key: 'cardnew', title: 'بطاقة جديدة', exit: () => go('accts'), init: () => ({ kind: 'prop' }),
  steps: [{ t: 'النوع والاسم', body: d => h('div', {}, field('النوع', pick(ASSET_KINDS.concat(wAll().some(c => c.id === 'debt') || !fOn('debts') ? [] : [['debt', '🤝', 'الديون']]).map(([k, ic, n]) => [k, ic + ' ' + n]), d.kind, k => { d.kind = k; d.name = d.name || ''; render(); })),
      d.kind === 'debt' ? h('p', { class: 'mut' }, 'بطاقة «الديون» فيها ديون لك وعليك، صفاً لكل شخص.') : field('اسم البطاقة', h('input', { value: d.name || '', placeholder: (ASSET_KINDS.find(x => x[0] === d.kind) || [])[2] || '', oninput: e => { d.name = e.target.value; } }))) }],
  finish: async d => { if (d.kind === 'debt') { const r0 = await act(() => { S.x.set.wdebt = 1; const l = S.x.set.wlay; if (l && l.hidden) S.x.set.wlay = { ...l, hidden: l.hidden.filter(x => x !== 'debt') }; return true; }, 'أُضيفت بطاقة الديون'); if (r0) { go('accts'); return true; } return false; }
    const k = ASSET_KINDS.find(x => x[0] === d.kind), name = String(d.name || '').trim() || k[2];
    if (d.kind === 'stock' && wcards().some(c => c.kind === 'stock')) { toast('بطاقة الأسهم موجودة', true); return false; }
    const r = await act(() => { const id = 'k' + S.x.seq++; S.x.set.wcards = wcards().concat([{ id, name, ic: k[1], kind: d.kind }]); if (d.kind === 'stock' && S.x.set.feat && S.x.set.feat.stocks === false) delete S.x.set.feat.stocks; return id; }, 'أُضيفت البطاقة'); if (r) { go('accts'); return true; } return false; } });

// ---------- الديون: الأشخاص، دين جديد، السداد ----------
WSUB.person = p => { const D = L.debts(S).filter(d => d.person === p.name), open = D.filter(d => !d.settled), U = d => d.cur === 'USD', amt = (d, n) => U(d) ? L.fmtUsd(n) : money(n);
  if (!D.length) return h('div', {}, backTo('accts'), h('p', {}, 'لا ديون لهذا الشخص.'));
  // الدين ثابت بعملته حتى يُسدَّد؛ تحته سطر خفيف بمقابله في العملة الأخرى بسعرك المعتمد اليوم، وكم زاد أو قل عن سعر يوم الدين
  const toUsd = (iqd, r) => Number(E.rd(BigInt(iqd) * 1000000n, BigInt(r)));
  const eq = d => { if (!S.x.rates.length || !(d.remN > 0)) return null; const r1 = S.rate, r0 = d.rate0 || L.rateAt(S, d.date), u = U(d);
    const now = u ? E.usdToIqd(d.remN, r1) : toUsd(d.remN, r1), then = u ? E.usdToIqd(d.remN, r0) : toUsd(d.remN, r0), df = now - then, f = u ? money : L.fmtUsd;
    return h('div', { class: 'eqv' }, '≈ ' + f(now) + ' بسعرك المعتمد اليوم' + (df ? ' · ' + (df > 0 ? '▲ +' : '▼ −') + f(Math.abs(df)).replace('-', '') + ' عن يوم الدين' : '')); };
  return h('div', {}, backTo('accts'), h('h1', {}, p.name),
    sect('', open.length ? open.map(d => h('div', { class: 'tx', 'data-debt': d.id }, row(d.dir === 'lent' ? 'لي عنده' : 'عليّ له', amt(d, d.remN), d.overdue ? 'bad' : ''), eq(d),
      h('div', { class: 'mut' }, 'الأصل ' + amt(d, d.amtN) + ' · من ' + dmy(d.date) + (d.due ? ' · الاستحقاق ' + dmy(d.due) + (d.overdue ? ' (متأخر)' : '') : '')),
      btn(d.dir === 'lent' ? 'سُدِّد لي' : 'سدّد', () => { wzReset('debtpay:' + d.id); go('accts', 'debtpay', { id: d.id }); }, 'mini'))) : h('p', { class: 'mut' }, 'كل ديونه مسدّدة.'),
      h('div', { class: 'quick' }, btn('+ دين جديد', () => { wzReset('debtnew'); go('accts', 'debtnew', { person: p.name }); }, 'mini alt'), consultBtn('debt', p.name), btn('تعديل الاسم', () => renamePerson(p.name), 'mini alt'))),
    D.some(d => d.settled) ? sect('مسدّد', D.filter(d => d.settled).map(d => row((d.dir === 'lent' ? 'لي ' : 'عليّ ') + dmy(d.date), amt(d, d.amtN)))) : null); };
function renamePerson(old) { const inp = h('input', { value: old }); const pn = cPanel('renp', [h('h2', {}, 'اسم الشخص'), inp, h('div', { class: 'askb' }, btn('حفظ', () => { const n = inp.value.trim(); if (!n) return toast('اكتب الاسم', true); const dup = people().find(x => x !== old && normName(x) === normName(n));
    if (dup) return toast('يوجد شخص بالاسم نفسه تقريباً: ' + dup, true); pn._close('ok'); act(() => { S.x.debts.forEach(d => { if (d.person === old) d.person = n; }); }, 'حُفظ الاسم').then(() => go('accts', 'person', { name: n })); }), btn('إلغاء', () => pn._close('x'), 'alt'))]); }
WSUB.debtnew = p => wizard({ key: 'debtnew', title: 'دين جديد', exit: () => p.person ? go('accts', 'person', { name: p.person }) : go('accts'), init: () => ({ dir: 'lent', person: p.person || '', cur: 'IQD', acct: firstLiq(), date: L.today() }),
  steps: [{ t: 'مع من؟', body: d => h('div', {}, field('النوع', pick([['lent', 'أقرضتُ شخصاً (لي)'], ['borrowed', 'اقترضتُ من شخص (عليّ)']], d.dir, k => { d.dir = k; render(); })),
      people().length ? field('اختر شخصاً', pick(people().map(n => [n, n]), d.person, k => { d.person = k; render(); })) : null, field('أو اكتب اسماً جديداً', h('input', { value: d.person, placeholder: 'الاسم', oninput: e => { d.person = e.target.value; } }))),
    check: d => { const n = String(d.person || '').trim(); if (!n) return 'اكتب اسم الشخص'; const s = samePerson(n); return s ? 'يوجد «' + s + '» بالاسم نفسه تقريباً: اختره من القائمة' : null; } },
  { t: 'المبلغ', body: d => h('div', {}, field('العملة', pick([['IQD', 'دينار'], ['USD', 'دولار']], d.cur, k => { d.cur = k; render(); })),
      d.cur === 'USD' ? field('المبلغ بالدولار', decIn(d.usd, 2, '0.00', v => { d.usd = v; })) : field('المبلغ بالدينار', amtIn(d.amt, '0', n => { d.amt = n; })),
      field(d.dir === 'lent' ? 'يُدفع من' : 'يدخل إلى', pick(liqOpts(), d.acct, k => { d.acct = k; render(); })),
      (d.cur === 'USD') !== (S.acc[d.acct] && S.acc[d.acct].cur === 'USD') ? h('p', { class: 'mut' }, 'يُحوَّل بسعرك المعتمد: 100$ = ' + (S.x.rates.length ? L.fmtRate(S.rate) : '—')) : null),
    check: d => { try { const n = d.cur === 'USD' ? L.parseAmount(d.usd || '0', 2) : d.amt; if (!(n > 0)) return 'اكتب المبلغ'; } catch (e) { return e.message; } return !d.acct ? 'اختر الحساب' : null; } },
  { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), field('موعد السداد (اختياري)', h('input', { type: 'date', value: d.due || '', onchange: e => { d.due = e.target.value; } })), field('ملاحظة (اختياري)', h('input', { value: d.note || '', oninput: e => { d.note = e.target.value; } }))) }],
  consult: d => { const n = d.cur === 'USD' ? E.usdToIqd(L.parseAmount(d.usd || '0', 2), S.rate) : d.amt; if (!n) return null; if (d.dir === 'lent') return consultSpend(n, { title: 'إقراض ' + money(n) }); const c = consultCommit(0, { title: 'اقتراض ' + money(n), kind: 'debt' }); c.lines.unshift('الدين يُطرح من ثروتك كاملاً حتى يُسدَّد.'); return c; },
  finish: async d => { const n = String(d.person).trim(), r = await act(() => L.debtNew(S, { date: d.date, dir: d.dir, person: n, cur: d.cur, amount: d.cur === 'USD' ? L.parseAmount(d.usd, 2) : d.amt, acct: d.acct, due: d.due || null, note: d.note || '' }), 'سُجّل الدين');
    if (r) { go('accts', 'person', { name: n }); return true; } return false; } });
WSUB.debtpay = p => { const d0 = L.debts(S).find(x => x.id === p.id); if (!d0 || d0.settled) return h('div', {}, backTo('accts'), h('p', {}, 'الدين مسدّد.')); const U = d0.cur === 'USD';
  return wizard({ key: 'debtpay:' + p.id, title: (d0.dir === 'lent' ? 'سُدِّد لي من ' : 'سداد لـ ') + d0.person, exit: () => go('accts', 'person', { name: d0.person }), init: () => ({ amt: U ? null : d0.remN, usd: U ? String(d0.remN / 100) : '', acct: firstLiq(), date: L.today() }),
    steps: [{ t: 'المبلغ', body: d => h('div', {}, row('المتبقي', U ? L.fmtUsd(d0.remN) : money(d0.remN)), U ? field('المبلغ بالدولار', decIn(d.usd, 2, '0.00', v => { d.usd = v; })) : field('المبلغ', amtIn(d.amt, '0', n => { d.amt = n; })),
        field(d0.dir === 'lent' ? 'يدخل إلى' : 'يُدفع من', pick(liqOpts(), d.acct, k => { d.acct = k; render(); }))),
      check: d => { try { const n = U ? L.parseAmount(d.usd || '0', 2) : d.amt; if (!(n > 0)) return 'اكتب المبلغ'; if (n > d0.remN) return 'أكبر من المتبقي'; } catch (e) { return e.message; } return null; } },
    { t: 'التاريخ', body: d => h('div', {}, ...dayPick(d, 'date'), d0.dir !== 'lent' ? field('فائدة أو رسوم إضافية (اختياري)', amtIn(d.fee, '0', n => { d.fee = n; })) : null) }],
    consult: d => { if (d0.dir === 'lent') return consultItem('debt', d0.person); const n = U ? E.usdToIqd(L.parseAmount(d.usd || '0', 2), S.rate) : d.amt; return n ? consultSpend(n, { title: 'سداد ' + money(n) + ' لـ ' + d0.person }) : null; },
    confirm: d => ['تأكيد السداد', (d0.dir === 'lent' ? 'استلام ' : 'دفع ') + (U ? L.fmtUsd(L.parseAmount(d.usd, 2)) : money(d.amt)) + '؟', 'نعم'],
    finish: async d => { const r = await act(() => L.debtRepay(S, { id: p.id, date: d.date, amount: U ? L.parseAmount(d.usd, 2) : d.amt, acct: d.acct, fee: d.fee || 0 }), 'سُجّل السداد'); if (r !== undefined) { go('accts', 'person', { name: d0.person }); return true; } return false; } }); };

// ---------- الالتزامات: إضافة ----------
WSUB.comnew = () => h('div', {}, backTo('accts'), h('h1', {}, 'التزام جديد'), sect('', h('div', { class: 'igrid' }, [['🤝', 'جمعية', () => { wzReset('jamnew'); go('accts', 'jamnew'); }], ['🧾', 'قسط', () => { wzReset('instnew'); go('accts', 'instnew'); }], ['🎯', 'هدف ادخار', () => { wzReset('goalnew'); go('accts', 'goalnew'); }]]
  .map(([i, t, f]) => h('button', { type: 'button', class: 'itile', onclick: f }, h('i', {}, i), h('span', {}, t))))));

// ---------- الجمعية ----------
const jamDraft = (j) => j ? { name: j.name, s: j.s, n: j.members.length, members: j.members.map(m => ({ ...m })), me: j.me, start: j.start } : { s: 0, n: 10, members: [], me: null, start: L.mkey(L.today()) };
const jamSync = d => { while (d.members.length < d.n) d.members.push({ name: '', sh: 1 }); d.members.length = d.n; if (d.me != null && d.me >= d.n) d.me = null; };
function jamWizard(key, title, j) { const st = wzState(key, () => jamDraft(j)), d0 = st.d;
  return wizard({ key, title, exit: () => j ? go('accts', 'jam', { id: j.id }) : go('accts'),
    steps: [{ t: 'الأساس', body: d => h('div', {}, field('اسم الجمعية', h('input', { value: d.name || '', placeholder: 'مثل: جمعية الشباب', oninput: e => { d.name = e.target.value; } })),
        field('القسط الشهري للسهم', amtIn(d.s, '0', n => { d.s = n; })), field('عدد المشتركين', stepper(d.n, 1, 25, v => { d.n = v; jamSync(d); render(); }))),
      check: d => !String(d.name || '').trim() ? 'اكتب اسم الجمعية' : !(d.s > 0) ? 'اكتب القسط' : null },
    { t: 'الأسماء والأسهم', body: d => { jamSync(d); return h('div', { class: 'jrows' }, h('p', { class: 'mut' }, 'بترتيب الاستلام. السهم الافتراضي واحد، واضغطه لتختار سهمين أو نصفاً.'),
        d.members.map((m, i) => h('div', { class: 'jrow' }, h('i', {}, String(i + 1)), h('input', { value: m.name, placeholder: 'الاسم', oninput: e => { m.name = e.target.value; } }),
          h('button', { type: 'button', class: 'jsh', onclick: () => { m.sh = m.sh === 1 ? 2 : m.sh === 2 ? 0.5 : 1; render(); } }, m.sh === 0.5 ? '½' : m.sh === 2 ? '2' : '1'),
          m.sh === 0.5 ? h('input', { class: 'jpart', value: m.partner || '', placeholder: 'شريك نصف السهم', oninput: e => { m.partner = e.target.value; } }) : null))); },
      check: d => { const i = d.members.findIndex(m => !String(m.name).trim()); if (i >= 0) return 'اكتب اسم المشترك ' + (i + 1); const k = d.members.findIndex(m => m.sh === 0.5 && !String(m.partner || '').trim()); return k >= 0 ? 'اكتب شريك نصف السهم في الصف ' + (k + 1) : null; } },
    { t: 'صفّك والبدء', body: d => { const jj = { members: d.members, me: d.me ?? 0, start: d.start, s: d.s }, sl = FPL.jamSlots(jj);
        return h('div', {}, h('p', { class: 'mut' }, 'اختر رقم صفّك: هذا اسمك في الجمعية.'), h('div', { class: 'jpick' }, d.members.map((m, i) => h('button', { type: 'button', class: 'chipb' + (d.me === i ? ' on' : ''), 'data-row': i, onclick: () => { d.me = i; render(); } }, (i + 1) + '. ' + m.name + (m.sh === 2 ? ' ×2' : m.sh === 0.5 ? ' ½' : '')))),
          field('شهر أول مستلم', h('input', { type: 'month', value: d.start, onchange: e => { d.start = e.target.value || d.start; render(); } })),
          d.me != null ? h('div', { class: 'jsum' }, row('المدة', sl.length + ' شهراً (حتى ' + mOnly(sl[sl.length - 1].m) + ')'), row('تدفع في كل شهر لغيرك', money(FPL.jamPayAmt(jj))), row('تستلم في شهرك', money(FPL.jamRecvAmt(jj))),
            row('موعد استلامك', sl.filter(x => x.mine).map(x => dmy(x.m + '-01')).join('، '))) : null); },
      check: d => d.me == null ? 'اختر رقم صفّك' : !FPL.okMonth(d.start) ? 'اختر شهر البدء' : null }],
    finishLabel: 'تم وحفظ', consult: d => d.me != null && d.s ? consultCommit(FPL.jamPayAmt({ members: d.members, me: d.me, s: d.s }), { title: 'جمعية ' + (d.name || ''), total: FPL.jamPayAmt({ members: d.members, me: d.me, s: d.s }) * (FPL.jamSlots({ members: d.members, me: d.me, start: d.start }).length - FPL.jamSlots({ members: d.members, me: d.me, start: d.start }).filter(x => x.mine).length) }) : null,
    finish: async d => { const o = { name: d.name.trim(), s: d.s, members: d.members.map(m => ({ name: m.name.trim(), sh: m.sh, ...(m.sh === 0.5 ? { partner: m.partner.trim() } : {}) })), me: d.me, start: d.start };
      const r = await act(() => j ? (FPL.jamEdit2(S, j.id, o), j.id) : FPL.jamNew2(S, o), j ? 'حُفظ التعديل' : 'أُنشئت الجمعية'); if (r) { go('accts', 'jam', { id: r }); return true; } return false; } }); }
WSUB.jamnew = () => jamWizard('jamnew', 'جمعية جديدة');
WSUB.jamedit = p => { const j = S.x.jams.find(x => x.id === p.id); return j && FPL.isV2(j) ? jamWizard('jamedit:' + j.id, 'تعديل ' + j.name, j) : h('p', {}, 'الجمعية غير موجودة.'); };
WSUB.jam = p => { const j = S.x.jams.find(x => x.id === p.id); if (!j || !FPL.isV2(j)) return h('div', {}, backTo('accts'), h('p', {}, 'الجمعية غير موجودة.'));
  const I = FPL.jamInfo(S, j), k = L.mkey(L.today());
  const pay = x => jamAct(j, x, 'pay'), recv = x => jamAct(j, x, 'recv');
  return h('div', {}, backTo('accts'), h('h1', {}, j.name),
    sect('', h('div', { class: 'jtop' }, h('div', {}, h('small', {}, 'المتبقي عليك'), h('b', {}, L.fmt(I.leftSum))), h('div', {}, h('small', {}, 'موعد استلامك'), h('b', {}, I.nextRecv ? dmy(I.nextRecv.m + '-01') : I.allRecv ? 'استلمت ✓' : '—'))),
      h('p', { class: 'mut' }, 'القسط ' + money(I.pay) + ' · تستلم ' + money(I.recv) + ' · ' + I.N + ' شهراً حتى ' + mOnly(I.end))),
    sect('', h('div', { class: 'jlist' }, I.slots.map(x => h('div', { class: 'jl' + (x.mine ? ' me' : '') + (x.done ? ' paid' : '') + (x.now ? ' now' : ''), 'data-slot': x.i },
      h('span', { class: 'jm' }, mOnly(x.m)), h('span', { class: 'jn' }, x.names.filter(Boolean).join(' و') + (x.half ? ' (½)' : '')),
      h('span', { class: 'js' }, x.done ? (x.pre ? '✓ قبل التسجيل' : x.mine ? '✓ استلمت' : '✓') : x.mine ? (x.m <= k ? btn('استلمت', () => recv(x), 'mini') : 'شهرك') : x.m <= k ? btn('ادفع', () => pay(x), 'mini' + (x.m < k ? ' late' : '')) : ''))))),
    sect('', h('div', { class: 'quick' }, btn('تعديل', () => { wzReset('jamedit:' + j.id); go('accts', 'jamedit', { id: j.id }); }, 'mini alt'), consultBtn('jam', j.id),
      I.ended ? btn('أرشفة', () => ask('أرشفة «' + j.name + '»؟', 'انتهت مدتها. تنتقل إلى الأرشيف وتبقى دفعاتها في السجل.', 'نعم', () => act(() => FPL.jamArchive(S, j.id), 'أُرشفت').then(() => go('accts'))), 'mini alt') : null,
      btn('حذف', () => ask('حذف «' + j.name + '»؟', 'تُحذف فقط إن لم تُسجَّل لها دفعات، وإلا أرشفها.', 'نعم، احذفها', () => act(() => FPL.jamDelete(S, j.id), 'حُذفت').then(r => { if (r !== undefined) go('accts'); }), { danger: 1 }), 'mini alt')))); };
// دفع أو استلام شهر: اختيار الحساب ثم تأكيد
function jamAct(j, x, kind) { const I = FPL.jamInfo(S, j), amt = kind === 'pay' ? I.pay : I.recv, A = liqOpts('IQD'); let acct = (A[0] || [])[0];
  const box = h('div', {}), draw = () => box.replaceChildren(pick(A, acct, k => { acct = k; draw(); }));
  draw(); const pn = cPanel('jamact', [h('h2', {}, kind === 'pay' ? 'دفع ' + money(amt) : 'استلام ' + money(amt)), h('p', { class: 'askt' }, kind === 'pay' ? 'إلى ' + x.names.filter(Boolean).join(' و') + ' · ' + mOnly(x.m) : 'شهرك في «' + j.name + '». لا تدفع شيئاً هذا الشهر.'),
    field(kind === 'pay' ? 'من' : 'إلى', box), h('div', { class: 'askb' }, btn('نعم، ' + (kind === 'pay' ? 'دفعت' : 'استلمت'), () => { pn._close('ok'); act(() => kind === 'pay' ? FPL.jamPay2(S, { id: j.id, slot: x.i, acct, date: L.today() }) : FPL.jamRecv2(S, { id: j.id, slot: x.i, acct, date: L.today() }), kind === 'pay' ? 'سُجّل الدفع' : 'سُجّل الاستلام'); }),
      btn('لا', () => pn._close('x'), 'alt'))], null, { sticky: true }); }

// ---------- الأقساط ----------
WSUB.insts = () => { const Q = S.x.insts.filter(q => !q.arch).map(q => FPL.instInfo(S, q));
  return h('div', {}, backTo('accts'), h('h1', {}, 'الأقساط'), h('p', { class: 'mut' }, 'أقساط من محل أو شركة أو مكان. القسط مصروف عند دفعه. الديون الشخصية في بطاقة «الديون».'),
    sect('', Q.length ? Q.map(q => h('div', { class: 'tx inst' + (q.owe.length ? ' due' : ''), 'data-inst': q.id }, row(q.name + (q.place ? ' · ' + q.place : ''), money(q.amount) + (q.kind === 'y' ? ' سنوياً' : ' شهرياً')),
      h('div', { class: 'mut' }, (q.n != null ? 'دفعت ' + q.paidN + ' من ' + q.n + ' · يبقى ' + money(q.leftSum) : 'مفتوح بلا نهاية') + (q.owe.length ? ' · مستحق ' + q.owe.length : q.nextDate ? ' · القادم ' + dmy(q.nextDate) : '')),
      h('div', { class: 'quick' }, q.owe.length ? btn('سدّد ' + mOnly(q.owe[0]), () => instPayP(q, q.owe[0]), 'mini') : null, consultBtn('inst', q.id), btn('تعديل', () => { wzReset('instedit:' + q.id); go('accts', 'instedit', { id: q.id }); }, 'mini alt'),
        btn('أرشفة', () => ask('أرشفة «' + q.name + '»؟', 'ينتقل إلى الأرشيف وتبقى دفعاته في السجل.', 'نعم', () => act(() => FPL.instDelete(S, q.id), 'أُرشف')), 'mini alt')))) : emptyState('🧾', 'لا أقساط', 'أضف قسطاً من محل أو شركة لتعرف ما بقي منه وموعده.'),
      btn('+ قسط', () => { wzReset('instnew'); go('accts', 'instnew'); }, 'prim'))); };
function instPayP(q, m) { const A = liqOpts('IQD'); let acct = q.acct && A.some(a => a[0] === q.acct) ? q.acct : (A[0] || [])[0]; const box = h('div', {}), draw = () => box.replaceChildren(pick(A, acct, k => { acct = k; draw(); })); draw();
  const pn = cPanel('instpay', [h('h2', {}, 'دفع ' + money(q.amount)), h('p', { class: 'askt' }, q.name + ' · ' + mOnly(m)), field('من', box), h('div', { class: 'askb' }, btn('نعم، دفعت', () => { pn._close('ok'); act(() => FPL.instPay(S, { id: q.id, m, acct, date: L.today() }), 'سُجّل الدفع'); }), btn('لا', () => pn._close('x'), 'alt'))], null, { sticky: true }); }
function instWizard(key, q) { return wizard({ key, title: q ? 'تعديل ' + q.name : 'قسط جديد', exit: () => go('accts', 'insts'), init: () => q ? { name: q.name, place: q.place, kind: q.kind, amt: q.amount, n: q.n, open: q.n == null, start: q.start } : { kind: 'm', n: 12, start: L.today() },
  steps: [{ t: 'القسط', body: d => h('div', {}, field('ما هو؟', h('input', { value: d.name || '', placeholder: 'مثل: ثلاجة، دورة، تأمين', oninput: e => { d.name = e.target.value; } })),
      field('من أين؟ (محل، شركة، مكان)', h('input', { value: d.place || '', placeholder: 'اسم المكان', oninput: e => { d.place = e.target.value; } })), field('النوع', pick([['m', 'شهري'], ['y', 'سنوي']], d.kind, k => { d.kind = k; render(); }))),
    check: d => !String(d.name || '').trim() ? 'اكتب اسم القسط' : null },
  { t: 'المبلغ والمدة', body: d => h('div', {}, field('مبلغ القسط', amtIn(d.amt, '0', n => { d.amt = n; })), field('عدد الأقساط', h('div', {}, d.open ? null : stepper(d.n || 1, 1, 600, v => { d.n = v; render(); }), pick([['f', 'بعدد'], ['o', 'مفتوح بلا نهاية']], d.open ? 'o' : 'f', k => { d.open = k === 'o'; render(); }))),
      field('موعد أول قسط', h('input', { type: 'date', value: d.start, onchange: e => { d.start = e.target.value || d.start; render(); } })),
      d.amt && !d.open ? h('p', { class: 'mut' }, 'المجموع ' + money(d.amt * (d.n || 1)) + ' · الأخير ' + dmy(L.addMonths(d.start, ((d.n || 1) - 1) * (d.kind === 'y' ? 12 : 1)))) : null),
    check: d => !(d.amt > 0) ? 'اكتب مبلغ القسط' : !E.okDate(d.start) ? 'اختر موعد أول قسط' : null }],
  consult: d => d.amt ? consultCommit(d.kind === 'y' ? Math.round(d.amt / 12) : d.amt, { title: 'قسط ' + (d.name || ''), total: d.open ? null : d.amt * (d.n || 1) }) : null,
  finish: async d => { const o = { name: d.name.trim(), place: d.place || '', kind: d.kind, amount: d.amt, n: d.open ? null : d.n || 1, start: d.start };
    const r = await act(() => q ? (FPL.instEdit(S, q.id, o), q.id) : FPL.instNew(S, o), q ? 'حُفظ التعديل' : 'أُضيف القسط'); if (r) { go('accts', 'insts'); return true; } return false; } }); }
WSUB.instnew = () => instWizard('instnew');
WSUB.instedit = p => { const q = S.x.insts.find(x => x.id === p.id); return q ? instWizard('instedit:' + q.id, q) : h('p', {}, 'القسط غير موجود.'); };

// ---------- الادخار وأهدافه ----------
const GT = { open: ['♾', 'ادخار مفتوح'], target: ['🎯', 'هدف بمبلغ وتاريخ'], gold: ['🪙', 'شراء ذهب دوري'] };
const PURP_IC = { 'طوارئ': '🛟', 'سيارة': '🚗', 'أرض': '🏞', 'صيانة بيت': '🔧', 'قسط': '🧾', 'أخرى': '🎯' };
function goalRing(pct) { const R = 30, C = 2 * Math.PI * R, s = h('div', { class: 'gring5', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="7"/><circle cx="36" cy="36" r="${R}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * Math.min(100, pct) / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 36 36)"/></svg>`; return s; }
function goalBig(g) { const ic = g.t === 'target' ? PURP_IC[g.purpose] || '🎯' : GT[g.t][0];
  const line = g.t === 'gold' ? (g.plan.now ? (g.plan.now.buy ? 'اشتريت هذه المرة ✓' : 'هذه المرة: ' + (g.mode === 'g' ? gramsOf(g.val) : L.fmt(g.val))) : 'القادم ' + mOnly(g.plan.nextM)) : g.t === 'open' ? L.fmt(g.monthly) + ' شهرياً' + (g.paidMonth ? ' · ✓ هذا الشهر' : '') : L.fmt(g.monthly) + ' شهرياً · حتى ' + dmy(g.targetDate);
  return h('button', { type: 'button', class: 'gbig gt-' + g.t + (g.paidMonth ? '' : ' due'), 'data-goal': g.id, onclick: () => go('accts', 'goal', { id: g.id }) },
    h('div', { class: 'gbt' }, h('span', { class: 'gic' }, ic), h('div', {}, h('b', {}, g.name), h('small', {}, GT[g.t][1] + (g.t === 'target' && g.purpose ? ' · ' + g.purpose : '')))),
    h('div', { class: 'gbm' }, g.t === 'target' ? goalRing(g.pct) : null, h('div', {}, g.t !== 'gold' ? h('b', { class: 'gbv' }, L.fmt(g.allocated)) : h('b', { class: 'gbv' }, g.plan.hit + ' / ' + g.plan.periods.length), h('small', {}, g.t === 'target' ? 'من ' + L.fmt(g.target) + ' (' + g.pct + '%)' : g.t === 'gold' ? 'مرات الشراء' : 'مدّخر'))),
    h('small', { class: 'gbl' }, line)); }
WSUB.save = () => { const G = FPL.goalsAll(S).filter(g => !g.arch && !g.del), A = FPL.avail(S), mon = G.reduce((t, g) => t + (g.monthly || 0), 0), ar = S.x.goalsDef.filter(g => g.arch && !g.del).length;
  return h('div', { class: 'savepg' }, backTo('accts'), h('h1', {}, 'الادخار'),
    h('div', { class: 'svtop' }, h('div', {}, h('small', {}, 'مدّخر'), h('b', {}, L.fmt(A.saved))), h('div', {}, h('small', {}, 'شهرياً'), h('b', {}, L.fmt(mon)))),
    h('p', { class: 'mut' }, 'المدّخر يبقى في حساباتك، محجوزاً لأهدافه: لا يدخل «المتاح للصرف» ولا ينقص ثروتك.'),
    h('div', { class: 'gbigs' }, G.map(goalBig), h('button', { type: 'button', class: 'gbig gadd', onclick: () => { wzReset('goalnew'); go('accts', 'goalnew'); } }, h('b', {}, '+ هدف جديد'), h('small', {}, 'ادخار مفتوح، أو هدف بمبلغ وتاريخ، أو ذهب دوري'))),
    ar ? h('button', { type: 'button', class: 'warch', onclick: () => go('accts', 'archive', { c: 'com' }) }, '🗄 الأرشيف (' + ar + ')') : null); };
WSUB.goal = p => { const g = FPL.goalsAll(S).find(x => x.id === p.id); if (!g || g.del) return h('div', {}, backTo('accts', 'save'), h('p', {}, 'الهدف غير موجود.'));
  const k = L.mkey(L.today()), back = backTo('accts', 'save');
  const moveP = rel => { let n = rel ? g.allocated : Math.max(0, (g.monthly || 0) - (g.month || 0)) || 0; const A = FPL.avail(S);
    const pn = cPanel('gmove', [h('h2', {}, rel ? 'اسحب من «' + g.name + '»' : 'ادّخر في «' + g.name + '»'), h('p', { class: 'askt' }, rel ? 'المبلغ يعود إلى «المتاح للصرف». المال لا يتحرك من حسابك.' : 'يُحجز من «المتاح للصرف» (' + money(A.avail) + '). المال لا يتحرك من حسابك.'),
      amtIn(n || '', '0', v => { n = v; }), h('div', { class: 'askb' }, btn('نعم', () => { if (!(n > 0)) return toast('اكتب المبلغ', true); pn._close('ok'); act(() => L.goalMove(S, { id: g.id, amount: n, release: rel, date: L.today() }), rel ? 'سُحب من الهدف' : 'ادّخرت'); }), btn('لا', () => pn._close('x'), 'alt'))], null, { sticky: true }); };
  let body;
  if (g.t === 'gold') { const P = g.plan, now = P.now;
    body = [sect('', row('كل', g.every === 1 ? 'شهر' : g.every + ' أشهر'), row(g.mode === 'g' ? 'الوزن في كل مرة' : 'المبلغ في كل مرة', g.mode === 'g' ? gramsOf(g.val) : money(g.val)), row('حقّقته', P.hit + ' من ' + P.periods.length),
      now ? (now.buy ? h('p', { class: 'okc' }, '✓ اشتريت لـ ' + mOnly(now.m)) : h('div', {}, h('p', {}, 'هذه المرة (' + mOnly(now.m) + '): هل اشتريت؟'), h('div', { class: 'quick' }, btn('اشتريت', () => { wzReset('pbuy'); go('accts', 'pbuy', { metal: 'G', goal: g.id, gm: now.m }); }, 'mini'),
        btn('لم أشترِ', () => ask('لم تشترِ هذه المرة؟', 'لا يحدث شيء: هدف لم يتحقق هذه المرة، والمبلغ يبقى في سيولتك.', 'نعم', () => toast('حسناً، يتكرر الهدف في موعده القادم')), 'mini alt'))))
        : h('p', { class: 'mut' }, 'الموعد القادم ' + mOnly(P.nextM) + '.')),
      P.periods.length ? sect('السجل', P.periods.slice().reverse().map(x => row(mOnly(x.m), x.buy ? '✓ اشتريت' : '—', x.buy ? '' : 'mut'))) : null]; }
  else body = [sect('', g.t === 'target' ? h('div', { class: 'gdet' }, goalRing(g.pct), h('div', {}, h('b', {}, L.fmt(g.allocated)), h('small', {}, 'من ' + L.fmt(g.target) + ' · ' + g.pct + '%'))) : h('div', { class: 'big' }, L.fmt(g.allocated)),
    row('المطلوب شهرياً', money(g.monthly)), row('هذا الشهر', g.paidMonth ? '✓ ' + money(g.month) : money(g.month || 0) + ' من ' + money(g.monthly)), g.t === 'target' ? row('الموعد', dmy(g.targetDate) + ' (' + g.monthsLeft + ' شهراً)') : null,
    h('div', { class: 'quick' }, btn('ادّخر الآن', () => moveP(false), 'mini'), g.allocated > 0 ? btn('اسحب', () => moveP(true), 'mini alt') : null))];
  return h('div', {}, back, h('h1', {}, g.name), h('p', { class: 'mut' }, GT[g.t][1] + (g.purpose ? ' · ' + g.purpose : '')), ...body,
    sect('', h('div', { class: 'quick' }, consultBtn('goal', g.id), btn('تعديل', () => { wzReset('goaledit:' + g.id); go('accts', 'goaledit', { id: g.id }); }, 'mini alt'),
      g.arch ? btn('إعادته', () => act(() => FPL.goalArchive2(S, g.id, false), 'أُعيد'), 'mini alt') : btn('أرشفة', () => ask('أرشفة «' + g.name + '»؟', g.allocated ? 'يبقى مبلغه (' + money(g.allocated) + ') مدّخراً، وتجده في الأرشيف.' : 'تجده في الأرشيف.', 'نعم', () => act(() => FPL.goalArchive2(S, g.id), 'أُرشف').then(() => go('accts', 'save'))), 'mini alt'),
      btn('حذف', () => ask('حذف «' + g.name + '»؟', g.allocated ? 'اسحب مبلغه أولاً.' : 'يُحذف الهدف.', 'نعم، احذفه', () => act(() => FPL.goalDelete2(S, g.id), 'حُذف').then(r => { if (r !== undefined) go('accts', 'save'); }), { danger: 1 }), 'mini alt')))); };
function goalWizard(key, g) { return wizard({ key, title: g ? 'تعديل ' + g.name : 'هدف ادخار جديد', exit: () => g ? go('accts', 'goal', { id: g.id }) : go('accts', 'save'),
  init: () => g ? { t: g.t, name: g.name, purpose: g.purpose || 'أخرى', monthly: g.monthly, target: g.target, months: g.t === 'target' ? Math.max(1, L.monthsDiff(L.today(), g.targetDate)) : 12, mode: g.mode || 'p', val: g.val, every: g.every || 1, gstr: g.mode === 'g' ? String(g.val / 1000) : '' } : { t: 'open', purpose: 'طوارئ', months: 12, mode: 'p', every: 1 },
  steps: [{ t: 'النوع', body: d => h('div', {}, g ? null : field('نوع الهدف', pick(Object.entries(GT).map(([k, v]) => [k, v[0] + ' ' + v[1]]), d.t, k => { d.t = k; render(); })),
      d.t === 'target' ? field('الغرض', pick(FPL.PURPOSES.map(x => [x, (PURP_IC[x] || '') + ' ' + x]), d.purpose, k => { d.purpose = k; if (!d.name || FPL.PURPOSES.includes(d.name)) d.name = k; render(); })) : null,
      field('الاسم', h('input', { value: d.name || '', placeholder: d.t === 'open' ? 'مثل: ادفع لنفسك أولاً' : d.t === 'gold' ? 'مثل: ذهب كل شهر' : 'مثل: سيارة جديدة', oninput: e => { d.name = e.target.value; } }))),
    check: d => !String(d.name || '').trim() ? 'اكتب اسم الهدف' : null },
  { t: 'المبلغ', body: d => d.t === 'open' ? h('div', {}, field('كم تدّخر كل شهر؟', amtIn(d.monthly, '0', n => { d.monthly = n; })), h('p', { class: 'mut' }, 'بلا تاريخ نهاية. تراجعه متى شئت.'))
      : d.t === 'target' ? h('div', {}, field('المبلغ الذي تريده في النهاية', amtIn(d.target, '0', n => { d.target = n; render(); })), field('خلال كم شهراً؟', h('div', {}, stepper(d.months, 1, 600, v => { d.months = v; render(); }), pick([[3, '3'], [6, '6'], [12, '12'], [24, '24'], [36, '36']], d.months, k => { d.months = k; render(); }))),
          d.target ? h('p', { class: 'gcalc' }, 'تحتاج ' + money(Math.ceil(d.target / d.months)) + ' كل شهر حتى ' + dmy(L.addMonths(L.today(), d.months))) : null)
      : h('div', {}, field('كيف تشتري؟', pick([['p', 'بسعر معيّن'], ['g', 'بالغرام']], d.mode, k => { d.mode = k; render(); })),
          d.mode === 'g' ? field('كم غراماً في كل مرة؟', decIn(d.gstr, 3, 'مثل 2.5', v => { d.gstr = v; })) : field('كم تدفع في كل مرة؟', amtIn(d.val, '0', n => { d.val = n; })),
          field('كل كم شهر؟', h('div', { class: 'evring' }, Array.from({ length: 12 }, (_, i) => i + 1).map(n => h('button', { type: 'button', class: 'evb' + (d.every === n ? ' on' : ''), style: '--a:' + (n * 30) + 'deg', onclick: () => { d.every = n; render(); } }, String(n))), h('b', { class: 'evc' }, d.every === 1 ? 'كل شهر' : 'كل ' + d.every + ' أشهر'))),
          h('p', { class: 'mut' }, 'للتتبع فقط: لا يُخصم شيء. عند الشراء تضغط «اشتريت» فتسجّل القطعة في المعادن بمبلغها الفعلي.')),
    check: d => { if (d.t === 'open' && !(d.monthly > 0)) return 'اكتب المبلغ الشهري'; if (d.t === 'target' && !(d.target > 0)) return 'اكتب المبلغ'; if (d.t === 'gold') { if (d.mode === 'g') { try { if (!(L.parseAmount(d.gstr || '0', 3) > 0)) return 'اكتب الوزن'; } catch (e) { return e.message; } } else if (!(d.val > 0)) return 'اكتب المبلغ'; } return null; } }],
  consult: d => { const m = d.t === 'open' ? d.monthly : d.t === 'target' && d.target ? Math.ceil(d.target / d.months) : 0; return m ? consultCommit(m, { title: d.name || 'هدف', kind: 'save' }) : null; },
  finish: async d => { const o = { t: d.t, name: String(d.name).trim(), purpose: d.purpose, monthly: d.monthly, target: d.target, months: d.months, mode: d.mode, val: d.t === 'gold' ? (d.mode === 'g' ? L.parseAmount(d.gstr, 3) : d.val) : undefined, every: d.every };
    const r = await act(() => g ? (FPL.goalEdit2(S, g.id, o), g.id) : FPL.goalNew2(S, o), g ? 'حُفظ التعديل' : 'أُنشئ الهدف'); if (r) { go('accts', 'goal', { id: r }); return true; } return false; } }); }
WSUB.goalnew = () => goalWizard('goalnew');
WSUB.goaledit = p => { const g = S.x.goalsDef.find(x => x.id === p.id); return g ? goalWizard('goaledit:' + g.id, g) : h('p', {}, 'الهدف غير موجود.'); };
// ---------- مسارات قديمة تُحوَّل إلى أماكنها الجديدة (روابط محفوظة في الشروح أو التنبيهات أو «اسأل فلوسي») ----------
[['goals', () => go('accts', 'save')], ['pyf', () => go('accts', 'save')], ['recurring', () => go('ops', null, { kind: 'income' })], ['payday', () => go('ops', null, { kind: S.x.round ? 'round' : 'income' })],
  ['monthrecon', () => go('accts', 'recon', {})], ['debts', () => { const d = view.p.id && L.debts(S).find(x => x.id === view.p.id); d ? go('accts', 'person', { name: d.person }) : go('accts'); }],
  ['reports', () => go('insights', 'wrap', { tab: view.p.tab === 'year' ? 'year' : view.p.tab === 'limits' ? 'limits' : 'month' })]]
  .forEach(([k, f]) => { const e = MORE.find(x => x[0] === k); if (e) e[2] = () => { setTimeout(() => { BACKNAV = false; f(); }, 0); return h('p', { class: 'mut' }, '…'); }; });
// ---------- الرصيد الافتتاحي (أول مرة): ثلاث خطوات بدل الاستمارة ----------
// حساباتك وكم فيها ← سعر الدولار (إن وُجد دولار) ← التاريخ والمراجعة. لا يُحسب دخلاً (L.opening كما هو).
function openingWizard() { const kept = Object.values(S.acc).filter(a => a.name && a.type && L.TYPES[a.type] && a.kind === 'asset' && a.liquid && !a.metal && !a.debt && !S.post.some(p => p.a === a.id)); // حسابات بقيت بعد «تصفير الأرقام»
  const st = wzState('opening', () => ({ date: L.today(), rate: S.x.rates.length ? String(S.rate / 100) : '', rows: kept.length ? kept.map(a => ({ name: a.name, type: a.type, cur: a.cur || 'IQD', v: '' })) : [{ name: 'نقد', type: 'asset_cash', cur: 'IQD', v: '' }, { name: 'فيزا', type: 'visa', cur: 'IQD', v: '' }, { name: 'دولار', type: 'asset_cash', cur: 'USD', v: '' }] })), d = st.d;
  const usdRows = () => d.rows.filter(r => r.cur === 'USD' && r.v && +r.v > 0), filled = () => d.rows.filter(r => r.v && +r.v > 0 && String(r.name).trim());
  const TY = [['asset_cash', 'نقد'], ['visa', 'فيزا'], ['wallet', 'محفظة']].filter(([k]) => typeOn(k));
  return wizard({ key: 'opening', title: 'ما تملكه اليوم', exit: () => go('home'), finishLabel: 'سجّل وابدأ',
    steps: [{ t: 'حساباتك', body: () => h('div', {}, h('p', { class: 'mut' }, 'كم عندك الآن في كل حساب؟ لا يُحسب دخلاً. اترك ما لا تملكه فارغاً. الذهب والراتب بعد هذه الخطوة.'),
        d.rows.map((r, i) => h('div', { class: 'orow5' }, h('input', { value: r.name, placeholder: 'اسم الحساب', oninput: e => { r.name = e.target.value; } }),
          r.cur === 'USD' ? decIn(r.v, 2, '$ 0.00', v => { r.v = v; }) : amtIn(r.v ? +r.v : '', 'د.ع 0', n => { r.v = n ? String(n) : ''; }),
          h('div', { class: 'orowc' }, pick(TY, r.type, k => { r.type = k; render(); }), pick([['IQD', 'دينار'], ['USD', 'دولار']], r.cur, k => { r.cur = k; r.v = ''; render(); }), d.rows.length > 1 ? btn('حذف', () => { d.rows.splice(i, 1); render(); }, 'alt mini') : null))),
        btn('+ حساب آخر', () => { d.rows.push({ name: '', type: 'asset_cash', cur: 'IQD', v: '' }); render(); }, 'alt mini')),
      check: () => { if (!filled().length) return 'اكتب رصيد حساب واحد على الأقل'; const n = filled().map(r => r.name.trim()); return new Set(n).size !== n.length ? 'اسمان متكرران' : null; } },
    { t: 'سعر الدولار', body: () => usdRows().length ? h('div', {}, field('كم دينار يساوي 100 دولار اليوم؟', decIn(d.rate, 2, 'مثال: 150000', v => { d.rate = v; })), nabdRateBtn(v => { d.rate = String(v); render(); }, 'ضعه في الخانة'),
        h('p', { class: 'mut' }, 'يُعتمد بتاريخ البدء. ودولارك يُحسب بمتوسط هذا السعر حتى تشتري أو تبيع.')) : h('p', { class: 'mut' }, 'لا دولار في حساباتك: لا حاجة لسعر الصرف الآن.'),
      check: () => { if (!usdRows().length) return null; try { return L.parseAmount(d.rate || '0', 2) > 0 ? null : 'اكتب سعر الصرف'; } catch (e) { return e.message; } } },
    { t: 'المراجعة', body: () => h('div', {}, field('تاريخ البدء', h('input', { type: 'date', value: d.date, max: L.today(), onchange: e => { d.date = e.target.value || L.today(); } })),
        h('div', { class: 'wzsum' }, filled().map(r => row(r.name, r.cur === 'USD' ? L.fmtUsd(L.parseAmount(r.v, 2)) : money(+r.v)))), h('p', { class: 'mut' }, 'بعدها: «دخل» ← «+ دخل» ← «دخل ثابت» لراتبك، و«أموالي» ← المعادن لذهبك.')) }],
    finish: async () => { const data = filled().map(r => ({ name: r.name.trim(), type: r.type, cur: r.cur, amount: r.cur === 'USD' ? L.parseAmount(r.v, 2) : +r.v, r: r.cur === 'USD' ? L.parseAmount(d.rate, 2) : null }));
      const ok = await act(() => { if (usdRows().length) L.setRate(S, d.date, L.parseAmount(d.rate, 2)); L.opening(S, d.date, data); return true; }, 'سُجّل. الآن أضف دخلك الثابت وذهبك');
      if (ok && S.x.openDate) { go('home'); return true; } return false; } }); }
