# Android WebView — Bát Hoang Lục

Project Android-native tối giản, không dùng AndroidX. `MainActivity` tải game offline từ:

```text
file:///android_asset/game/index.html
```

Trước khi build, nhiệm vụ Gradle `syncGameAssets` copy toàn bộ `../game/` vào `app/build/generated/assets/game`. Không cần commit bản sao asset vào Android project.

## Build APK debug

Yêu cầu: JDK 17, Android SDK 35, Gradle 8.7+ (hoặc Android Studio với AGP 8.5.2).

```bash
cd android
./build-apk.sh
# hoặc: gradle assembleDebug
```

Kết quả: `android/app/build/outputs/apk/debug/app-debug.apk`.

Có thể mở thư mục `android/` trong Android Studio, chọn SDK 35 và chạy `assembleDebug`.

## Giới hạn của môi trường tạo repo

Môi trường làm việc hiện không có JDK, Android SDK, `aapt`/`apktool` hoặc Gradle. Do đó project WebView đã được thêm nhưng **APK mới chưa được build và chưa được kiểm tra trên thiết bị**. Tệp `BatHoangLuc.apk` gốc ở thư mục repo là tệp cũ, không phải kết quả build mới.

WebView bật JavaScript, DOM storage (dùng cho localStorage), file access và media playback; chặn URL ngoài `file:///android_asset/` để giữ game offline.
