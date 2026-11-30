# Diaspora Mall — Native Android App (Flutter)

Shop African. Sell globally. Trade with trust.

A fully native Flutter Android app (no WebView), so the layout is fixed to the
screen: no sideways scrolling, no shifted or cut-off header, portrait-locked,
and font scaling is clamped so large system fonts can't break the UI.

## Build

```bash
cd android_flutter
flutter create --platforms=android --org com.diasporamall --project-name diaspora_mall .   # once, restores gradle wrapper + PNG icons
flutter pub get
flutter run                      # debug on a connected phone
flutter build apk --release      # build/app/outputs/flutter-apk/app-release.apk
```

Requires Flutter 3.24+ and JDK 17. Pushing to GitHub runs `.github/workflows/android-build.yml`,
which builds the APK for you.

The old WebView assets (`assets/webapp`) and the Vite build step are no longer used and can be deleted.
