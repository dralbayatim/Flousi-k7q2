#!/bin/bash
# الفحص الشامل لـ f1-v5: جولة واحدة لكل الاختبارات. الوسيط الأول رقم الجولة (لتمييز المنافذ).
R=${R:-/home/claude/repo}; B=${B:-/home/claude/backup/f1-v4.17-orig}; N=${1:-1}; P=$((9000 + N * 100)); FAILS=0
run() { local name="$1"; shift; local out; out=$("$@" 2>&1); local code=$?; local last; last=$(echo "$out" | grep -E "PASS|SELFTEST|CONTRAST|coach screens" | tail -1)
  if [ $code -ne 0 ] || echo "$last" | grep -qE "FAIL [1-9]|issue\(s\)" && ! echo "$last" | grep -q "0 issue"; then echo "✗ $name :: $last"; echo "$out" | grep "✗" | head -5; FAILS=$((FAILS+1)); else echo "✓ $name :: $last"; fi; }
cd /home/claude/flousi-k7q2/tests
# f1-v5: الحسابات (3 تدقيقات: سيناريوهات محددة، عشوائية، ومن الواجهة) ثم الواجهة والبنية والسمات
run "v5 المنطق الجديد" node v5_logic.mjs $R
run "v5 الحسابات العشوائية" node v5_random.mjs $R 60
run "v5 الترقية من f1-v4.17" timeout 300 node v5_upgrade.mjs $B $R $((P+16))
run "v5 الواجهة من طرف لطرف" timeout 400 node v5_ui.mjs $R $((P+2))
run "الدين بالدولار" timeout 400 node p23_debt_usd.mjs $R $((P+3))
run "التنبيهات" timeout 300 node p22_alerts.mjs $R $((P+4))
run "تنبيهات السوق" timeout 300 node p22b_alerts_market.mjs $R $((P+5))
run "الأسعار" timeout 300 node p24_prices.mjs $R $((P+7))
run "التوزيعات" timeout 300 node p25_divs.mjs $R $((P+12))
run "أساس الذهب" timeout 300 node p26_goldbasis.mjs $R $((P+13))
run "حماية التصفير" timeout 300 node p27_reset_guard.mjs $R $((P+14))
run "تيليجرام" timeout 300 node p21_tg.mjs $R $((P+15))
run "s5 البنية والشروح" timeout 400 node s5_structure.mjs $R $((P+6))
run "محددات الشروح" timeout 120 node coachsel.mjs $R $((P+8))
run "النصوص" node texts.mjs $R
run "التباين (صارم)" python3 contrast.py $R --strict
run "التباين على الشاشات الفعلية" timeout 900 node screens_contrast.mjs $R $((P+11))
run "العامل الخدمي" timeout 120 node swcache.mjs $R $((P+9))
run "وحدات pulse" node pulse_unit.mjs $R
run "وحدات المحرك" node disc_unit.mjs $R
SELF=$(timeout 120 node selfrun.mjs $R $((P+10)) 2>&1 | tail -1); echo "$SELF" | grep -q "SELFTEST 99/99 \[\] \[\]" && echo "✓ الاختبار الذاتي :: $SELF" || { echo "✗ الاختبار الذاتي :: $SELF"; FAILS=$((FAILS+1)); }
echo "== الجولة $N: $FAILS فشل"; exit $FAILS
