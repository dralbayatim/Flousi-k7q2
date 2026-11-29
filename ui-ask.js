'use strict';
// ===== f1-v4.16: «اسأل فلوسي» و«خريطة فلوسي» (في ⚙ ← المساعدة) =====
// يقرآن فقط ويفتحان الشاشات؛ لا يكتبان شيئاً في بياناتك. صفحة «التعليمات» باقية كما هي.
// كل سؤال: [أيقونة، عنوان، كلمات (بالفصحى واللهجة)، خطوات، [تبويب، صفحة، معطيات]، عنصر يُضاء]
const ASKQ = [
  ['➖', 'تسجيل مصروف', 'مصروف صرفت دفعت اشتريت شريت سجل مصاريف خرجية فلوس طلعت حساب كهرباء سوق اكل بنزين', ['«العمليات» ← «مصروف»', 'اكتب المبلغ واختر الفئة', '«تم»'], ['ops', null, { kind: 'expense' }], '.qpad'],
  ['➕', 'تسجيل دخل أو راتب', 'دخل راتب معاش استلمت وصلني فلوس اجتني ربح مكافأة اضافي', ['«العمليات» ← «دخل»', 'اكتب المبلغ واختر المصدر', '«تم»'], ['ops', null, { kind: 'income' }], '#app > div > .seg'],
  ['↕️', 'تحويل بين حساباتي', 'تحويل حولت نقل من الفيزا الى الكاش سحب صراف ماستر كارد بطاقة', ['«العمليات» ← «تحويل»', 'من ← إلى (تحويلاتك المعتادة جاهزة)', 'المبلغ ← «تم»'], ['ops', null, { kind: 'transfer' }], '#app > div > .seg'],
  ['💱', 'تحويل دينار إلى دولار', 'دولار صرفت دولار اشتريت دولار بعت دولار تصريف عملة صيرفة', ['«العمليات» ← «تحويل»', 'من حساب الدينار إلى حساب الدولار', 'يُحسب بسعرك المعتمد، ويمكنك تعديل المبلغ المستلم'], ['ops', null, { kind: 'transfer' }], '#app > div > .seg'],
  ['✏️', 'تعديل أو حذف عملية', 'غلط خطأ اخطات عدل تعديل احذف حذف تراجع الغي الغاء مبلغ غلط', ['«العمليات» ← ابحث في سجلك', 'اضغط العملية ← «عدّل» أو «تراجع»', 'كل تعديل يُحفظ في «سجل التغييرات»'], ['ops'], 'input[type=search]'],
  ['🟡', 'شراء ذهب', 'ذهب اشتريت ذهب سوار خاتم قلادة ليرة مثقال قطعة ذهب', ['«أموالي» ← خزنة الذهب', '«اشترِ»: الوزن والعيار والسعر', 'تُقيَّم بسعر الذهب المعتمد'], ['accts', 'gold'], 'text:#app button|اشترِ'],
  ['💰', 'بيع ذهب', 'بعت ذهب بيع ذهب كسر ذهب', ['«أموالي» ← خزنة الذهب', 'اضغط القطعة ← «بِع»', 'يظهر لك ربحك أو خسارتك'], ['accts', 'gold'], '.ptiles'],
  ['🧾', 'ذهب كان عندي قبل التطبيق', 'ذهب قديم عندي من زمان قبل البدء ورث هدية ذهب', ['«أموالي» ← خزنة الذهب', '«كانت عندي قبل البدء»'], ['accts', 'gold'], 'text:#app button|كانت عندي'],
  ['💵', 'اعتماد سعر الدولار أو الذهب', 'سعر الدولار تغير سعر الصرف سعر الذهب اليوم حدث الاسعار اعتمد سعر الفضة', ['«نبض السوق» ← «⊕ اعتمد السعر»', 'دولار ← ذهب ← فضة', 'اكتب السعر أو «↺ سعر نبض السوق»'], ['nabd'], '.fabw'],
  ['📈', 'لماذا تغيّر سعر الذهب', 'ليش الذهب صعد نزل ارتفع انخفض سبب حركة السعر الاونصة', ['«نبض السوق» ← «لماذا تحرّك»'], ['nabd', null, { t: 'why' }], '#app .seg'],
  ['🏦', 'إضافة حساب جديد', 'حساب جديد فيزا كي كارد زين كاش محفظة بنك بطاقة اضافة حساب', ['«أموالي» ← زر «+»', '«حساب»: الاسم والنوع والرصيد'], ['accts'], '.fab'],
  ['🎯', 'هدف ادخار', 'هدف ادخار توفير احوش جمع فلوس سيارة بيت زواج سفر طوارئ', ['«أموالي» ← «الأهداف»', '«أضف»: الاسم والمبلغ والموعد', '«تخصيص» يحجز المبلغ دون نقله'], ['more', 'goals'], 'text:#app button|أضف'],
  ['🪙', 'ادفع لنفسك أولاً', 'ادفع لنفسك اولا ادخار من الراتب نسبة من الراتب احوش من الراتب', ['⚙ ← «ادفع لنفسك أولاً»', 'نسبة (5–50%) أو مبلغ ثابت، والوجهة', 'يذكّرك عند وصول الراتب'], ['more', 'set', { s: 'pyf' }], '#app .pyfseg, #app input[type=range]'],
  ['🤝', 'دين أو سلفة', 'دين دين علي دين الي سلفة قرض استلفت سلفت ديون رجع', ['«أموالي» ← «الديون»', '«سجّل»: لك أو عليك', '«سداد» عند الدفع'], ['more', 'debts'], 'text:#app button|سجّل'],
  ['👥', 'جمعية', 'جمعية سهم جمعية دور قبض الجمعية', ['«أموالي» ← «الجمعيات» ← «أنشئ»'], ['more', 'jams'], 'text:#app button|أنشئ'],
  ['🔁', 'مصروف أو اشتراك يتكرر', 'متكرر اشتراك شهري ايجار انترنت مولد قسط كل شهر', ['«أموالي» ← «المتكررات والراتب» ← «أضف»'], ['more', 'recurring'], 'text:#app button|أضف'],
  ['🏷', 'فئة مصروف جديدة', 'فئة جديدة صنف تصنيف اضافة فئة اخفاء فئة تغيير اسم فئة', ['⚙ ← «الفئات»', 'أضف، أو غيّر الاسم، أو أخفِ'], ['more', 'cats'], '#app input'],
  ['⚖️', 'مطابقة النقد', 'طابق مطابقة الكاش ما يطابق ناقص زايد عدت فلوسي رصيد غلط', ['الرئيسية ← «طابق»', 'اكتب ما في يدك فعلاً', 'يقترح عليك ما تفعل بالفرق'], ['home'], '.qhome'],
  ['🧮', 'هل أشتري هذا؟', 'اشتري هل اشتري قرار شراء غالي اقدر اشتري ميزانية قبل ان تصرف', ['«تحليلاتي» ← «قبل أن تصرف»', 'اكتب السعر ← «افحص القرار»'], ['insights', 'buy'], 'text:#app button|افحص القرار'],
  ['🎴', 'ملخص شهري', 'شهري ملخص الشهر تقرير شهر كم صرفت هذا الشهر بطاقة الشهر', ['«تحليلاتي» ← «شهري»'], ['insights', 'wrap'], '.wrapc'],
  ['🧭', 'أين ستصل ثروتي', 'المستقبل المسار المالي بعد سنين توقع ثروتي بعد عشر سنوات', ['«تحليلاتي» ← المسار المالي'], ['insights'], 'section.pcard'],
  ['💡', 'نصائح المستشار', 'نصيحة نصائح مستشار ماذا افعل شنو اسوي', ['الرئيسية ← بطاقة «المستشار»', '«صفحة المستشار» فيها الباقي'], ['insights', 'advisor'], '#app section'],
  ['🚦', 'حدود الصرف', 'حدود ميزانية حد صرف تجاوزت سقف نسبة', ['⚙ ← «التقارير والحدود» ← «الحدود»'], ['more', 'reports', { mode: 'limits' }], '#app .seg'],
  ['☁️', 'نسخة احتياطية', 'نسخة احتياطية نسخ حفظ باك اب backup تصدير اكسل', ['⚙ ← «النسخ الاحتياطي والتصدير»', 'خذ نسخة واحفظها خارج الهاتف'], ['more', 'backup'], '#app section'],
  ['📲', 'نقل بياناتي لهاتف جديد', 'هاتف جديد موبايل جديد استعادة استرجاع نقل البيانات مفتاح الاسترداد', ['على الهاتف الجديد: افتح الرابط وأضفه للشاشة الرئيسية', '⚙ ← «النسخ الاحتياطي» ← «استعادة»', 'تحتاج ملف النسخة ومفتاح الاسترداد'], ['more', 'backup'], '#app section'],
  ['🔒', 'قفل التطبيق', 'قفل رمز رقم سري بصمة وجه حماية', ['⚙ ← «القفل»'], ['more', 'lock'], '#app section'],
  ['🙈', 'إخفاء الأرقام', 'اخفاء الارقام اخفي ثروتي خصوصية احد يشوف', ['⚙ ← «إخفاء الثروة» ← «مفعّل»'], ['more', 'set', { s: 'privacy' }], '#app section'],
  ['🎨', 'تغيير الثيم أو الوضع الليلي', 'ثيم لون شكل ليلي نهاري داكن فاتح مظهر', ['⚙ ← «الثيم» أو «فاتح / داكن»'], ['more', 'set', { s: 'skin' }], '#app .skins'],
  ['🧹', 'تصفير الأرقام', 'تصفير صفر ابدا من جديد امسح كل شي حذف البيانات', ['⚙ ← «التصفير»', 'نسخة احتياطية أولاً (إلزامية)', 'اختر ← اكتب «صفّر»'], ['more', 'reset'], '#app section'],
  ['🕘', 'ماذا عدّلت سابقاً', 'سجل التغييرات تعديلات ماذا غيرت تاريخ التعديل', ['⚙ ← «سجل التغييرات» ← «التعديلات»'], ['more', 'log', { f: 'edit' }], '#app .seg'],
  ['🛍', 'شيء أريده لاحقاً', 'قائمة الرغبات اريد اشتري بعدين رغبة', ['«تحليلاتي» ← «قبل أن تصرف» ← «قائمة الرغبات»', 'بعد 24 ساعة يسألك: ما زلت تريده؟'], ['more', 'wish'], '#app section']];
