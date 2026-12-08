# Owner decisions log — Implementation Blueprint (as of 2026-11-23)

- **Codebase:** local-only — `/home/user/linda-fashion/` is the single source of truth; nothing lives elsewhere; never mind LM Arena (no live URL exists).
- **Rollback:** local git repository; tag `pre-blueprint-baseline` created (initial commit `ba11ac0`, 275 files, no secrets found: name-pattern + content scan clean).
- **Supabase:** dedicated free project created 2026-11-23 — `linda-fashion` / ref `kwadbcyzpcmpkisophkg` / eu-central-1 / ACTIVE_HEALTHY. Metadata only in `staging/supabase-project.md`. No schema/keys/buckets/auth yet. (`easy-a-plus` untouched, unrelated.)
- **WhatsApp:** number **+201012452636** (confirmed by owner). Owner also provided the official WhatsApp QR chat link: **https://wa.me/qr/DCKW3TKK4MOHI1**
  - Technical note (for Phase 3/5): wa.me/qr/… short links cannot carry a URL-encoded prefilled `?text=` message. The number-based link `wa.me/201012452636?text=…` is required for the prefilled inquiry button. QR link remains suitable for QR/marketing placements. Confirm exact usage then.
- **Prices:** shown PUBLICLY — Model 2001: 1,200 EGP/piece, 4 for 4,500 (save 300); Model 2002: 1,100 EGP/piece, 4 for 4,200 (save 200). Bundle terms may be shown publicly.
- **Season:** BOTH Model 2001 and Model 2002 are **Winter** (Winter/Summer collections; each product one season).
- **Playbook:** none — the Implementation Blueprint (٢٠٢٦١١٢٤٠١٤٧_١٣٩٣٠.pdf) is the only plan; owner gates each phase by sending its prompt.
- **Gold-button removal task:** CLOSED by owner decision ("انساها"). Not to be reopened.
- **Phase 0:** NOT started — begins only when the owner sends the Phase 0 prompt.

- **Phase 3 (2026-11-24):** Live catalog + real admin built, verified (28/28), committed `238b342` tag `post-phase-3`. Direct-to-main apply disclosure STILL owed in final report.
- **Owner answers:** TOTP = YES (enrol after first sign-in via Settings). NO live/test writes to the real DB — leave it untouched. Featured semantics: add optional `is_featured` flag in Phase 4 (NOT decided for now — blueprint gate applies).
- **Account creation (owner task, assistant cannot hold master keys):** owner sent invitation; invite link redirected to localhost:8080 on phone → ERR_CONNECTION_REFUSED. Fix applied via update_auth_config: site_url = https://8080-idt9k4bkwv4xnrqi1o7ra.e2b.app (ephemeral preview URL), uri_allow_list includes it + localhost. Next: owner uses "Forgot password" on the preview /admin/ → recovery email → update-password.html (preview origin) → sets own password. Preview URL is temporary until Phase 5 domain.

## 2026-11-24 — محاولة حل دخول المالك عبر Quick Tunnel (النشر ممنوع)
- المالك خيّر النشر أو لا — اختـار «hold»: لا نشر الآن؛ فقط إصلاح دخول لوحة التحكم.
- لا توجد أي حسابات/موصلات استضافة (Cloudflare/GitHub/Netlify غير متصلة؛ لا توجد رموز وصول في البيئة). النشر على Supabase Storage رُفض أيضًا بقرار المالك.
- أُنشئ Cloudflare Quick Tunnel بدون حساب: https://district-judgment-flash-seminars.trycloudflare.com → http://localhost:8123 (عملية linda-fashion-public-tunnel-abfd1ecc, pid 44167). التحقق عبر --resolve 104.16.230.132: 200 text/html للصفحات /, /admin/index.html, /update-password.html وassets.
- ملاحظة: DNS المحلي للـ sandbox لا يحلّ حُولات trycloudflare بشكل موثوق (getent ينجح)، لكن التحقق من الحافة نجح. هاتف المالك يستخدم DNS الخاص به.
- site_url في Supabase (kwadbcyzpcmpkisophkg) حُدّث من e2b.app المكسور إلى رابط النفق، وuri_allow_list يشمل النفق وupdate-password.html. باقي الحقول كما هي (disable_signup=true, TOTP enroll/verify enabled, mailer_otp_exp 3600, rate_limit_email_sent الآن null!). يجب إعادة site_url عند أي نشر نهائي.
- المالك استخدم إيميل الدعوة القديم (مبني على localhost) فلن يعمل؛ مسار الاسترداد الرسمي: /admin/index.html → كتابة الإيميل → Forgot password? → redirect_to = origin + /update-password.html (موجود في uri_allow_list). establishSessionFromHash في update-password.js يقبل التوكن من الهاش.
- النفق مؤقت: ينتهي مع انتهاء الجلسة/إعادة التشغيل. بمجرد انتهائه، المالك لن يستطيع فتح الموقع أصلًا (deploy ما زال مرفوضًا).
- تحذير مساحة العمل: تجاوزت الحد (128MB) وظهرت رسالة «182 ملفًا لم تُحفظ»؛ يُعتقد أن النسخة الاحتياطية phase0-2026-11-23 (152MB, 230 ملف) هي الأكثر تضررًا — طُلب من المالك الضغط على سهم التنزيل في لوحة Workspace. لم تُحذف أي ملفات بقصد حتى الآن.

## 2026-11-24 — المالك جرّب Quick Tunnel ولم يفتح عنده
- المالك أبلغ أن الرابط https://district-judgment-flash-seminars.trycloudflare.com «ما فتح» (الزر: not-opened) دون تفاصيل الخطأ. لا توجد أي طلبات ظاهرة في سجل النفق.
- أُنشئ نفق بديل عبر localhost.run (SSH, بلا حساب): https://d2d749ace6dc04.app.lhr.life → http://localhost:8123 (process linda-fashion-public-tunnel-2-600e65b1, pid 44441). تم التحقق من / و/admin/index.html و/update-password.html = 200 text/html.
- site_url في Supabase حُدّث إلى رابط lhr.life، وuri_allow_list يشمل الاثنين (trycloudflare + lhr.life) + update-password.html. باقي الأوضاع كما هي.
- ملاحظة: lhr.life هو دومين يُدوَّر دوريًا — صالح لهذه الجلسة فقط. عند أي نشر نهائي يجب تحديث site_url.

## 2026-11-24 — التشخيص النهائي للشبكة + نفق Cloudflare جديد
- لقطة شاشة المالك: صفحة Chrome تعرض «503 - Tunnel Unavailable» على loca.lt → شبكته تفتح الروابط سليمًا؛ المشكلة كانت الأنفاق الرخيصة تموت ذاتيًا (localhost.run أعطى burst cut/broken pipe؛ localtunnel أعطى 503 بعد موت الاتصال).
- نتيجة مهمة ثانية: Supabase gateway يعيد كتابة أي HTML من Edge Functions إلى text/plain + CSP sandbox بالتصميم (موثق) → البوابة lf-recovery المبنية على functions/v1 غير صالحة للصفحات الحية. (الدالة ما زالت موجودة Active — تُحذف عند الإغلاق.)
- أُنشئ Cloudflare Quick Tunnel جديد: https://electric-routing-reservations-tropical.trycloudflare.com → 8123 (process linda-fashion-website-tunnel-dc9d92a4, pid 45916). تم التحقق عبر --resolve: 200 لـ / و/admin/index.html.
- site_url الآن = الرابط أعلاه (على Supabase وأي روابط مستقبلية إليه). uri_allow_list يشمل جميع الأنفاق + supabase.co.
