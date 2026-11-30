'use strict';
// ===== الشروح على الشاشات — f1-v4.16: «جرّب بنفسك» =====
// عند أول فتح لشاشة: خطوات قصيرة. خطوة «شاهد» تقرؤها وتلمس للتالي، وخطوة «جرّب» تطلب منك ضغط الزر الحقيقي فتتعلم بيدك.
// خطوات «جرّب» تنقّل وتفتح فقط، ولا تسجّل عملية ولا تغيّر بياناتك أبداً. بعد إكمال خطوات الشاشة لا تعود إلا من ⚙.
// «لا تُظهر شروح هذه الشاشة مجدداً» يوقفها لتلك الشاشة، و«أوقف كل الشروح» يوقفها كلها، و⚙ ← «الشروح على الشاشات» يعيدها.
// الحالة تفضيل عرض على هذا الجهاز (localStorage)، لا تدخل في بياناتك المالية. نصوصها جزء من التعليمات وتُحدَّث معها.
const COACH_KEY = 'flousi-coach';
const coachSt = () => { try { const v = JSON.parse(localStorage.getItem(COACH_KEY) || 'null'); return v && typeof v === 'object' ? { off: !!v.off, seen: v.seen || {} } : { off: false, seen: {} }; } catch (e) { return { off: false, seen: {} }; } };
const coachSave = v => { try { localStorage.setItem(COACH_KEY, JSON.stringify(v)); } catch (e) { /* لا بأس */ } };
// المحدِّد: محدِّد CSS، أو «text:وسم|نص» لعنصر يحوي النص
// [المحدِّد، العنوان، الشرح، 'try' لخطوة جرّب بنفسك]
const COACH = {
  'home/': [['section.hero .big', 'هذا ما يمكنك صرفه الآن.', 'سيولتك ناقص ما حجزته لأهدافك. إذا صار أحمر فقد تجاوزت حدود هذا الشهر.'],
    ['.advcard', 'المستشار: أهم نصيحتين لك الآن.', 'يقرأ أرقامك والسوق ويرتّب الملاحظات: الأحمر عاجل، والأصفر انتبه. الباقي في «صفحة المستشار».'],
    ['button.aline, button.mline', 'مثقال 21 و100 دولار بأسعارك المعتمدة.', 'بها يحسب التطبيق ذهبك ودولارك. اضغطه لتفتح نبض السوق وتعتمد سعراً جديداً.'],
    ['button.gear', '⚙ الإعدادات في كل شاشة رئيسية.', 'فيها «اسأل فلوسي» إذا احترت، و«خريطة فلوسي»، والنسخ الاحتياطي.'],
    ['text:.qhome button|مصروف', 'جرّب: اضغط «مصروف».', 'يفتح التسجيل السريع: مبلغ ← فئة ← «تم». لن يُسجَّل شيء الآن، سترى الشاشة فقط.', 'try']],
  'ops/': [['text:#app > div > .seg button|تحويل', 'جرّب: اضغط «تحويل».', 'التحويل ينقل مالك بين حساباتك (من الفيزا إلى الكاش مثلاً). لا يُحسب مصروفاً، وثروتك لا تتغير.', 'try'],
    ['.tpairs, .qcats', 'تحويلاتك المعتادة جاهزة.', 'لمسة واحدة تختار «من» و«إلى». تحت كل حساب رصيده، وإذا كتبت أكثر منه ينبّهك.'],
    ['text:#app > div > .seg button|مصروف', 'جرّب: ارجع إلى «مصروف».', 'المصروف مال خرج منك فعلاً: ينقص رصيدك، ويدخل في تحليلاتك وحدودك.', 'try'],
    ['.qpad', 'اكتب المبلغ هنا.', '«000» تضيف ثلاثة أصفار بسرعة. لا يُسجَّل شيء حتى تضغط «تم».'],
    ['.qcats', 'اختر الفئة.', 'الأكثر استعمالاً أولاً. «＋ فئة» تضيف جديدة، وإدارتها من ⚙ ← «الفئات».'],
    ['input[type=search]', 'سجلك.', 'ابحث بالاسم أو المبلغ. اضغط أي عملية لتعدّلها أو تتراجع عنها، وكل تعديل يُحفظ في «سجل التغييرات».']],
  'accts/': [['.whero', 'صافي ثروتك.', 'كل ما تملكه ناقص ما عليك. السهم تغيّره هذا الشهر، والدائرة توزيع ما تملكه.'],
    ['[data-vault="lia"] .vhead', 'جرّب: اضغط خزنة «الالتزامات».', 'أموالك على 4 خزائن: السيولة، والذهب، وأصول أخرى، والالتزامات. كل خزنة تُفتح وتُغلق بلمسة.', 'try'],
    ['[data-vault="lia"]', 'هنا ديونك وأقساطك.', 'اضغط أي بطاقة لتفتح الحساب: تصرف منه، أو تحوّل، أو تطابق رصيده.'],
    ['.vduo', 'الأهداف و«ادفع لنفسك أولاً».', 'الهدف يحجز مبلغاً من مالك دون نقله، فيقلّ «المتاح للصرف» ويبقى المال في حسابه. «ادفع لنفسك أولاً» يقتطع نسبة من راتبك لحظة وصوله.'],
    ['.fab', 'زر «+».', 'حساب جديد، أو قطعة ذهب، أو دين، أو جمعية، أو هدف.']],
  'accts/acct': [['.wact', 'أزرار هذا الحساب.', 'تفتح المصروف أو الدخل أو التحويل، وهذا الحساب مختار مسبقاً.'], ['text:button|طابق الرصيد', '«طابق الرصيد».', 'اكتب ما يوجد فعلاً، ويقترح التطبيق ما تفعل بالفرق.']],
  'accts/gold': [['text:#app button|اشترِ', '«اشترِ».', 'لتسجيل قطعة جديدة. وذهبك القديم من «كانت عندي قبل البدء».'],
    ['.ptiles', 'جرّب: اضغط أي قطعة.', 'ترى وزنها وعيارها وسعر شرائها وقيمتها اليوم بسعرك المعتمد، ومن هناك تبيعها.', 'try']],
  'nabd/': [['.nhero', 'السعر الآن.', 'اختر الذهب أو الفضة أو الدولار من الأعلى. هذا سعر السوق للاطلاع، وليس سعرك المعتمد.'],
    ['text:.nunits button|غرام 21', 'جرّب: اضغط «غرام 21».', 'يتحول الرقم والرسم للوحدة التي تختارها: مثقال أو غرام أو أونصة.', 'try'],
    ['button.kb', 'شارة نوع الرقم.', 'مرصود = منقول من مصدر، محسوب = من أرقام أخرى، مقدّر = تقريبي. اضغطها لترى وقت تحديثه.'],
    ['.fabw', '«اعتمد السعر».', 'التطبيق يحسب أموالك بأسعارك المعتمدة فقط، لا بسعر السوق. من هنا تعتمد الدولار ثم الذهب ثم الفضة.']],
  'insights/': [['.wl', 'خط ثروتك.', 'صافي ثروتك نهاية كل شهر. اضغط أي شهر لترى ما الذي تغيّر.'],
    ['section.pcard', 'المسار المالي.', 'توقّع ثروتك بعد سنة و5 و10 سنوات بثلاثة احتمالات، مبني على دخلك ومصروفك الفعلي.'],
    ['text:.igrid button|شهري', 'جرّب: اضغط «شهري».', 'ملخص شهرك: الدخل والمصروف والوفر وأكبر فئة، مع بطاقة تحفظها صورة.', 'try']],
  'insights/decisions': [['text:h2|بانتظار سببك', 'بانتظار سببك.', 'عملياتك الكبيرة بلا سبب. اكتب لماذا قررت متى شئت.']],
  'snack-why': [['#snack .snb button.alt', '«لماذا قررت؟»', 'سبب اختياري بكلمات قليلة. بعد 3 أشهر يريك التطبيق النتيجة. تجاهله إن كنت مستعجلاً.']],
  'reconbar': [['section.reconbar', 'الباقي غير المسجّل.', 'كلما سجّلت مصروفاً تتذكره يقل الباقي. «الباقي خُردة» يسجّل ما لم تتذكره.']] };
