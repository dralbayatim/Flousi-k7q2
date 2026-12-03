'use strict';
// فلوسي f1-v5 — منطق الإصدار الجديد (بلا واجهة): الدخل الثابت، إغلاق الشهر، الجمعيات، الأقساط، الادخار وأهدافه، الالتزامات المستحقة، المتاح للصرف، بيع الأصول، والترحيل.
// يبني فوق engine.js وlogic.js ولا يغيّر معادلاتهما. كل عملية مالية قيد متوازن عبر L.income / L.expense / E.post، وكل مجموعة عمليات داخل E.atomic.
// القواعد المعتمدة (flousi/terms، flousi/associations-spec، flousi/commitments-ui — 3 ديسمبر 2026):
//  • قسط الجمعية في شهر غيرك مصروف. في شهرك لا تدفع، وتستلم: (الحصيلة × حصة صفّك) − (القسط × أسهمك). الصافي على الدورة صفر.
//  • القسط من محل أو شركة مصروف عند دفعه، ولا يُطرح من الثروة قبل ذلك. الدين الشخصي في «أموالي» (FL.debt*).
//  • الادخار تخصيص داخل السيولة (S.goals) فلا يغيّر الثروة. الذهب الدوري هدف للتتبع: «اشتريت» شراء قطعة من السيولة بمبلغها الفعلي.
//  • المتاح للصرف = السيولة − المخصص للأهداف − الالتزامات المستحقة هذا الشهر ولم تُدفع.
const FPL = (() => {
  const E = typeof FE !== 'undefined' ? FE : require('./engine.js'), L = typeof FL !== 'undefined' ? FL : require('./logic.js');
  const okMonth = k => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(k));
  const mAdd = (k, n) => L.addMonths(k + '-01', n).slice(0, 7);
  const mDiff = (a, b) => L.monthsDiff(a + '-01', b + '-01');
  const need = (v, m) => { v = String(v == null ? '' : v).trim(); if (!v) throw new Error(m); return v; };
  const posInt = (n, m) => { if (!Number.isSafeInteger(n) || n <= 0) throw new Error(m || 'المبلغ يجب أن يكون موجباً'); return n; };
  const date = d => { if (!E.okDate(d)) throw new Error('تاريخ غير صالح'); return d; };
  const liveTx = (S, f) => S.tx.filter(t => !t.voided && !t.reverses && t.meta && f(t.meta, t));
  const iqCash = (S, id) => { const a = cashAcc(S, id); if (a.cur !== 'IQD') throw new Error('الجمعيات والأقساط تُدفع وتُستلم من حساب بالدينار'); return a; };
  const cashAcc = (S, id) => { const a = S.acc[id]; if (!a || a.kind !== 'asset' || a.metal || a.debt || a.jam || a.type === 'stock' || a.type === 'other' || !a.liquid) throw new Error('اختر حساباً من السيولة'); return a; };
  const dayIn = (k, day) => k + '-' + String(Math.min(Math.max(1, day | 0), +L.monthEnd(k).slice(8))).padStart(2, '0');

  // ===================== الترحيل إلى f1-v5 (مرة واحدة، بلا فقدان) =====================
  // يُستدعى من FL.init، فيعمل عند كل تحميل للبيانات ويخرج فوراً إن سبق تنفيذه. حتمي: نفس البيانات تعطي النتيجة نفسها.
  function migrate(S) {
    const X = S.x; if (!X) return S;
    [['c_jam', 'expense', 'جمعيات', 'ثابتة'], ['c_inst', 'expense', 'أقساط', 'ثابتة'], ['inc_jam', 'income', 'قبض جمعية'], ['pnla', 'pnlm', 'أرباح وخسائر الأصول المحققة']]
      .forEach(([id, k, n, g]) => { if (!S.acc[id]) { E.addAcc(S, id, k); S.acc[id].name = n; if (g) S.acc[id].group = g; } });
    ['incs', 'insts', 'consults'].forEach(k => { if (!Array.isArray(X[k])) X[k] = []; });
    if (!X.closed || typeof X.closed !== 'object') X.closed = {};
    if (X.round === undefined) X.round = null;
    if (X.v5) return S;
    X.v5 = 1;
    // المتكرر من نوع الدخل ← بطاقات الدخل الثابت (بالاسم والمبلغ والحساب واليوم وآخر شهر استُلم)
    (X.recur || []).filter(r => r.kind === 'income').forEach(r => { X.incs.push({ id: 'i' + X.seq++, name: r.name, amount: r.amount, acct: r.acct, src: r.src || 'inc_salary', day: r.day, last: r.last || null, active: r.active !== false, salary: !!r.salary, hist: [], from: r.id }); });
    // المتكرر من نوع المصروف ← قسط شهري مفتوح (بلا عدد) بفئته نفسها. الشهر الذي سُجّل فيه يُعدّ مدفوعاً
    (X.recur || []).filter(r => r.kind === 'expense').forEach(r => { X.insts.push({ id: 'n' + X.seq++, name: r.name, place: '', kind: 'm', amount: r.amount, n: null, start: (r.last || L.mkey(L.today())) + '-' + String(r.day || 1).padStart(2, '0'), day: r.day || 1, acct: r.acct, cat: r.cat || 'c_inst', pre: r.last ? [r.last] : [], active: r.active !== false, from: r.id }); });
    X.recur = [];
    // الأهداف القديمة أهداف «بمبلغ وتاريخ»
    (X.goalsDef || []).forEach(g => { if (!g.t) g.t = 'target'; });
    // «ادفع لنفسك أولاً» صار هدف «ادخار مفتوح» بالمبلغ الشهري نفسه (أو بنسبته من الراتب الثابت)
    const P = X.set && X.set.pyf; if (P && !P.never && (P.amt || P.pct)) { const sal = X.incs.find(i => i.salary) || X.incs[0], m = P.mode === 'amt' && P.amt ? P.amt : sal && P.pct ? Math.round(sal.amount * P.pct / 100 / 1000) * 1000 : P.amt || 0;
      if (m > 0) X.goalsDef.push({ id: 'g' + X.seq++, t: 'open', name: 'ادفع لنفسك أولاً', monthly: m, created: L.today(), priority: 1, kind: 'long', skipped: 0 }); }
    return S;
  }

  // ===================== الدخل الثابت =====================
  // كل مصدر بطاقة: اسم، مبلغ، حساب الإيداع (نقد أو فيزا أو دولار)، يوم الاستلام. الاستلام يدوي دائماً بـ«استلمت» ويبدأ إغلاق الشهر.
  function incNew(S, o) { const name = need(o.name, 'اسم المصدر مطلوب'); const a = cashAcc(S, o.acct); posInt(o.amount);
    if (!Number.isInteger(o.day) || o.day < 1 || o.day > 31) throw new Error('يوم الاستلام من 1 إلى 31');
    if (S.x.incs.some(i => !i.arch && i.name === name)) throw new Error('يوجد مصدر بهذا الاسم');
    const src = 'ins' + S.x.seq++; E.addAcc(S, src, 'income'); S.acc[src].name = name;
    const id = 'i' + S.x.seq++; S.x.incs.push({ id, name, amount: o.amount, acct: o.acct, src, day: o.day, last: null, active: true, salary: !!o.salary, hist: [], cur: a.cur }); return id; }
  function incEdit(S, id, o) { const i = S.x.incs.find(x => x.id === id); if (!i) throw new Error('مصدر غير معروف');
    if (o.name != null) { const n = need(o.name, 'اسم المصدر مطلوب'); if (S.x.incs.some(x => x !== i && !x.arch && x.name === n)) throw new Error('يوجد مصدر بهذا الاسم'); i.name = n; if (S.acc[i.src] && /^ins\d+$/.test(i.src)) S.acc[i.src].name = n; }
    if (o.amount != null) i.amount = posInt(o.amount); if (o.acct != null) { cashAcc(S, o.acct); i.acct = o.acct; }
    if (o.day != null) { if (!Number.isInteger(o.day) || o.day < 1 || o.day > 31) throw new Error('يوم الاستلام من 1 إلى 31'); i.day = o.day; } }
  const incArchive = (S, id, on = true) => { const i = S.x.incs.find(x => x.id === id); if (!i) throw new Error('مصدر غير معروف'); if (on) { i.arch = L.today(); i.active = false; } else { delete i.arch; i.active = true; } };
  function incDelete(S, id) { const i = S.x.incs.find(x => x.id === id); if (!i) throw new Error('مصدر غير معروف');
    if (S.x.round && S.x.round.inc === id) throw new Error('إغلاق الشهر لهذا المصدر لم يكتمل. أكمله أو ألغِه أولاً');
    if (liveTx(S, m => m.inc === id).length) return incArchive(S, id); S.x.incs = S.x.incs.filter(x => x !== i); } // ما له عمليات يُؤرشَف ولا يُحذف
  // الموعد القادم: هذا الشهر إن لم يُستلم، وإلا الشهر التالي. الترتيب بالأقرب موعداً (لا يُعدَّل يدوياً)
  function incView(S, today = L.today()) { const k = L.mkey(today);
    return S.x.incs.filter(i => !i.arch).map(i => { const got = i.last === k, due = dayIn(got ? mAdd(k, 1) : k, i.day), days = Math.round((Date.parse(due) - Date.parse(today)) / 864e5);
      return { ...i, cur: S.acc[i.acct] ? S.acc[i.acct].cur : 'IQD', got, due, days, today: !got && days <= 0, late: !got && days < 0 }; })
      .sort((a, b) => (a.got - b.got) || a.days - b.days || (a.name < b.name ? -1 : 1)); }
  // تعلّم يوم الاستلام: ثلاثة استلامات متتالية في اليوم نفسه (المختلف عن المسجّل) تنقل الموعد إليه
  function incLearn(i, d) { i.hist = (i.hist || []).concat([+d.slice(8)]).slice(-3); if (i.hist.length === 3 && i.hist.every(x => x === i.hist[0]) && i.hist[0] !== i.day) { const from = i.day; i.day = i.hist[0]; return { from, to: i.day }; } return null; }

  // ===================== الجمعيات (النموذج الجديد v:2) =====================
  // members: [{ name, sh: 1 | 2 | 0.5, partner? }] بترتيب الاستلام. سهمان = شهران متتاليان. نصف السهم = صف واحد يتقاسمه اسمان.
  // me: رقم صفّك (من 0). start: شهر أول مستلم. s: قسط السهم الكامل شهرياً.
  const isV2 = j => j && j.v === 2;
  function jamSlots(j) { const out = []; j.members.forEach((m, r) => { const n = m.sh === 2 ? 2 : 1; for (let q = 0; q < n; q++) out.push({ r, names: m.sh === 0.5 ? [m.name, m.partner || ''] : [m.name], half: m.sh === 0.5 }); });
    return out.map((x, i) => ({ ...x, i, m: mAdd(j.start, i), mine: x.r === j.me })); }
  const jamMe = j => j.members[j.me] || { sh: 1 };
  const jamPayAmt = j => Math.round(j.s * jamMe(j).sh); // قسطك في كل شهر لغيرك = أسهمك × قسط السهم
  const jamRecvAmt = j => { const N = jamSlots(j).length, f = jamMe(j).sh === 0.5 ? 0.5 : 1; return Math.round(f * N * j.s) - jamPayAmt(j); };
  function jamCheck(o) { const name = need(o.name, 'اسم الجمعية مطلوب'); posInt(o.s, 'قسط السهم يجب أن يكون موجباً');
    if (!Array.isArray(o.members) || o.members.length < 1 || o.members.length > 25) throw new Error('عدد المشتركين من 1 إلى 25');
    o.members.forEach((m, i) => { need(m.name, 'اكتب اسم المشترك ' + (i + 1)); if (![1, 2, 0.5].includes(m.sh)) throw new Error('السهم: 1 أو 2 أو نصف'); if (m.sh === 0.5) need(m.partner, 'اكتب اسم شريك نصف السهم في الصف ' + (i + 1)); });
    if (!Number.isInteger(o.me) || o.me < 0 || o.me >= o.members.length) throw new Error('اختر رقم صفّك'); if (!okMonth(o.start)) throw new Error('شهر البدء غير صالح'); return name; }
  function jamNew2(S, o) { const name = jamCheck(o);
    const id = 'j' + S.x.seq++, k0 = L.mkey(L.today()), pre = Array.isArray(o.pre) ? o.pre.slice() : jamSlots({ members: o.members, me: o.me, start: o.start }).filter(x => x.m < k0).map(x => x.i); // الأشهر قبل التسجيل: دُفعت أو استُلمت خارج التطبيق
    S.x.jams.push({ id, v: 2, name, s: o.s, pre, members: o.members.map(m => ({ name: String(m.name).trim(), sh: m.sh, ...(m.sh === 0.5 ? { partner: String(m.partner).trim() } : {}) })), me: o.me, start: o.start, created: L.today() }); return id; }
  function jamInfo(S, j, today = L.today()) { const k = L.mkey(today), sl = jamSlots(j), T = liveTx(S, m => m.jam === j.id), by = {};
    T.forEach(t => { by[t.meta.slot] = t; }); const pre = new Set(j.pre || []);
    const slots = sl.map(x => ({ ...x, tx: by[x.i] ? by[x.i].id : null, pre: !by[x.i] && pre.has(x.i), done: !!by[x.i] || pre.has(x.i), past: x.m < k, now: x.m === k }));
    const mine = slots.filter(x => x.mine), cur = slots.find(x => x.now) || null, others = slots.filter(x => !x.mine);
    const owe = others.filter(x => !x.done && x.m <= k), paid = others.filter(x => x.done).length, recv = mine.filter(x => x.done).length;
    const nextRecv = mine.find(x => !x.done) || null, end = sl.length ? sl[sl.length - 1].m : j.start;
    return { ...j, slots, N: sl.length, pay: jamPayAmt(j), recv: jamRecvAmt(j), pot: sl.length * j.s, cur, mine, nextRecv, owe, oweSum: owe.length * jamPayAmt(j), paid, toPay: others.length - paid,
      paidSum: paid * jamPayAmt(j), leftSum: (others.length - paid) * jamPayAmt(j), received: recv > 0, allRecv: recv === mine.length, end, ended: k > end, done: k > end && !owe.length && recv === mine.length,
      paidNow: cur ? (cur.mine ? null : cur.done) : null, recvNow: !!(cur && cur.mine && !cur.done) }; }
  const jamOf = (S, id) => { const j = S.x.jams.find(x => x.id === id); if (!j) throw new Error('جمعية غير معروفة'); if (!isV2(j)) throw new Error('هذه جمعية بالنظام القديم'); return j; };
  function jamPay2(S, o) { const j = jamOf(S, o.id), x = jamInfo(S, j).slots[o.slot]; if (!x) throw new Error('شهر غير موجود في الجمعية'); date(o.date); iqCash(S, o.acct);
    if (x.mine) throw new Error('هذا شهرك: لا تدفع فيه، بل تستلم'); if (x.done) throw new Error('دفعتَ لهذا الشهر من قبل');
    return L.expense(S, { date: o.date, acct: o.acct, cat: 'c_jam', amount: jamPayAmt(j), r: o.r, note: j.name + ' ← ' + x.names.filter(Boolean).join(' و'), meta: { jam: j.id, slot: x.i } }); }
  function jamRecv2(S, o) { const j = jamOf(S, o.id), x = jamInfo(S, j).slots[o.slot]; if (!x) throw new Error('شهر غير موجود في الجمعية'); date(o.date); iqCash(S, o.acct);
    if (!x.mine) throw new Error('هذا ليس شهر استلامك'); if (x.done) throw new Error('استلمتَ هذا الشهر من قبل'); const a = jamRecvAmt(j); if (a <= 0) throw new Error('لا يبقى مبلغ تستلمه');
    return L.income(S, { date: o.date, acct: o.acct, src: 'inc_jam', amount: a, r: o.r, note: 'استلام ' + j.name, meta: { jam: j.id, slot: x.i } }); }
  // تعديل الجمعية. تغيير القسط يسري على كل الأشهر: كل دفعة واستلام مسجّلان يُعكسان ويُعاد تسجيلهما بتاريخيهما بالمبلغ الجديد
  function jamEdit2(S, id, o) { const j = jamOf(S, id), nx = { name: o.name != null ? o.name : j.name, s: o.s != null ? o.s : j.s, members: o.members || j.members, me: o.me != null ? o.me : j.me, start: o.start || j.start }; jamCheck(nx);
    return E.atomic(S, () => { const old = liveTx(S, m => m.jam === id);
      const ng = { ...j, ...nx, name: String(nx.name).trim(), members: nx.members.map(m => ({ name: String(m.name).trim(), sh: m.sh, ...(m.sh === 0.5 ? { partner: String(m.partner).trim() } : {}) })) }, sl = jamSlots(ng);
      old.forEach(t => { const x = sl[t.meta.slot]; if (!x) throw new Error('بالترتيب الجديد يختفي شهر سجّلت له دفعة أو استلاماً. تراجع عن تلك العملية أولاً');
        const isRecv = t.type === 'income'; if (isRecv !== x.mine) throw new Error('بالترتيب الجديد يتغيّر صاحب شهر سجّلت له ' + (isRecv ? 'استلاماً' : 'دفعة') + '. تراجع عنها أولاً'); });
      Object.assign(j, ng);
      old.forEach(t => { const ps = S.post.filter(p => p.tx === t.id), cash = ps.find(p => S.acc[p.a].kind === 'asset'), want = t.type === 'income' ? jamRecvAmt(j) : jamPayAmt(j);
        const usd = S.acc[cash.a].cur === 'USD', cur = usd ? Math.abs(cash.n) : Math.abs(cash.iqd); if (!usd && cur === want) return; if (usd) return; // حساب الدولار: لا يُعاد تسجيله تلقائياً
        E.reverse(S, t.id, t.date); const o2 = { date: t.date, acct: cash.a, amount: want, note: t.note, meta: { ...t.meta } };
        if (t.type === 'income') L.income(S, { ...o2, src: 'inc_jam' }); else L.expense(S, { ...o2, cat: 'c_jam' }); }); }); }
  const jamArchive = (S, id, on = true) => { const j = S.x.jams.find(x => x.id === id); if (!j) throw new Error('جمعية غير معروفة'); if (on) j.arch = L.today(); else delete j.arch; };
  function jamDelete(S, id) { const j = S.x.jams.find(x => x.id === id); if (!j) throw new Error('جمعية غير معروفة'); if (!isV2(j)) throw new Error('الجمعية القديمة تُؤرشَف فقط');
    if (liveTx(S, m => m.jam === id).length) throw new Error('للجمعية دفعات مسجّلة: أرشفها بدل الحذف'); S.x.jams = S.x.jams.filter(x => x !== j); }

  // ===================== الأقساط (محل، شركة، مكان) =====================
  // kind: m شهري | y سنوي. n: عدد الأقساط (null = مفتوح بلا نهاية، مثل اشتراك). start: تاريخ أول قسط. الدفع مصروف بفئة «أقساط» (أو فئته القديمة)
  const instKeys = (q, upto) => { const s0 = L.mkey(q.start), step = q.kind === 'y' ? 12 : 1, out = []; for (let i = 0; i < 600 && (q.n == null || i < q.n); i++) { const k = mAdd(s0, i * step); if (k > upto) break; out.push(k); } return out; };
  function instNew(S, o) { const name = need(o.name, 'اسم القسط مطلوب'); posInt(o.amount); date(o.start); if (o.kind !== 'm' && o.kind !== 'y') throw new Error('نوع القسط: شهري أو سنوي');
    if (o.n != null && (!Number.isInteger(o.n) || o.n < 1 || o.n > 600)) throw new Error('عدد الأقساط غير صالح'); if (o.acct) cashAcc(S, o.acct);
    const id = 'n' + S.x.seq++, q = { id, name, place: String(o.place || '').trim(), kind: o.kind, amount: o.amount, n: o.n == null ? null : o.n, start: o.start, day: +o.start.slice(8), acct: o.acct || null, cat: 'c_inst', pre: [], active: true, created: L.today() };
    q.pre = Array.isArray(o.pre) ? o.pre.slice() : instKeys(q, L.prevMonth(L.mkey(L.today()))); // الأقساط قبل هذا الشهر: دُفعت قبل التسجيل
    S.x.insts.push(q); return id; }
  function instInfo(S, q, today = L.today()) { const k = L.mkey(today), T = liveTx(S, m => m.inst === q.id), paid = new Set([...(q.pre || []), ...T.map(t => t.meta.m)]);
    const all = instKeys(q, '9999-12'), due = instKeys(q, k), owe = due.filter(m => !paid.has(m)), cnt = all.filter(m => paid.has(m)).length;
    const next = all.find(m => !paid.has(m)) || null, end = q.n != null ? all[all.length - 1] : null;
    return { ...q, paidN: cnt, leftN: q.n != null ? q.n - cnt : null, leftSum: q.n != null ? (q.n - cnt) * q.amount : null, owe, oweSum: owe.length * q.amount, next, nextDate: next ? dayIn(next, q.day) : null, end,
      dueNow: owe.includes(k), done: q.n != null && cnt >= q.n, paidNow: paid.has(k) }; }
  const instOf = (S, id) => { const q = S.x.insts.find(x => x.id === id); if (!q) throw new Error('قسط غير معروف'); return q; };
  function instPay(S, o) { const q = instOf(S, o.id), I = instInfo(S, q); date(o.date); iqCash(S, o.acct); if (!okMonth(o.m)) throw new Error('شهر غير صالح');
    if (!instKeys(q, '9999-12').includes(o.m)) throw new Error('لا قسط في هذا الشهر'); if ((q.pre || []).includes(o.m) || liveTx(S, m => m.inst === q.id && m.m === o.m).length) throw new Error('دُفع قسط هذا الشهر من قبل');
    if (I.done) throw new Error('سُدّدت كل الأقساط');
    return L.expense(S, { date: o.date, acct: o.acct, cat: S.acc[q.cat] && S.acc[q.cat].kind === 'expense' ? q.cat : 'c_inst', amount: q.amount, r: o.r, note: q.name + (q.place ? ' · ' + q.place : ''), meta: { inst: q.id, m: o.m } }); }
  function instEdit(S, id, o) { const q = instOf(S, id); if (o.name != null) q.name = need(o.name, 'اسم القسط مطلوب'); if (o.place != null) q.place = String(o.place).trim();
    if (o.amount != null) q.amount = posInt(o.amount); if (o.kind) { if (o.kind !== 'm' && o.kind !== 'y') throw new Error('نوع القسط: شهري أو سنوي'); q.kind = o.kind; }
    if (o.n !== undefined) { if (o.n != null && (!Number.isInteger(o.n) || o.n < 1 || o.n > 600)) throw new Error('عدد الأقساط غير صالح'); q.n = o.n; }
    if (o.start) { date(o.start); q.start = o.start; q.day = +o.start.slice(8); } if (o.acct !== undefined) { if (o.acct) cashAcc(S, o.acct); q.acct = o.acct || null; } }
  const instArchive = (S, id, on = true) => { const q = instOf(S, id); if (on) { q.arch = L.today(); q.active = false; } else { delete q.arch; q.active = true; } };
  function instDelete(S, id) { const q = instOf(S, id); if (liveTx(S, m => m.inst === id).length) return instArchive(S, id); S.x.insts = S.x.insts.filter(x => x !== q); }

  // ===================== الادخار: صندوق واحد وأهداف متعددة =====================
  // t: open (مبلغ شهري بلا نهاية) | target (مبلغ وتاريخ، يُقسَّم شهرياً) | gold (ذهب دوري للتتبع: بالغرام أو بالسعر، كل k أشهر)
  const PURPOSES = ['طوارئ', 'سيارة', 'أرض', 'صيانة بيت', 'قسط', 'أخرى'];
  const gAlloc = (S, id) => S.goals.filter(x => x.name === id).reduce((s, x) => s + x.amount, 0);
  const gMonth = (S, id, k) => S.goals.filter(x => x.name === id && x.amount > 0 && x.date && L.mkey(x.date) === k).reduce((s, x) => s + x.amount, 0);
  function goalNew2(S, o) { const name = need(o.name, 'اسم الهدف مطلوب'), id = 'g' + S.x.seq++, today = L.today(), base = { id, name, created: today, priority: 2, kind: 'long', skipped: 0 };
    if (o.t === 'open') { posInt(o.monthly, 'المبلغ الشهري يجب أن يكون موجباً'); S.x.goalsDef.push({ ...base, t: 'open', monthly: o.monthly }); return id; }
    if (o.t === 'target') { posInt(o.target, 'المبلغ المستهدف يجب أن يكون موجباً'); if (!Number.isInteger(o.months) || o.months < 1 || o.months > 600) throw new Error('المدة بالأشهر من 1 إلى 600');
      S.x.goalsDef.push({ ...base, t: 'target', purpose: PURPOSES.includes(o.purpose) ? o.purpose : 'أخرى', target: o.target, targetDate: L.addMonths(today, o.months), kind: o.months <= 12 ? 'short' : 'long', priority: o.purpose === 'طوارئ' ? 1 : 2 }); return id; }
    if (o.t === 'gold') { if (o.mode !== 'g' && o.mode !== 'p') throw new Error('اختر: بالغرام أو بسعر معيّن'); if (!(o.val > 0) || (o.mode === 'p' && !Number.isSafeInteger(o.val)) || (o.mode === 'g' && !Number.isSafeInteger(o.val))) throw new Error(o.mode === 'g' ? 'اكتب الوزن' : 'اكتب المبلغ');
      if (!Number.isInteger(o.every) || o.every < 1 || o.every > 12) throw new Error('كل كم شهر: من 1 إلى 12'); S.x.goalsDef.push({ ...base, t: 'gold', mode: o.mode, val: o.val, every: o.every, start: L.mkey(today), buys: [] }); return id; }
    throw new Error('نوع الهدف غير صالح'); }
  // الذهب الدوري: أشهر الشراء المطلوبة من شهر البدء كل every، وحالة كل منها (اشتريت أم لا)
  function goldPlan(g, today = L.today()) { const k = L.mkey(today), out = []; for (let i = 0; i < 600; i++) { const m = mAdd(g.start, i * g.every); if (m > k) break; out.push({ m, buy: (g.buys || []).find(b => b.m === m) || null }); }
    const last = out[out.length - 1], next = last && last.m === k ? last : null; return { periods: out, now: next, nextM: next ? k : mAdd(g.start, Math.ceil(Math.max(0, mDiff(g.start, k)) / g.every) * g.every), hit: out.filter(x => x.buy).length }; }
  function goalsAll(S, today = L.today()) { const k = L.mkey(today);
    return S.x.goalsDef.map(g => { const t = g.t || 'target', a = g.cur === 'USD' ? 0 : gAlloc(S, g.id), month = gMonth(S, g.id, k);
      if (t === 'open') return { ...g, t, allocated: a, monthly: g.monthly, month, paidMonth: month >= g.monthly, pct: null };
      if (t === 'gold') { const P = goldPlan(g, today); return { ...g, t, allocated: a, monthly: 0, plan: P, month: 0, paidMonth: !P.now || !!P.now.buy }; }
      const left = Math.max(1, L.monthsDiff(today, g.targetDate)), rem = Math.max(0, g.target - (g.cur === 'USD' ? 0 : a)), rem0 = Math.max(0, g.target - (g.cur === 'USD' ? 0 : a - month)), monthly = g.cur === 'USD' ? 0 : Math.ceil(rem0 / left); // القسط الشهري من المتبقي في أول الشهر، فلا يتغير بما خُصّص خلاله
      return { ...g, t, allocated: a, remaining: rem, monthly, month, paidMonth: monthly === 0 || month >= monthly, pct: Math.min(100, Math.floor(a * 100 / g.target)), done: a >= g.target, monthsLeft: left }; }); }
  const goalOf = (S, id) => { const g = S.x.goalsDef.find(x => x.id === id); if (!g) throw new Error('هدف غير معروف'); return g; };
  // تعديل المبلغ الشهري أو المستهدف: يسري على الأشهر القادمة فقط (ما خُصّص لا يتغير)
  function goalEdit2(S, id, o) { const g = goalOf(S, id); if (o.name != null) g.name = need(o.name, 'اسم الهدف مطلوب');
    if (g.t === 'open' && o.monthly != null) g.monthly = posInt(o.monthly, 'المبلغ الشهري يجب أن يكون موجباً');
    if (g.t === 'target') { if (o.target != null) g.target = posInt(o.target, 'المبلغ المستهدف يجب أن يكون موجباً'); if (o.months != null) { if (!Number.isInteger(o.months) || o.months < 1 || o.months > 600) throw new Error('المدة بالأشهر من 1 إلى 600'); g.targetDate = L.addMonths(L.today(), o.months); } if (o.purpose && PURPOSES.includes(o.purpose)) g.purpose = o.purpose; }
    if (g.t === 'gold') { if (o.mode) { if (o.mode !== 'g' && o.mode !== 'p') throw new Error('اختر: بالغرام أو بسعر معيّن'); g.mode = o.mode; } if (o.val != null) g.val = posInt(o.val, 'القيمة يجب أن تكون موجبة'); if (o.every != null) { if (!Number.isInteger(o.every) || o.every < 1 || o.every > 12) throw new Error('كل كم شهر: من 1 إلى 12'); g.every = o.every; } } }
  const goalArchive2 = (S, id, on = true) => { const g = goalOf(S, id); if (on) g.arch = L.today(); else delete g.arch; };
  function goalDelete2(S, id) { const g = goalOf(S, id); if (gAlloc(S, id) > 0) throw new Error('في الهدف مبلغ مدّخر. اسحبه أولاً، أو أرشف الهدف'); if (S.goals.some(x => x.name === id)) { g.arch = L.today(); g.del = true; return; } S.x.goalsDef = S.x.goalsDef.filter(x => x !== g); }
  // ربط شراء قطعة ذهب بهدف الذهب الدوري لشهر معيّن (القطعة نفسها تُسجَّل بـ FL.buyPiece من السيولة بمبلغها الفعلي)
  function goldLink(S, id, m, tx) { const g = goalOf(S, id); if (g.t !== 'gold') throw new Error('ليس هدف ذهب'); g.buys = (g.buys || []).filter(b => b.m !== m).concat([{ m, tx, d: L.today() }]); }

  // ===================== الالتزامات المستحقة والمتاح للصرف =====================
  // مستحق هذا الشهر (أو قبله) ولم يُدفع: أقساط الجمعيات في أشهر غيرك، والأقساط. الادخار لا يُعدّ ديناً: يُخصَّص في إغلاق الشهر
  function dueNow(S, today = L.today()) { const out = [];
    S.x.jams.filter(j => isV2(j) && !j.arch).forEach(j => { const I = jamInfo(S, j, today); I.owe.forEach(x => out.push({ k: 'jam', id: j.id, slot: x.i, m: x.m, name: j.name, to: x.names.filter(Boolean).join(' و'), amount: I.pay, late: x.m < L.mkey(today) })); });
    S.x.insts.filter(q => !q.arch && q.active !== false).forEach(q => { const I = instInfo(S, q, today); I.owe.forEach(m => out.push({ k: 'inst', id: q.id, m, name: q.name + (q.place ? ' · ' + q.place : ''), amount: q.amount, late: m < L.mkey(today) })); });
    return out; }
  const dueSum = (S, today) => dueNow(S, today).reduce((s, x) => s + x.amount, 0);
  // المتاح للصرف = (السيولة − المخصص للأهداف) − المستحق غير المدفوع. «سيولة الشهر» = السيولة − المخصص
  function avail(S, today = L.today()) { const s = E.snap(S), due = dueSum(S, today); return { liq: s.liq, saved: s.liq - s.avail, month: s.avail, due, avail: s.avail - due }; }
  // للمستشار والتحليلات: الدخل الثابت والالتزامات الشهرية المعتادة (بالدينار بسعرك المعتمد)
  const iqd = (S, acct, n) => S.acc[acct] && S.acc[acct].cur === 'USD' ? E.usdToIqd(n, S.rate) : n;
  const fixedIncome = S => S.x.incs.filter(i => !i.arch && i.active !== false).reduce((s, i) => s + iqd(S, i.acct, i.amount), 0);
  const salaryOf = S => { const i = S.x.incs.find(x => !x.arch && x.salary) || S.x.incs.find(x => !x.arch); return i ? iqd(S, i.acct, i.amount) : 0; };
  function monthlyCommit(S, today = L.today()) { let jam = 0, inst = 0, save = 0;
    S.x.jams.filter(j => isV2(j) && !j.arch).forEach(j => { const I = jamInfo(S, j, today); if (!I.ended) jam += I.pay; });
    S.x.jams.filter(j => !isV2(j) && !j.arch).forEach(j => { try { if (!L.jamState(S, j).done) jam += j.s; } catch (e) {} });
    S.x.insts.filter(q => !q.arch && q.active !== false).forEach(q => { const I = instInfo(S, q, today); if (!I.done) inst += q.kind === 'y' ? Math.round(q.amount / 12) : q.amount; });
    goalsAll(S, today).filter(g => !g.arch && !g.done).forEach(g => { save += g.monthly || 0; });
    return { jam, inst, save, total: jam + inst + save }; }

  // ===================== إغلاق الشهر (يبدأ فقط بـ«استلمت» على دخل ثابت) =====================
  // الراتب لا يُضاف حتى تكتمل الجولة: الاختيارات تُحفظ في S.x.round، وعند «إتمام» تُسجَّل كلها معاً في معاملة واحدة.
  function roundStart(S, o) { const i = S.x.incs.find(x => x.id === o.inc); if (!i || i.arch) throw new Error('مصدر غير معروف'); posInt(o.amount); date(o.date); cashAcc(S, o.acct || i.acct);
    if (S.x.round && S.x.round.inc !== o.inc) throw new Error('إغلاق الشهر لمصدر آخر لم يكتمل بعد. أكمله أولاً');
    if (i.last === L.mkey(o.date)) throw new Error('استلمتَ «' + i.name + '» لهذا الشهر من قبل');
    S.x.round = { inc: i.id, amount: o.amount, acct: o.acct || i.acct, date: o.date, at: L.today(), step: 0, recon: {}, close: null, items: {} }; return S.x.round; }
  const roundCancel = S => { S.x.round = null; };
  // الخطة: ما يُعرض في كل مرحلة. لا تكتب شيئاً
  function roundPlan(S, today = L.today()) { const R = S.x.round; if (!R) return null; const k = L.mkey(R.date), prev = L.prevMonth(k), od = S.x.openDate;
    const accts = Object.values(S.acc).filter(a => a.type && a.kind === 'asset' && a.liquid && !a.hidden && a.cur === 'IQD').map(a => ({ id: a.id, name: a.name, bal: E.bal(S, a.id) }));
    const closeNeed = !!od && prev >= L.mkey(od) && !S.x.closed[prev];
    const G = goalsAll(S, R.date).filter(g => !g.arch && !g.del && g.cur !== 'USD' && g.t !== 'gold' && !(g.t === 'target' && g.done));
    const items = []; G.forEach(g => { const want = g.t === 'open' ? g.monthly : g.monthly; if (want > 0 && g.month < want) items.push({ key: 'g:' + g.id, k: 'goal', id: g.id, name: g.name, amount: Math.min(want - g.month, g.t === 'target' ? g.remaining : Infinity), sub: g.t === 'open' ? 'ادخار مفتوح' : (g.purpose || 'هدف') + ' · ' + g.pct + '%' }); });
    dueNow(S, R.date).forEach(x => items.push({ key: x.k + ':' + x.id + ':' + (x.slot != null ? x.slot : x.m), ...x, sub: x.k === 'jam' ? 'جمعية · إلى ' + x.to + ' · ' + x.m : 'قسط · ' + x.m + (x.late ? ' (متأخر)' : '') }));
    S.x.jams.filter(j => isV2(j) && !j.arch).forEach(j => { const I = jamInfo(S, j, R.date); if (I.recvNow) items.push({ key: 'recv:' + j.id + ':' + I.cur.i, k: 'recv', id: j.id, slot: I.cur.i, name: j.name, amount: I.recv, sub: 'هذا شهر استلامك' }); });
    return { R, k, prev, accts, closeNeed, surplus: E.snap(S).avail, goals: G, items }; }
  // إتمام: المطابقة ← الدخل ← توزيع الفائض على الأهداف ← الالتزامات. كل شيء أو لا شيء
  function roundCommit(S, c) { const R = S.x.round; if (!R) throw new Error('لا يوجد إغلاق شهر مفتوح'); const P = roundPlan(S), i = S.x.incs.find(x => x.id === R.inc), d = R.date, ch = c || R;
    return E.atomic(S, () => { const learned = [];
      Object.entries(ch.recon || {}).forEach(([acct, r]) => { if (!r || r.counted == null) return; const bal = E.bal(S, acct), diff = r.counted - bal; if (!diff) return;
        if (r.how === 'exp' && diff < 0) L.expense(S, { date: d, acct, cat: r.cat || 'c_other', amount: -diff, note: 'من مطابقة إغلاق الشهر' });
        else if (r.how === 'inc' && diff > 0) L.income(S, { date: d, acct, src: 'inc_other', amount: diff, note: 'من مطابقة إغلاق الشهر' });
        else L.reconcile(S, { date: d, acct, counted: r.counted }); });
      const sur = E.snap(S).avail; // ما بقي من الشهر السابق بعد المطابقة، قبل الراتب
      L.income(S, { date: d, acct: R.acct, src: S.acc[i.src] ? i.src : 'inc_salary', amount: R.amount, r: S.acc[R.acct].cur === 'USD' ? L.rateAt(S, d) : undefined, note: i.name, meta: { inc: i.id } });
      if (P.closeNeed) { let tot = 0; const al = sur > 0 ? (ch.close && ch.close.alloc) || {} : {}, want = Object.values(al).reduce((s, a) => s + (a > 0 ? a : 0), 0); if (want > Math.max(0, sur)) throw new Error('التوزيع (' + L.fmt(want) + ') أكبر مما بقي من الشهر (' + L.fmt(Math.max(0, sur)) + ')');
        Object.entries(al).forEach(([gid, a]) => { if (a > 0) { L.goalMove(S, { id: gid, amount: a, date: d }); tot += a; } });
        S.x.closed[P.prev] = { at: d, surplus: sur, alloc: tot }; }
      const iq0 = S.acc[R.acct].cur === 'IQD' ? R.acct : (Object.values(S.acc).find(a => a.type && a.kind === 'asset' && a.liquid && !a.hidden && a.cur === 'IQD') || {}).id;
      P.items.forEach(x => { const o = (ch.items || {})[x.key]; if (!o || o.do !== 'pay') return; const acct = o.acct || iq0;
        if (x.k === 'goal') L.goalMove(S, { id: x.id, amount: o.amount != null ? o.amount : x.amount, date: d });
        else if (x.k === 'jam') jamPay2(S, { id: x.id, slot: x.slot, acct, date: d });
        else if (x.k === 'inst') instPay(S, { id: x.id, m: x.m, acct, date: d });
        else if (x.k === 'recv') jamRecv2(S, { id: x.id, slot: x.slot, acct, date: d }); });
      i.last = L.mkey(d); const lr = incLearn(i, d); if (lr) learned.push(lr); S.x.round = null; return { learned }; }); }

  // ===================== بيع أصل آخر (عقار، سيارة، معدن آخر) =====================
  // يُغلق الحساب بقيمته الدفترية، ويدخل المبلغ المستلم إلى السيولة، والفرق ربح أو خسارة محققة. يذهب إلى الأرشيف بسعر بيعه
  function assetSell(S, o) { const a = S.acc[o.acct]; if (!a || a.type !== 'other' || a.cur !== 'IQD') throw new Error('أصل غير صالح'); const to = cashAcc(S, o.to); if (to.cur !== 'IQD') throw new Error('استلم المبلغ في حساب بالدينار');
    if (!Number.isSafeInteger(o.proceeds) || o.proceeds < 0) throw new Error('مبلغ البيع غير صالح'); date(o.date); const book = E.bal(S, o.acct); if (book <= 0) throw new Error('لا قيمة دفترية لهذا الأصل');
    const v = (L.valuations(S).find(x => x.id === o.acct) || {}).value;
    return E.atomic(S, () => { const legs = [{ a: o.to, n: o.proceeds }, { a: o.acct, n: -book }]; if (book - o.proceeds) legs.push({ a: 'pnla', n: book - o.proceeds });
      const id = E.post(S, o.date, 'sell_asset', legs.filter(l => l.n !== 0), o.note || ('بيع ' + a.name), { asset: o.acct }); a.sold = { date: o.date, proceeds: o.proceeds, book, value: v != null ? v : book, tx: id }; a.hidden = true; return id; }); }
  // أصل آخر جديد: حساب «أصل آخر» بقيمته يوم الإضافة. من السيولة (اشتريته الآن) أو مقابل الرصيد الافتتاحي (كان عندك)
  function assetNew(S, o) { const name = need(o.name, 'اسم الأصل مطلوب'); posInt(o.value, 'القيمة يجب أن تكون موجبة'); date(o.date);
    return E.atomic(S, () => { const id = L.addAccount(S, { name, type: 'other', cur: 'IQD' }); if (o.card) S.acc[id].card = o.card; if (o.metal) S.acc[id].om = String(o.metal).trim();
      if (o.from) { cashAcc(S, o.from); if (S.acc[o.from].cur !== 'IQD') throw new Error('ادفع من حساب بالدينار'); E.post(S, o.date, 'transfer', [{ a: id, n: o.value }, { a: o.from, n: -o.value }], 'شراء ' + name, { asset: id }); }
      else { if (!S.x.openDate) throw new Error('سجّل الرصيد الافتتاحي أولاً'); E.post(S, S.x.openDate, 'opening_fix', [{ a: id, n: o.value }, { a: 'eq_open', n: -o.value }], 'أصل كان عندي: ' + name, { asset: id, fix: id }); }
      return id; }); }

  // ===================== أرشيف الاستشارات =====================
  function consultSave(S, c) { S.x.consults.unshift({ t: Date.now(), d: L.today(), k: c.k, title: String(c.title || ''), lines: (c.lines || []).slice(0, 12), verdict: c.verdict || null, amount: c.amount || null }); if (S.x.consults.length > 100) S.x.consults.length = 100; }

  // ===================== فحص السلامة للكيانات الجديدة =====================
  function integrity(S) { const bad = [], has = id => !!S.acc[id];
    (S.x.incs || []).forEach(i => { if (!has(i.acct)) bad.push('الدخل الثابت «' + i.name + '» يشير إلى حساب غير موجود'); });
    (S.x.insts || []).forEach(q => { if (q.acct && !has(q.acct)) bad.push('القسط «' + q.name + '» يشير إلى حساب غير موجود'); });
    (S.x.jams || []).filter(isV2).forEach(j => { if (!Array.isArray(j.members) || !j.members[j.me]) bad.push('الجمعية «' + j.name + '» بلا صفّك'); });
    return bad; }

  return { migrate, incNew, incEdit, incArchive, incDelete, incView, incLearn, isV2, jamSlots, jamPayAmt, jamRecvAmt, jamNew2, jamInfo, jamPay2, jamRecv2, jamEdit2, jamArchive, jamDelete,
    instNew, instInfo, instPay, instEdit, instArchive, instDelete, PURPOSES, goalNew2, goalsAll, goldPlan, goalEdit2, goalArchive2, goalDelete2, goldLink, gAlloc,
    dueNow, dueSum, avail, fixedIncome, salaryOf, monthlyCommit, roundStart, roundCancel, roundPlan, roundCommit, assetSell, assetNew, consultSave, integrity, mAdd, mDiff, okMonth };
})();
// الترحيل يعمل عند كل تحميل للبيانات (FL.init)، ويخرج فوراً إن سبق
{ const i0 = FL.init; FL.init = S => FPL.migrate(i0(S)); }
// FL.jamState يبقى صالحاً للجمعية الجديدة (للشاشات والمستشار القديمة): يعرضها بالمعاني القديمة نفسها (مدفوع، متبقٍ، القسط، الموعد القادم)
{ const j0 = FL.jamState; FL.jamState = (S, j) => { if (!FPL.isV2(j)) return j0(S, j); const I = FPL.jamInfo(S, j), nx = I.owe[0] || I.slots.find(x => !x.mine && !x.done);
  return { ...j, N: I.N, s: I.pay, pot: I.pot, turn: j.me + 1, received: I.received, paid: I.paid, remaining: I.toPay, next: nx ? nx.m + '-01' : null, done: I.done || !!j.arch, v2: true }; }; }
// فحص السلامة يشمل الكيانات الجديدة
{ const g0 = FL.integrity; FL.integrity = (S, today) => { const a = g0(S, today); try { FPL.integrity(S).forEach(m => { if (!a.includes(m)) a.push(m); }); } catch (e) { a.push('تعذّر فحص الكيانات الجديدة: ' + e.message); } return a; }; }
if (typeof module !== 'undefined') module.exports = FPL;