// تطبيع عربي للبحث: بلا تشكيل، وتوحيد الألف والياء والتاء المربوطة، وبلا «ال» في أول الكلمة
const askNorm = s => String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^؀-ۿa-z0-9\s]/g, ' ');
const askTok = s => askNorm(s).split(/\s+/).map(w => w.length > 3 && w.startsWith('ال') ? w.slice(2) : w).map(w => w.length > 3 && /^(و|ف|ب)ال/.test(w) ? w.slice(3) : w).filter(w => w.length >= 2);
const ASKIX = ASKQ.map(q => ({ q, t: new Set(askTok(q[1] + ' ' + q[1] + ' ' + q[2] + ' ' + q[3].join(' '))) }));
const STOP = new Set(['كيف', 'شنو', 'اريد', 'ابي', 'ممكن', 'هل', 'من', 'في', 'على', 'الى', 'عن', 'ما', 'ماذا', 'شلون', 'وين', 'اين', 'لي', 'انا', 'هذا', 'هاي', 'اسوي', 'افعل', 'اعمل']);
function askFind(text) { const qs = askTok(text).filter(w => !STOP.has(w)); if (!qs.length) return [];
  return ASKIX.map(({ q, t }) => { let sc = 0; for (const w of qs) { let best = 0; for (const x of t) { if (x === w) { best = 3; break; } if (w.length >= 3 && x.length >= 3 && (x.startsWith(w) || w.startsWith(x))) best = Math.max(best, 2); else if (w.length >= 4 && x.includes(w)) best = Math.max(best, 1); } sc += best; } return [sc / qs.length, q]; })
    .filter(x => x[0] >= 1).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); }
