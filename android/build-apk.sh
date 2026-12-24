#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v java >/dev/null 2>&1; then
  echo "Cần JDK 17 để build APK." >&2
  exit 1
fi
if [[ -x ./gradlew ]]; then
  ./gradlew assembleDebug
elif command -v gradle >/dev/null 2>&1; then
  gradle assembleDebug
else
  echo "Cần Gradle 8.7+ hoặc mở android/ bằng Android Studio." >&2
  exit 1
fi
echo "APK debug: app/build/outputs/apk/debug/app-debug.apk"