// ===== f1-v4.16: «ما الجديد» — بعد كل تحديث جولة على الجديد فقط، تنقلك لكل مكان وتشرحه بنفس الطريقة، وعلامة «جديد» أسبوعاً =====
// خطوة الجولة: [المسار [تبويب، صفحة، معطيات] أو null، المحدِّد أو null (فقاعة في الوسط)، العنوان، الشرح، 'try']
const NEWS = { 'f1-v4.17': { steps: [
    [null, null, 'جديد في فلوسي', 'أضفنا أشياء تجعل متابعة أموالك أسهل وأجمل. تعال نتجوّل عليها معاً.'],
    [['accts'], '.whero', 'خزائنك في مكان واحد', 'ثروتك كلها بنظرة: كم تملك، وكم تغيّرت هذا الشهر، وأين يتوزّع مالك.'],
    [['accts'], '[data-vault="lia"] .vhead', 'جرّب: افتح خزنة «الالتزامات»', 'ما عليك من ديون وأقساط، مرتّب ومستقل عن مالك.', 'try'],
    [['accts'], '.vduo', 'ادفع لنفسك أولاً', 'عادة الأثرياء: جزء من راتبك يذهب لمستقبلك قبل أن تصرف أي شيء.'],
    [['home'], '.advcard', 'مستشارك الشخصي', 'أهم نصيحتين لك اليوم، في أول ما تراه.'],
    [['ops', null, { kind: 'transfer' }], '.tpairs, .qcats', 'تحويل بلمسة', 'تحويلاتك المعتادة جاهزة، فتنقل مالك بين حساباتك في ثوانٍ.'],
    [['nabd'], '.nhero', 'السوق بنظرة', 'سعر الذهب والفضة والدولار الآن، بالوحدة التي تفهمها.'],
    [['nabd'], '.fabw', 'سعرك أنت', 'اعتمد سعر الدولار والذهب بلمسة، فتُحسب أموالك بالسعر الذي تثق به.'],
    [['more'], 'text:.srow|اسأل فلوسي', 'جرّب: اسأل فلوسي', 'اسأل بكلامك العادي، وفلوسي يأخذك إلى المكان مباشرة.', 'try'],
    [['more'], 'text:.srow|الفئات', 'فئاتك أنت', 'سمِّ مصاريفك كما تحب، وابدأ صفحة جديدة متى أردت وبأمان.'],
    [['more'], 'text:.srow|الثيم', 'ستة أشكال', 'اختر الشكل الذي يريح عينك، ومنها ثيم «الدينار» الجديد.'],
    [null, null, 'هذا كل الجديد', 'ستجد علامة NEW بجانب كل جديد لمدة أسبوع. اضغطها لتتذكّر ما هو.']],
  // [المحدِّد، العنوان، الشرح] — يظهر عند الضغط على NEW
  badges: [['text:.srow|اسأل فلوسي', 'اسأل فلوسي', 'اسأل بكلامك العادي، وفلوسي يأخذك إلى المكان مباشرة.'], ['text:.srow|خريطة فلوسي', 'خريطة فلوسي', 'التطبيق كله على خريطة: اضغط أي مكان لتعرف ما فيه وتدخله.'],
    ['text:.srow|الفئات', 'فئاتك أنت', 'سمِّ مصاريفك كما تحب: أضف فئة، أو غيّر اسمها، أو أخفِها.'], ['text:.srow|التصفير', 'صفحة جديدة بأمان', 'ابدأ من جديد متى أردت، مع نسخة احتياطية تحفظ كل شيء.'],
    ['text:.srow|ادفع لنفسك أولاً', 'ادفع لنفسك أولاً', 'جزء من راتبك يذهب لمستقبلك قبل أن تصرف أي شيء.'], ['.fabw', 'سعرك أنت', 'اعتمد سعر الدولار والذهب بلمسة، فتُحسب أموالك بالسعر الذي تثق به.'],
    ['.vduo button:last-child', 'ادفع لنفسك أولاً', 'جزء من راتبك يذهب لمستقبلك قبل أن تصرف أي شيء.'], ['text:.tpairs small|تحويلاتك', 'تحويل بلمسة', 'تحويلاتك المعتادة جاهزة، فتنقل مالك بين حساباتك في ثوانٍ.']]} };