// من التعليمات: سطور تحوي كلمات السؤال (عندما لا يوجد جواب جاهز)
function askHelp(text) { const qs = askTok(text).filter(w => !STOP.has(w) && w.length >= 3); if (!qs.length) return [];
  const out = []; HELP.forEach(([t, ps]) => ps.forEach(p => { const n = askNorm(p), k = qs.filter(w => n.includes(w)).length; if (k) out.push([k, t, p]); })); return out.sort((a, b) => b[0] - a[0]).slice(0, 2); }
// «ودّيني هناك»: يفتح الشاشة ثم يضيء العنصر ثانيتين ونصفاً
function askGo(q) { const [tab, sub, p] = q[4]; go(tab, sub || null, Object.assign({}, p || {}));
  setTimeout(() => { let el = null; try { el = q[5] ? coachFind(q[5]) : null; } catch (e) { el = null; } if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'instant' }); requestAnimationFrame(() => { const r = el.getBoundingClientRect(), ring = h('div', { class: 'askhl', style: `top:${r.top - 6}px;left:${Math.max(4, r.left - 6)}px;width:${Math.min(innerWidth - 8, r.width + 12)}px;height:${Math.min(r.height + 12, innerHeight * .6)}px` });
      document.body.append(ring); const off = () => { ring.remove(); removeEventListener('scroll', off); removeEventListener('pointerdown', off); }; setTimeout(() => { addEventListener('scroll', off, { passive: true }); addEventListener('pointerdown', off); }, 300); setTimeout(off, 2600); }); }, 380); }
