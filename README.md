# CADENCE — Coach & Chrono Modulaire

Application web (PWA) personnelle pour gérer des séances d'entraînement modulaires (EMOM, AMRAP, Tabata, Libre) avec minuteur, bibliothèque d'exercices/matériel et fonctionnement hors-ligne.

## Fonctionnalités
- Minuteurs : EMOM / AMRAP / Tabata / Libre (pause, reprise, reset, skip, bips)
- Blocs de séance en mode séquence ou pioche
- Bibliothèque d'exercices et matériel personnalisable
- Sauvegarde locale automatique (localStorage)
- Export / import JSON des données (sauvegarde/restauration)
- PWA installable (offline)

## Lancer en local
Prérequis : Node.js 20+

```bash
npm install
npm run dev
```

## Build web
```bash
npm run lint
npm run build
npm run preview
```

## Générer un APK (Capacitor Android)
Le projet est configuré pour être packagé en APK via Capacitor.

### En local (Android Studio / SDK installé)
```bash
npm install
npm run build
npx cap add android   # première fois
npx cap sync android
cd android
./gradlew assembleDebug
```
L'APK debug sera dans `android/app/build/outputs/apk/debug/`.

### Via GitHub Actions
Un workflow est fourni dans `.github/workflows/android-apk.yml`. Il build le web, synchronise Capacitor et produit un APK debug téléchargeable dans les artifacts du run.

## Données & confidentialité
- Usage personnel, aucune API externe, aucune télémétrie.
- Les données restent sur l'appareil (localStorage). Utilisez Export/Import pour sauvegarder.