const ONCE = ['snack-why', 'reconbar']; // تظهر مرة واحدة عند أول ظهور للميزة
function coachFind(sel) { if (!sel.startsWith('text:')) return document.querySelector(sel); const [tag, t] = sel.slice(5).split('|'); return [...document.querySelectorAll(tag)].find(e => e.textContent.includes(t)) || null; }
let coachLast = null, coachTm = null;
// f1-v4.16: ضوء على العنصر وفقاعة بسهم تتحرك معه إذا تحركت الصفحة، والصفحة تنزل إليه تلقائياً. لمسة في أي مكان تغلق
let coachOff = null;
function coachClose() { const o = document.getElementById('coach'); if (o) o.remove(); if (coachOff) { coachOff(); coachOff = null; } }
const coachVis = e => !!e && (e.checkVisibility ? e.checkVisibility() : e.getClientRects().length > 0);
let COACH_TOUR = false;
// خطوة: { go, sel, t, d, kind }. الجولة (tour) تنقل بين الشاشات؛ شروح الشاشة تبقى في شاشتها
function coachRun(steps, opt) { coachClose(); const once = !!opt.once, tour = !!opt.tour; COACH_TOUR = tour;
  const ov = h('div', { id: 'coach', role: 'dialog', 'aria-label': tour ? 'ما الجديد' : 'جرّب بنفسك' }), ring = h('div', { class: 'cring' }), bub = h('div', { class: 'cbub' }), foot = h('div', { class: 'cfoot' }); let i = 0, el = null, busy = false;
  ov.append(ring, bub, foot);
  const finish = () => { COACH_TOUR = false; if (opt.done) opt.done(); coachClose(); };
  const place = () => { const vh = innerHeight, vw = innerWidth; if (!el) { ring.style.display = 'none'; bub.className = 'cbub mid'; bub.style.top = Math.round(vh * .3) + 'px'; return; } if (!el.isConnected) return; ring.style.display = '';
    const r = el.getBoundingClientRect(), hh = Math.min(r.height + 12, vh * .6);
    Object.assign(ring.style, { top: (r.top - 6) + 'px', left: Math.max(4, r.left - 6) + 'px', width: Math.min(vw - 8, r.width + 12) + 'px', height: hh + 'px' });
    const bh = bub.offsetHeight || 90, below = r.top - 6 + hh + 14 + bh < vh - 150; bub.className = 'cbub ' + (below ? 'dn' : 'up') + (steps[i] && steps[i].kind ? ' try' : '');
    bub.style.top = Math.max(8, below ? r.top - 6 + hh + 14 : r.top - 20 - bh) + 'px'; const bb = bub.getBoundingClientRect(); bub.style.setProperty('--ax', Math.round(Math.min(bb.width - 22, Math.max(22, r.left + r.width / 2 - bb.left))) + 'px'); };
  const show = () => { const st = steps[i], tr = st.kind === 'try'; el = st.sel ? coachFind(st.sel) : null; if (st.sel && !coachVis(el)) { i++; return step(); }
    ring.style.transition = ''; ring.className = 'cring' + (tr ? ' try' : '');
    bub.replaceChildren(h('small', { class: 'cstep' }, (tour ? '✨ ما الجديد' : tr ? '👆 جرّب بنفسك' : '👁 شاهد') + (tour && tr ? ' · 👆 جرّب' : '') + (steps.length > 1 ? ' · ' + (i + 1) + ' من ' + steps.length : '')), h('b', { class: 'ct' }, st.t), st.d ? h('p', { class: 'cd' }, st.d) : null);
    foot.replaceChildren(h('small', {}, tr ? 'اضغط الزر المضيء نفسه' : 'المس أي مكان للتالي'),
      ...(once ? [] : [h('button', { type: 'button', class: 'alt', 'data-c': 'skip' }, i < steps.length - 1 ? 'تخطَّ هذه الخطوة' : 'إنهاء'), h('button', { type: 'button', class: 'alt', 'data-c': 'off' }, tour ? 'أنهِ الجولة' : 'أوقف كل الشروح')]));
    if (el) { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 220) scrollTo(0, Math.max(0, scrollY + r.top - innerHeight * .3)); }
    ov.style.visibility = ''; place(); requestAnimationFrame(place); busy = false; };
  const step = () => { if (i >= steps.length) return finish(); const st = steps[i];
    if (st.go) { const [tb, sb, pp] = st.go, here = view.tab === tb && (view.sub || null) === (sb || null) && (!pp || Object.keys(pp).every(k => view.p[k] === pp[k]));
      if (!here) { busy = true; ov.style.visibility = 'hidden'; go(tb, sb || null, Object.assign({}, pp || {})); return setTimeout(show, 450); } }
    show(); };
  const tap = e => { const c = e.target.closest && e.target.closest('#coach [data-c]'), k = c && c.dataset.c;
    if (k) { e.preventDefault(); e.stopPropagation(); if (k === 'skip') { i++; return step(); }
      if (k === 'off' && !tour) { const s = coachSt(); s.off = true; coachSave(s); toast('أُوقفت الشروح. تعيدها من ⚙ ← «الشروح على الشاشات»'); } return finish(); }
    if (busy) { e.preventDefault(); e.stopPropagation(); return; }
    const tr = steps[i] && steps[i].kind === 'try';
    if (tr && el && el.contains(e.target)) { // الضغطة الحقيقية تمر إلى الزر
      const last = i >= steps.length - 1, k0 = view.tab + '/' + (view.sub || ''); i++; busy = true; if (last && opt.onLast) opt.onLast(); ov.style.visibility = 'hidden';
      setTimeout(() => { if (!document.getElementById('coach')) return; if (last || (!tour && view.tab + '/' + (view.sub || '') !== k0)) return finish(); step(); }, 380); return; }
    e.preventDefault(); e.stopPropagation();
    if (tr) { bub.classList.remove('shake'); void bub.offsetWidth; bub.classList.add('shake'); return; }
    if (once) return finish(); i++; step(); };
  // الارتجاف: التوهج كان يتحرك بانتقال .18 ث والفقاعة فوراً، فيتأخر أحدهما عن الآخر أثناء التمرير. أثناء التمرير والتغيير يتبعان العنصر فوراً وبإطار واحد لكل حركة
  let mvq = 0; const mv = () => { if (mvq) return; mvq = requestAnimationFrame(() => { mvq = 0; ring.style.transition = 'none'; place(); }); };
  // قفل الجولة: ما دامت اللوحة ظاهرة لا تتحرك الصفحة تحتها بالسحب أو العجلة (التمرير البرمجي إلى العنصر يبقى يعمل)
  const lock = e => { if (e.cancelable) e.preventDefault(); };
  document.addEventListener('touchmove', lock, { capture: true, passive: false }); document.addEventListener('wheel', lock, { capture: true, passive: false });
  document.addEventListener('click', tap, true); addEventListener('scroll', mv, { passive: true }); addEventListener('resize', mv);
  coachOff = () => { COACH_TOUR = false; if (mvq) cancelAnimationFrame(mvq); document.removeEventListener('touchmove', lock, true); document.removeEventListener('wheel', lock, true); document.removeEventListener('click', tap, true); removeEventListener('scroll', mv); removeEventListener('resize', mv); };
  document.body.append(ov); step(); }