const ASKST = { q: '' };
function askCard(q, open) { return h('div', { class: 'askans' + (open ? ' on' : '') }, h('b', {}, q[0] + ' ' + q[1]), open ? h('ol', {}, q[3].map(s => h('li', {}, s))) : h('small', { class: 'mut' }, q[3][0]),
  open ? btn('ودّيني هناك ←', () => askGo(q), 'prim askgo') : btn('افتح', () => { ASKST.open = q[1]; render(); }, 'alt mini')); }
MORE.push(['ask', 'اسأل فلوسي', () => { const box = h('div', { class: 'askres' }), inp = h('input', { type: 'search', placeholder: 'مثلاً: كيف أسجّل ذهب اشتريته؟', value: ASKST.q, 'aria-label': 'اسأل فلوسي', autocomplete: 'off', enterkeyhint: 'search' });
  const draw = () => { const t = ASKST.q.trim(), R = askFind(t), H = R.length ? [] : askHelp(t); box.replaceChildren(
    ...(!t ? [h('p', { class: 'mut' }, 'جرّب أحد هذه:')] : R.length ? R.map((q, i) => askCard(q, ASKST.open ? ASKST.open === q[1] : i === 0)) : H.length ? [h('p', { class: 'mut' }, 'من التعليمات:'), ...H.map(([tt, p]) => h('div', { class: 'askans' }, h('b', {}, tt), h('p', {}, p.replace(/^• /, ''))))] : [h('p', { class: 'mut' }, 'لم أفهم السؤال. اكتبه بكلمات أخرى، أو افتح «خريطة فلوسي».'), btn('🗺 خريطة فلوسي', () => go('more', 'map'), 'alt')])); };
  inp.oninput = () => { ASKST.q = inp.value; ASKST.open = null; draw(); }; draw();
  const chips = h('div', { class: 'askchips' }, ['استلمت راتبي', 'اشتريت ذهب', 'أخطأت بمبلغ', 'تغيّر سعر الدولار', 'نسخة احتياطية', 'عليّ دين'].map(c => h('button', { type: 'button', onclick: () => { ASKST.q = c; ASKST.open = null; inp.value = c; draw(); } }, c)));
  setTimeout(() => { try { if (!ASKST.q) inp.focus(); } catch (e) {} }, 60);
  return h('div', { class: 'askpg' }, h('p', { class: 'mut' }, 'اكتب ما تريد فعله بكلامك، وأنا آخذك إليه.'), h('div', { class: 'askq' }, h('span', { 'aria-hidden': 'true' }, '🔎'), inp), chips, box); }]);
