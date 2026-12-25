#!/bin/sh
# Đóng gói game/ thành BatHoangLuc-Offline.apk.
# Cần: AAPT2, JAVA, APKTOOL (jar), FRAMEWORK (android.jar hoặc 1.apk của apktool), TOOLS (thư mục đã npm i apk_sign_ts node-forge).
set -e
cd "$(dirname "$0")"; HERE=$PWD; W=$(mktemp -d)
"$AAPT2" compile --dir res -o "$W/res.zip"
"$AAPT2" link -I "$FRAMEWORK" --manifest AndroidManifest.xml -A ../game -o "$W/base.apk" "$W/res.zip"
mkdir "$W/dex"; cp -r smali "$W/dex/"; cp AndroidManifest.xml "$W/dex/"
printf '!!brut.androlib.meta.MetaInfo\napkFileName: x.apk\nisFrameworkApk: false\nsdkInfo:\n  minSdkVersion: "26"\n  targetSdkVersion: "34"\nusesFramework:\n  ids: []\nversion: 2.4.1\n' > "$W/dex/apktool.yml"
"$JAVA" -jar "$APKTOOL" b "$W/dex" -o "$W/dex.apk" >"$W/log" 2>&1 || true
[ -f "$W/dex/build/apk/classes.dex" ] || { cat "$W/log"; exit 1; }
python3 - "$W" <<'P'
import sys, zipfile
w = sys.argv[1]
with zipfile.ZipFile(w + '/base.apk', 'a') as z: z.write(w + '/dex/build/apk/classes.dex', 'classes.dex', zipfile.ZIP_DEFLATED)
P
cd "$TOOLS"; node "$HERE/sign.mjs" "$W/base.apk" "$HERE/../BatHoangLuc-Offline.apk"; rm -rf "$W"; ls -l "$HERE/../BatHoangLuc-Offline.apk"