function coachShow(key, force) { const st = coachSt(); if (!force && (st.off || st.seen[key])) return;
  const steps = (COACH[key] || []).map(([sel, t, d, kind]) => ({ sel, t, d, kind })).filter(x => { try { return coachVis(coachFind(x.sel)); } catch (e) { return false; } }).slice(0, 6); if (!steps.length) return;
  const once = ONCE.includes(key), mark = () => { const s = coachSt(); s.seen[key] = true; coachSave(s); }; if (once) mark();
  coachRun(steps, { once, done: once ? null : mark, onLast: once ? null : mark }); }
// الجولة: تظهر مرة بعد التحديث (لا عند أول تثبيت)، وتعاد من ⚙ ← «ما الجديد»
const NEWS_KEY = 'flousi-news', newsSt = () => { try { return JSON.parse(localStorage.getItem(NEWS_KEY) || 'null') || {}; } catch (e) { return {}; } }, newsSave = v => { try { localStorage.setItem(NEWS_KEY, JSON.stringify(v)); } catch (e) {} };
function newsTour(back) { const N = NEWS[VER]; if (!N) return; coachLast = null; coachRun(N.steps.map(([g, sel, t, d, kind]) => ({ go: g, sel, t, d, kind })), { tour: true, done: () => { if (back) go(...back); coachLast = view.tab + '/' + (view.sub || ''); } }); }
let newsChecked = false;
function newsMaybe() { if (newsChecked || $('#lock') && !$('#lock').hidden) return; newsChecked = true; const n = newsSt();
  if (n.ver === VER) return; const upgrade = !!(n.ver || (S && (S.tx.length || S.x.openDate)));
  newsSave({ ver: VER, until: Date.now() + 7 * 864e5 }); if (upgrade && NEWS[VER]) { NEWS_SHOWN = true; setTimeout(newsWelcome, 700); } }