// ===== خريطة فلوسي: أقسام التطبيق أماكن؛ اضغط المكان لتعرف ما فيه وتدخله =====
const MAPP = { home: ['🏠', 'الرئيسية', 'ماذا تصرف اليوم', 50, 3, ['المتاح للصرف وقرار اليوم', 'تسجيل سريع و«طابق»', 'المستشار و«التنبيهات» 🔔'], [['المستشار', ['insights', 'advisor']], ['التنبيهات 🔔', ['more', 'alerts']]]],
  ops: ['↕️', 'العمليات', 'سجّل وعدّل وتراجع', 18, 33, ['مصروف، دخل، تحويل', 'تحويلاتك المعتادة', 'سجلك: بحث وتعديل وتراجع'], [['مصروف', ['ops', null, { kind: 'expense' }]], ['دخل', ['ops', null, { kind: 'income' }]], ['تحويل', ['ops', null, { kind: 'transfer' }]]]],
  accts: ['🗝', 'أموالي', 'خزائنك وذهبك', 82, 33, ['صافي الثروة وتوزيعها', '4 خزائن: السيولة، الذهب، أصول أخرى، الالتزامات', 'الأهداف و«ادفع لنفسك أولاً»', 'الديون والجمعيات والمتكررات'], [['خزنة الذهب', ['accts', 'gold']], ['الأهداف', ['more', 'goals']], ['الديون', ['more', 'debts']]]],
  nabd: ['📈', 'نبض السوق', 'الأسعار ولماذا تحرّكت', 20, 69, ['الذهب والفضة والدولار الآن', 'لماذا تحرّك السعر', 'أثر السوق على أموالك', 'أسعارك المعتمدة'], [['لماذا تحرّك', ['nabd', null, { t: 'why' }]], ['أموالي', ['nabd', null, { t: 'mine' }]]]],
  insights: ['🧭', 'تحليلاتي', 'إلى أين تتجه ثروتك', 80, 69, ['خط ثروتك شهراً بشهر', 'قبل أن تصرف، شهري، قراراتي', 'المسار المالي'], [['قبل أن تصرف', ['insights', 'buy']], ['شهري', ['insights', 'wrap']], ['قراراتي', ['insights', 'decisions']]]],
  more: ['⚙', 'الإعدادات', 'المظهر والنسخ والأمان', 50, 46, ['اسأل فلوسي والتعليمات', 'الثيم والمظهر', 'النسخ الاحتياطي والقفل', 'الفئات والتصفير'], [['النسخ الاحتياطي', ['more', 'backup']], ['الفئات', ['more', 'cats']], ['الثيم', ['more', 'set', { s: 'skin' }]]]] };
const MAPST = { sel: 'accts' };
MORE.push(['map', 'خريطة فلوسي', () => { const tabs = new Set(TABS.map(t => t[0])), ids = Object.keys(MAPP).filter(k => k === 'more' || tabs.has(k));
  if (!ids.includes(MAPST.sel)) MAPST.sel = ids[0]; const hub = MAPP.home;
  const roads = ids.filter(k => k !== 'home').map(k => { const [, , , x, y] = MAPP[k]; return h('path', { d: `M${hub[3]} ${hub[4] + 16} Q ${(hub[3] + x) / 2} ${(hub[4] + y) / 2 + 4} ${x} ${y + 7}`, class: 'mroad' + (k === MAPST.sel ? ' on' : ''), 'vector-effect': 'non-scaling-stroke' }); });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'mroads');
  roads.forEach(r => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const a of ['d', 'class', 'vector-effect']) p.setAttribute(a, r.getAttribute(a)); svg.append(p); });
  const pins = ids.map(k => { const [ic, n, d, x, y] = MAPP[k]; return h('button', { type: 'button', class: 'mpin' + (k === MAPST.sel ? ' on' : '') + (k === 'more' ? ' sm' : ''), style: `left:${x}%;top:${y}%`, 'data-map': k, onclick: () => { MAPST.sel = k; render(); } }, h('i', {}, ic), h('b', {}, n), h('small', {}, d)); });
  const [ic, n, d, , , has, sub] = MAPP[MAPST.sel], g = MAPST.sel === 'more' ? ['more'] : [MAPST.sel];
  return h('div', { class: 'mappg' }, h('p', { class: 'mut' }, 'اضغط أي مكان لتعرف ما فيه، ثم ادخله.'), h('div', { class: 'mapbox' }, svg, ...pins),
    h('section', { class: 'mapcard' }, h('b', {}, ic + ' ' + n), h('small', { class: 'mut' }, ' · ' + d), h('ul', {}, has.map(x => h('li', {}, x))),
      h('div', { class: 'quick' }, btn('ادخل ←', () => MAPST.sel === 'more' ? go('more') : go(MAPST.sel), 'prim'), ...sub.map(([t, r]) => btn(t, () => go(...r), 'alt mini'))))); }]);

MORE.push(['news', 'ما الجديد', () => h('div', {}, h('p', { class: 'mut' }, 'جولة على الجديد في الإصدار ' + VER + ' فقط: تنقلك لكل مكان وتشرحه، ولا تسجّل شيئاً.'), (NEWS[VER] ? NEWS[VER].steps.slice(1, -1) : []).map(x => h('div', { class: 'askans' }, h('b', {}, x[2].replace(/^جرّب: /, '')), h('p', {}, x[3]))), btn('ابدأ الجولة', () => newsTour(['more']), 'prim'))]);
