# Diaspora Mall — Native Android App (Flutter)

Brand Tagline: **Shop African. Sell globally. Trade with trust.**

This directory contains the production-grade Flutter Android implementation of Diaspora Mall, complementing the responsive web & PWA application.

## Android Features
- **Jiji-style classifieds & e-commerce**: Quick search, category grid, verified seller badges, local currency price tags.
- **Physical Hub Inspection Gateway**: In-app inspection reports, trust checkmarks, and escrow verification tracking.
- **Multi-Country Support**: Nigeria (Lagos, Abuja), Ghana (Accra), Kenya (Nairobi), UK (London), US (Atlanta), Canada, and South Africa.
- **Unified Account**: Seamless buyer & seller capabilities in a single profile.

## Building the Android APK & AAB Locally

```bash
# 1. Ensure Flutter 3.24+ and JDK 17 are installed
flutter doctor

# 2. Get dependencies
flutter pub get

# 3. Build Universal Release APK
flutter build apk --release

# 4. Build Split per-ABI APKs (Smaller file size for direct distribution)
flutter build apk --release --split-per-abi

# 5. Build Android App Bundle (AAB for Google Play Console submission)
flutter build appbundle --release
```

## Automated GitHub Deployment (CI/CD)

The repository includes `/.github/workflows/android-build.yml`.
When you push to `main` or push a release tag (e.g. `v1.0.0`):
1. GitHub Actions automatically checks out the repository and sets up Java 17 and Flutter.
2. It compiles both the release APK and release AAB bundle.
3. It publishes the APK and AAB as downloadable GitHub release artifacts and attaches them to your release tag!