// شاشة «ما الجديد» بعد التحديث: قائمة قصيرة، و«ابدأ الجولة» أو ✕ أو لمسة في أي مكان. وفي الحالتين علامة NEW أسبوعاً
let NEWS_SHOWN = false;
function newsWelcome() { const N = NEWS[VER]; if (!N) return; const items = N.steps.filter(x => x[0] && x[2]).map(x => x[2].replace(/^جرّب: /, ''));
  cPanel('newsp', [h('h2', {}, '✨ ما الجديد في فلوسي'), h('p', { class: 'mut' }, N.steps[0][3]), h('ul', { class: 'newsl' }, [...new Set(items)].map(t => h('li', {}, t))),
    h('div', { class: 'cpbt' }, btn('ابدأ الجولة', () => { const p = document.getElementById('newsp'); if (p) p._close('tour'); newsTour(); }, 'prim')), h('small', { class: 'mut' }, 'ستجد علامة NEW بجانب كل جديد لمدة أسبوع.')]); }
// علامة «جديد» أسبوعاً على ما أُضيف في هذا الإصدار
function newsBadges() { const n = newsSt(), N = NEWS[VER]; if (!N || n.ver !== VER || !(n.until > Date.now())) return;
  for (const [sel, t, d] of N.badges) { let el = null; try { el = coachFind(sel); } catch (e) {} if (!el || el.querySelector('.newb')) continue; const at = el.querySelector('span, b') || el;
    at.append(h('i', { class: 'newb', role: 'button', tabindex: '0', 'aria-label': 'جديد: ' + t, onclick: e => { e.stopPropagation(); e.preventDefault(); popTip(e.currentTarget, t, d); } }, 'NEW')); } }
