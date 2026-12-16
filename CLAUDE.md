# النفحات القدسية لأهل الطريقة الخلوتية — تعليمات لـ Claude Code

## البنية
- `web/` التطبيق كاملًا (HTML واحد + كتب JSON + صوت + صور + خطوط محلية). لا يعتمد على أي مورد خارجي.
  - `sw.js` يحفظ كل الملفات على الجهاز (PWA) ليعمل دون إنترنت بعد أول فتح.
  - `manifest.webmanifest` يتيح «إضافة إلى الشاشة الرئيسية».
- `android/` مشروع أندرويد بسيط (WebView + WebViewAssetLoader) يأخذ ملفاته من `../web` مباشرة.
- `.github/workflows/build.yml` عند الدفع إلى `main`: يبني `Nafahat.apk` وينشره في Release باسم `latest`، وينشر `web/` على GitHub Pages.

## المهام المطلوبة
1. أنشئ مستودع GitHub (مثلًا `nafahat`) وادفع هذا المجلد إلى الفرع `main`.
2. تأكد من نجاح الـworkflow. إن فشل نشر Pages فعّل: Settings → Pages → Source = GitHub Actions، ثم أعد التشغيل.
3. أعطِ المستخدم:
   - رابط التطبيق: `https://<user>.github.io/<repo>/`
   - رابط الـAPK: `https://github.com/<user>/<repo>/releases/download/latest/Nafahat.apk`

## قواعد مهمة
- لا تغيّر نصوص الكتب ولا الأوراد ولا الأعداد؛ هي معتمدة من الإدارة.
- عند تعديل أي ملف في `web/` حدّث قيمة `V` في `sw.js` (أو أعد توليدها) حتى تصل التحديثات للأجهزة.
- الـAPK الحالي موقّع بمفتاح debug (صالح للتثبيت المباشر). للنشر على Google Play: أنشئ keystore وأضف signingConfig و`assembleRelease`/`bundleRelease`.
