# Awrad (أوراد) — Native Android (Kotlin + Jetpack Compose + Material 3)

Package: `io.github.ahmedfrdk.awrad`  
Status: **All planned phases (Phases 0–7) completed.** Ready for Android Studio Gradle build, unit test execution, and real-device QA (`RELEASE_CHECKLIST.md`).

> **Note:** The web preview in the repository root remains untouched while the native Android app is built phase by phase inside `android-app/`.

## Build & Run Unit Tests (Android Studio / Local JDK)

Open the `android-app/` folder in **Android Studio** (Meerkat / Narwhal or newer with JDK 17+) and let Gradle sync, or run from inside `android-app/`:

```bash
gradle testDebugUnitTest
gradle assembleDebug
```

*(If your machine does not have `gradlew` yet, Android Studio will generate the wrapper script automatically on sync, or run `gradle wrapper`.)*

## What Is Included in Phases 0–7
- **Clean Architecture:** Domain (`domain/prayer`, `domain/home`, `domain/quran`, `domain/audio`, `domain/azkar`, `domain/hadith`, `domain/qibla`), Data (`core/data`, `core/data/quran`, `core/data/azkar`, `core/data/hadith`), Audio (`core/audio`), Alarm Engine (`core/alarm`), UI (`ui/`, `feature/home`, `feature/prayer`, `feature/qibla`, `feature/widget`, `feature/quran`, `feature/audio`, `feature/azkar`, `feature/hadith`, `feature/settings`).
- **Offline City Database:** 158 world cities bundled in `app/src/main/assets/world_cities.json` + offline Haversine nearest-city matching for GPS.
- **Prayer Calculation Engine:** `com.batoulapps.adhan:adhan:1.2.1` (Jean Meeus astronomical algorithms) with country auto-detection, manual method/madhab/high-latitude overrides, and per-prayer minute offsets (`-30` to `+30`).
- **14-Day Rolling Adhan Scheduler:** Schedules up to 14 days ahead using `AlarmManager.setAlarmClock()`, persists active IDs in Room & Direct Boot device-protected storage, refreshes automatically on alarm fire, reboot, locked boot, time/timezone/DST changes, app update, exact-alarm permission changes, and a 12-hour WorkManager safety-net job.
- **Non-Destructive Master Switch:** Pausing alerts stops scheduling without overwriting individual prayer modes.
- **Android 13–15 Permission & OEM Diagnostics:** Live checklist for Notifications, Exact Alarms, Full-Screen Intent, and Battery Optimization exemption + tailored Arabic instructions for Xiaomi/HyperOS, Realme/ColorOS, Samsung One UI, Huawei/Honor, and Vivo + **"اختبار الأذان بعد 30 ثانية"** button.
- **Calm RTL Home Dashboard (Phase 2):** Next prayer hero card with circular elapsed-time ring, alarm health warning banner, Friday Surah Al-Kahf reminder (jumps directly to p. 293), smart prayer-time-aware Azkar card (deep-links into Morning/Evening/Sleep Azkar), daily Wird page tracker (`1..604`), verbatim daily dhikr card with native share (sourced from `azkar_sabah.json`), and 2×2 quick actions grid.
- **Full Settings Screen (Phase 2):** Master notification switch, alarm health status shortcut, calculation method sheet shortcut, Light/Dark/System theme selector, font scale slider (`85%–135%`) with live Uthmanic/Amiri/Tajawal preview, daily Wird page goal stepper (`1–40`) with daily reset, Content Sources sheet, Contact Us dialog (updated subject `"رسالة من تطبيق أوراد"`), Share App, and About dialog.
- **Offline-First Quran & Tafsir (Phase 3):** Bundled verbatim `quran_uthmani.json` (`quran-uthmani` + `quran-simple-clean`, Tanzil/AlQuran.cloud CC BY 3.0, 6,236 ayahs, 604 pages, 30 juz, ~575 KB gzipped), `surahs.json`, and `tafseer_muyassar.json` (verbatim 6,236-entry copy from `public/tafser/tafseer.json`, ~548 KB gzipped). Seeded once off-main-thread into Room with external-content FTS4 search (`ayahs_fts`), Surahs/Juz/Saved index, distraction-free 604-page RTL `HorizontalPager` reader, 4 paper modes (Parchment/Crisp/Sepia/Night), font size control, per-ayah clickable Tafsir sheet + Copy/Share, color-coded highlights & notes, page bookmarks, and quick Wird logging.
- **Quran Audio & Offline Downloads (Phase 4):** Media3 ExoPlayer (`1.6.1`) `MediaSessionService` for background playback, lock-screen/Bluetooth controls, audio focus, and headphone-disconnect pause. 15 full-surah reciters (`mp3quran.net`) and 8 ayah reciters (`everyayah.com`), atomic `.part` offline downloads with live progress/cancel/delete & storage indicator, persistent `MiniAudioPlayerBar`, full `AudioPlayerSheet` with seek bar, repeat mode, playback speed (`0.75×–1.5×`), sleep timer, and Hifz **ayah repeat (`1×/2×/3×/5×`)** right inside the Tafsir sheet.
- **Unified Azkar & Tasbeeh (Phase 5):** Normalized all 3 legacy JSON schemas from `public/azkar_data/` into one verified verbatim asset (`azkar_hisn.json`, **10 categories, 102 entries** credited to *Hisn al-Muslim*) stored in Room v3 (`azkar_categories`, `azkar_items`, `azkar_progress`, `tasbeeh_phrases`). Supports tap-anywhere counting with haptic toggle, daily reset, custom categories/phrases CRUD, auto-sync with Home's Smart Azkar completion badge, Copy/Share, and persistent electronic Tasbeeh with target presets (`33/99/100/1000`) and lifetime totals.
- **Hadith Library (Phase 6):** On-demand downloads for the 9 classical books + *Al-Nawawi's 40 Hadith* streamed to `.part` files and parsed via `android.util.JsonReader` in 500-row batches directly into Room v4 (`hadith_books`, `hadith_chapters`, `hadiths`, external-content `hadiths_fts`, independent `hadith_favorites`) with zero heap spikes or ANRs even on large books (*Musnad Ahmad*). Supports cancellation, storage usage display, chapter browsing & filtering, Amiri reading mode (`A-/A+`), prev/next chapter navigation, global FTS4 search with book filter chips, personal notes on favorites (preserved even if a book is deleted), Copy/Share with citation, and transparent source/grading attribution.
- **Qibla Compass, Widget & Release Polish (Phase 7):** Offline great-circle Qibla compass (`QiblaCalculator`, `QiblaSensorMonitor` with Rotation Vector + Accelerometer/Magnetometer fallback & `GeomagneticField` declination correction, alignment haptic pulse, calibration hint, no-sensor fallback), zero-dependency **4×1 RTL Next Prayer + Hijri Home Screen Widget** (`AwradNextPrayerWidgetProvider` powered by `DirectBootStore`), hardened `proguard-rules.pro` for R8 release shrinking, and `RELEASE_CHECKLIST.md`.
- **Compact APK Audio:** Bundled 1 compact Adhan (`adhan_default.mp3`, ~789 KB instead of 17.7 MB).
- **Unit Tests (10 suites):** `PrayerScheduleCalculatorTest`, `AdhanPlanBuilderTest`, `HijriDateFormatterTest`, `CityLookupTest`, `HomeDashboardLogicTest`, `QuranTextHelperTest`, `AudioUrlBuilderTest`, `AzkarProgressLogicTest`, `HadithHelperTest`, and `QiblaCalculatorTest`.