function popTip(anchor, t, d) { tipPanel('✨ ' + t, [d], t); }
// ===== f1-v4.16: علامات الشرح ⓘ في 10 أماكن لأول شهر، تختفي بذكاء =====
// كل علامة: تخفت بعد قراءتها، وتختفي بعد 3 استعمالات للشيء نفسه، وكلها تختفي بعد 30 يوماً. ⚙ ← «علامات الشرح»: تلقائي / دائماً / إيقاف
// [المعرّف، أين تظهر، العنوان، الشرح، مقياس الاستعمال: دالة عدّ أو 'days' (أيام رؤيته)]
const HINTS = [
  ['dec', 'text:#app h2|قرار اليوم', 'قرار اليوم', 'كم تستطيع أن تصرف اليوم دون أن تخرج عن خطتك حتى آخر الشهر. يتجدد كل يوم.', 'days'],
  ['upn', '.hdr .bell', 'مركز التنبيهات', 'مواعيد الراتب والأقساط وتحركات السوق الكبيرة وتذكير النسخة في مكان واحد. النقطة الحمراء تعني تنبيهاً جديداً وتزول بفتح القائمة.', 'days'],
  ['aline', 'button.aline > small.adate, button.mline > span', 'بأسعارك المعتمدة', 'هذه الأسعار التي اعتمدتها أنت، وبها يُحسب ذهبك ودولارك. سعر السوق في «نبض السوق» للاطلاع فقط.', 'days'],
  ['seg', 'text:#app h1|عملية جديدة', 'مصروف، دخل، تحويل', 'المصروف مال خرج منك، والدخل مال دخل إليك، والتحويل نقل بين حساباتك لا يغيّر ثروتك.', S => S.tx.filter(t => ['expense', 'income', 'transfer'].includes(t.type)).length],
  ['tpairs', 'text:.tpairs small|تحويلاتك', 'تحويلاتك المعتادة', 'أكثر تحويلاتك تكراراً. لمسة تختار «من» و«إلى» معاً.', S => S.tx.filter(t => t.type === 'transfer').length],
  ['liq', '[data-vault="liq"] .vt b', 'السيولة', 'المال الجاهز للاستعمال فوراً: الكاش والفيزا والدولار. لا يشمل الذهب والعقار.', 'days'],
  ['goals', '.vduo .wtile:first-child b', 'الأهداف', 'احجز جزءاً من مالك لهدف دون أن تنقله. المحجوز لا يُحسب في «المتاح للصرف».', S => (S.goals || []).length],
  ['pyf', '.vduo [data-pyf] b', 'ادفع لنفسك أولاً', 'حدّد نسبة من راتبك تذهب للادخار لحظة وصوله، قبل أي مصروف.', S => S.tx.filter(t => t.meta && t.meta.pyf).length],
  ['rates', 'text:#app h2|أسعارك المعتمدة', 'أسعارك المعتمدة', 'حدّثها حين يتغير السعر فعلاً، فتبقى قيمة ذهبك ودولارك صحيحة.', S => (S.x.rates || []).length + (S.x.prices || []).length],
  ['path', 'section.pcard .pc-h span', 'المسار المالي', 'أين تصل ثروتك بعد سنوات إذا استمر دخلك ومصروفك كما هما، بثلاثة احتمالات.', 'days']];
