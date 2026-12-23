# Awrad (أوراد) — Release & Real-Device QA Checklist (Phase 7)

This checklist must be run after opening `android-app/` in Android Studio (or CI) with JDK 17+ and Android SDK 35.

## 1. Build, Unit Tests & APK Size
- [ ] Run `gradle testDebugUnitTest` — verify all **10 unit test suites** pass:
  - `PrayerScheduleCalculatorTest`
  - `AdhanPlanBuilderTest`
  - `HijriDateFormatterTest`
  - `CityLookupTest`
  - `HomeDashboardLogicTest`
  - `QuranTextHelperTest`
  - `AudioUrlBuilderTest`
  - `AzkarProgressLogicTest`
  - `HadithHelperTest`
  - `QiblaCalculatorTest`
- [ ] Run `gradle assembleRelease` (R8 + `isShrinkResources = true`).
- [ ] Inspect release APK size via Android Studio **Build → Analyze APK** (target: **< 20 MB**; remember `quran_uthmani.json` + `tafseer_muyassar.json` compress to ~1.1 MB gzipped, single `adhan_default.mp3` is ~789 KB, fonts are bundled cleanly).
- [ ] Install release build (`adb install app-release.apk`) and smoke-test cold start, Room FTS4 Quran & Hadith search, Media3 playback, and widget rendering to verify R8 kept all reflection/manifest entry points.

## 2. Launcher Icon & Signing
- [ ] Replace the placeholder `android:icon="@android:drawable/sym_def_app_icon"` in `AndroidManifest.xml` with your adaptive launcher icon (`mipmap-anydpi-v26/ic_launcher.xml`).
- [ ] Configure release signing keystore outside git (`local.properties` or CI secrets).
- [ ] Add Room migration strategy before publishing updates to existing users (currently `fallbackToDestructiveMigration` is set for pre-release alpha).

## 3. Adhan Reliability & OEM Soak Test
Test on real devices (especially **Xiaomi HyperOS/MIUI**, **Realme UI / ColorOS**, **Samsung One UI**, **Huawei/Honor**, and **Vivo**):
- [ ] Trigger **"اختبار الأذان بعد 30 ثانية"** with screen off and Doze forced (`adb shell dumpsys deviceidle force-idle`).
- [ ] Reboot phone **without opening Awrad** — confirm `LOCKED_BOOT_COMPLETED` / `BOOT_COMPLETED` preserves the next prayer alarm.
- [ ] Change device timezone / manual clock by several hours — confirm alarms and the home screen widget update immediately.
- [ ] Revoke `Exact Alarm` or `Full-Screen Intent` permission (Android 14/15) — confirm Alarm Health displays clear Arabic recovery instructions without crashing.
- [ ] Toggle master notifications OFF then ON — confirm individual prayer modes stay intact.
- [ ] Leave the app unopened for 48+ hours and verify scheduled prayers continue firing accurately.

## 4. Qibla Compass & Home Screen Widget
- [ ] Open Qibla from the Prayer screen hero card; verify city bearing matches a trusted reference (Cairo ~136°, London ~119°, Riyadh ~244°, Jakarta ~295°).
- [ ] Rotate the phone away from magnetic metal; verify figure-8 calibration hint triggers if accuracy drops, and confirm the subtle haptic pulse when aligned within ±5°.
- [ ] Add the **4×1 "أوراد — الصلاة القادمة"** widget to the home screen; confirm Hijri date, city, next prayer, and tap-to-open work offline and after reboot.

## 5. Accessibility & RTL Audit
- [ ] Enable **TalkBack** and navigate all 5 tabs, Qibla screen, Quran Tafsir sheet, Azkar counters, Tasbeeh, and Hadith reader — confirm every icon button has clear Arabic labels and touch targets are ≥ 48dp.
- [ ] Increase system **Font Size** to Largest and switch between **Light** and **Dark** themes — verify zero clipped text or overlapping buttons (especially Uthmanic/Amiri diacritics).

## 6. Google Play Positioning & Content Attribution
- [ ] Confirm `SCHEDULE_EXACT_ALARM` matches Play Store policy disclosures (no unnecessary `USE_EXACT_ALARM` declared).
- [ ] Review **Settings → مصادر المحتوى والتراخيص** — confirm Tanzil (`CC BY 3.0`), *Tafsir al-Muyassar*, *Hisn al-Muslim*, `AhmedBaset/hadith-json` (no fabricated grades), `mp3quran.net` / `everyayah.com`, and `batoulapps/adhan-java` (MIT) are listed cleanly.
- [ ] Confirm **Settings → تواصل معنا** uses the updated email subject `"رسالة من تطبيق أوراد"`.