const HINT_KEY = 'flousi-hints', HINT_DAYS = 30, HINT_USES = 3;
const hintSt = () => { try { const v = JSON.parse(localStorage.getItem(HINT_KEY) || 'null'); if (v && typeof v === 'object') return Object.assign({ mode: 'auto', read: {}, days: {}, base: {} }, v); } catch (e) {} return null; };
const hintSave = v => { try { localStorage.setItem(HINT_KEY, JSON.stringify(v)); } catch (e) {} };
function hintInit() { const v = { mode: 'auto', start: Date.now(), read: {}, days: {}, base: {} }; for (const [id, , , , m] of HINTS) if (typeof m === 'function') try { v.base[id] = m(S); } catch (e) { v.base[id] = 0; } hintSave(v); return v; }
const hintUses = (v, id, m) => typeof m === 'function' ? (() => { try { return m(S) - (v.base[id] || 0); } catch (e) { return 0; } })() : (v.days[id] || []).length;
function hintOn(v, id, m) { if (v.mode === 'off') return false; if (v.mode === 'always') return true; return Date.now() - v.start < HINT_DAYS * 864e5 && hintUses(v, id, m) < HINT_USES; }
function hintsDraw() { if (!S || !S.x) return; let v = hintSt() || hintInit(), dirty = false; const today = L.today();
  for (const [id, sel, t, d, m] of HINTS) { let el = null; try { el = coachFind(sel); } catch (e) {} if (!el || !coachVis(el)) continue;
    if (m === 'days') { const a = v.days[id] || (v.days[id] = []); if (!a.includes(today) && v.read[id]) { a.push(today); dirty = true; } } // تُحسب أيام الرؤية بعد قراءة الشرح
    if (!hintOn(v, id, m) || el.querySelector('.hint')) continue;
    el.append(h('button', { type: 'button', class: 'ib hint' + (v.read[id] ? ' read' : ''), 'data-hint': id, 'aria-label': 'شرح: ' + t, onclick: e => { e.stopPropagation(); e.preventDefault(); const w = hintSt() || hintInit(); w.read[id] = true; hintSave(w); e.currentTarget.classList.add('read'); tipPanel(t, [d], t); } }, 'ⓘ')); }
  if (dirty) hintSave(v); }
const HINT_MODES = [['auto', 'تلقائي'], ['always', 'دائماً'], ['off', 'إيقاف']];
const hintStatus = () => { const v = hintSt(); return v ? (HINT_MODES.find(x => x[0] === v.mode) || HINT_MODES[0])[1] : 'تلقائي'; };
function hintPanel() { const v = hintSt() || hintInit();
  return sect('علامات الشرح ⓘ', h('p', { class: 'mut' }, 'علامة ⓘ صغيرة في 10 أماكن تحتاج فهماً. اضغطها فيظهر شرح المكان. في «تلقائي» تخفت بعد قراءتها، وتختفي حين تستعمل الشيء 3 مرات، وكلها تختفي بعد شهر من بدء الاستعمال. ⓘ التي بجانب المصطلحات تبقى دائماً.'),
    seg(HINT_MODES, v.mode, m => { const w = hintSt() || hintInit(); w.mode = m; hintSave(w); render(); }),
    btn('أظهرها من جديد', () => { hintInit(); toast('ستظهر علامات الشرح من جديد لمدة شهر'); render(); }, 'alt')); }
// تُستدعى بعد كل رسم: تظهر الشروح عند الدخول إلى شاشة (لا عند إعادة رسم الشاشة نفسها)
function coachMaybe() { if (COACH_TOUR) return; const key = view.tab === 'more' ? null : view.tab + '/' + (view.sub || ''); if (key === coachLast) return; coachLast = key; clearTimeout(coachTm); coachClose();
  if (!key || !COACH[key] || $('#lock') && !$('#lock').hidden) return; coachTm = setTimeout(() => { if (coachLast === key) coachShow(key); }, 450); }
const coachStatus = () => { const s = coachSt(); return s.off ? 'متوقفة' : Object.keys(s.seen).filter(k => !ONCE.includes(k)).length ? 'مفعّلة (أُوقفت لبعض الشاشات)' : 'مفعّلة'; };
function coachPanel() { const s = coachSt(), hidden = Object.keys(s.seen).filter(k => !ONCE.includes(k)).length;
  return sect('الشروح على الشاشات', h('p', { class: 'mut' }, '«جرّب بنفسك»: خطوات قصيرة على كل شاشة، بعضها تقرؤه وبعضها تضغطه بيدك. تظهر عند فتح الشاشة حتى توقفها، ولمسة في أي مكان تغلقها.'), row('الحالة', coachStatus()),
    btn('أظهر الشروح من جديد', () => { coachSave({ off: false, seen: {} }); coachLast = null; toast('ستظهر الشروح من جديد'); render(); }, 'alt'),
    !s.off ? btn('أوقف كل الشروح', () => { coachSave({ ...s, off: true }); render(); }, 'alt') : null, hidden ? h('p', { class: 'mut' }, 'شاشات أوقفت شروحها: ' + hidden) : null); }
