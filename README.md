<div align="center">

# 🌾 Nông Trại Pixel RPG

**Game RPG nông trại pixel-art: trồng trọt · chăn nuôi · đánh bắt cá · lên level · làm nhiệm vụ**

[![Build Android APK](https://github.com/suneJQK/game-apk/actions/workflows/build-apk.yml/badge.svg)](https://github.com/suneJQK/game-apk/actions/workflows/build-apk.yml)

HTML5 Canvas thuần (không framework) + Capacitor đóng gói **APK Android** tự động bằng GitHub Actions.

</div>

## 📸 Hình ảnh

![Nông trại với sprite Kenney Tiny Farm](docs/screenshot-spawn.png)

![Khu chuồng với hàng rào và máng ăn](docs/screenshot-pasture.png)

## 🎮 Cách chơi nhanh

| Hệ thống | Cách làm |
|---|---|
| 🌱 **Trồng trọt** | Cuốc đất ⛏️ → Gieo hạt 🌱 (phím `Q` đổi loại hạt) → Tưới 💧 → **Ngủ** qua đêm cây mới lớn → Thu hoạch bằng Tay ✋ |
| 🐄 **Chăn nuôi** | Mua gà/bò/cừu ở cửa hàng (`B`) → Cho ăn 🌾 (dụng cụ 7) → Chờ có biểu tượng sản phẩm → Tay ✋ ra thu 🥚🥛🧶 |
| 🎣 **Câu cá** | Chọn Cần câu (6), ra bến gỗ bờ ao đông nam → thả vào mặt nước → cá cắn hiện ❗ nhấn nhanh → **Giữ Space/chạm** kéo phao vào vùng xanh |
| 🛏️ **Ngủ & ngày mới** | Hồi năng lượng, cây lớn 1 ngày, vật nuôi đói trở lại. Trời mưa sẽ tự tưới giúp |
| ⭐ **Lên cấp & nhiệm vụ** | Mọi việc đều cho XP. Mở 📜 Nhiệm vụ (`J`) nhận thưởng vàng |

**Điều khiển:** `WASD`/phím mũi tên di chuyển · `1–7` chọn dụng cụ · `Space`/`E` dùng dụng cụ · click ô đất để dùng từ xa · điện thoại có cần analog + nút hành động ⚡ · `I` túi đồ, `B` cửa hàng, `J` nhiệm vụ.

### 🌾 Cây trồng

| Cây | Hạt | Lớn | Bán |
|---|---|---|---|
| Lúa mì 🌾 | 10🪙 | 3 ngày | 25🪙 ×2 |
| Cà rốt 🥕 | 20🪙 | 4 ngày | 45🪙 ×2 |
| Củ cải tím 🍠 | 30🪙 | 4 ngày | 70🪙 ×2 |
| Bắp cải 🥬 | 45🪙 | 5 ngày | 95🪙 ×2 |
| Cà chua 🍅 | 55🪙 | 5 ngày | 85🪙 ×2 (tái quả 2 đợt) |
| Bắp ngô 🌽 | 80🪙 | 7 ngày | 200🪙 |

### 🐄 Vật nuôi (cho ăn lúa mì/cà rốt/thức ăn → cho sản phẩm)

| Con | Giá | Sản phẩm | Bán |
|---|---|---|---|
| Gà mái 🐔 | 300🪙 | Trứng 🥚 | 35🪙 |
| Cừu 🐑 | 900🪙 | Len 🧶 | 110🪙 |
| Bò sữa 🐮 | 1.200🪙 | Sữa 🥛 | 90🪙 |

Vuốt ve vật nuôi (Tay ✋) tăng độ hạnh phúc — hạnh phúc cao có cơ hội thu hoạch **x2**!

### 🎣 Cá trong ao

Cá rô, cá chép, tôm sông, cá trê, cá lóc, **Cá Koi** hiếm và **Cá Chép Vàng Huyền Thoại** (600🪙) — cá càng hiếm càng giãy mạnh, vùng xanh càng hẹp.

### 📅 Mùa vụ & thời tiết

Một mùa = 14 ngày (Xuân → Hạ → Thu → Đông). Mùa đổi màu cỏ/cây, có mưa tự tưới, **mùa Đông ao đóng băng không câu được, cây ngừng lớn**. Đồng hồ 06:00–24:00, trời tối cửa sổ phát sáng, quá nửa đêm sẽ tự động gục xuống ngủ.

### 📜 Nhiệm vụ

7 nhiệm vụ từ "Thu hoạch 5 cây" → "Câu Cá Chép Vàng Huyền Thoại", thưởng vàng lớn.

## 🚀 Chạy game

```bash
npm install   # (chỉ cần cho Capacitor; chạy web thuần không bắt buộc)
npm start     # mở http://localhost:5173
```

Hoặc không cần Node: `python3 -m http.server 5173 --directory www`

> Game lưu tiến trình tự động bằng `localStorage` trên trình duyệt/thiết bị.

## 📱 Đóng gói APK Android

### Cách 1 — Tự động bằng GitHub Actions (đề xuất)

1. Push code lên GitHub (đã có sẵn workflow `.github/workflows/build-apk.yml`).
2. Vào tab **Actions** → workflow **Build Android APK** → đợi nền xanh (~5 phút).
3. Mở run → mục **Artifacts** → tải `nong-trai-pixel-rpg-apk` → giải nén → `app-debug.apk`.
4. Copy vào điện thoại, cho phép "cài đặt ứng dụng không rõ nguồn gốc" và cài.

### Cách 2 — Build trên máy của bạn

Cần Node 18+, JDK 21, Android SDK/Android Studio:

```bash
npm install
npx cap add android        # chỉ lần đầu (thư mục android/ được .gitignore)
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

Bản debug dùng để chơi thử. Muốn phát hành Google Play cần build **release đã ký** (`.aab`) — xem hướng dẫn ký trong Android Studio.

## 🎨 Tài nguyên & giấy phép

Đồ hoạ trong game dùng pack **[Kenney Tiny Farm](https://kenney.nl/assets/tiny-farm)** của Kenney (phát hành 01-07-2026) theo giấy phép **CC0** — file giấy phép gốc nằm tại `www/assets/kenney-tiny-farm/License.txt`, dùng miễn phí kể cả thương mại (ghi nguồn Kenney được khuyến khích). Cảm ơn Kenney!

| Thành phần | Nguồn |
|---|---|
| Đất trồng (khô/ướt), 6 loại cây trồng theo 3 giai đoạn, gà/bò/cừu, nông dân, nhà + chuồng, cây, đá, máng ăn, dụng cụ... | `tilemap_packed.png` — spritesheet gốc của Kenney Tiny Farm (12×11 tile) |
| Hàng rào gỗ | Cắt từ tranh quảng cáo CC0 của cùng pack bằng [`scripts/build-extras.sh`](scripts/build-extras.sh) → `extras.png` |
| Nền cỏ, đường đất, mặt nước | Màu phẳng lấy từ palette của pack (theo mùa), không phải sprite vẽ tay |
| Âm thanh | Tổng hợp bằng Web Audio API trong `js/audio.js` |
| Cơ chế câu cá mini-game | Tham khảo Pixel-Ponds: https://github.com/RetsardCo/Pixel-Ponds |
| Đóng gói Android | [Capacitor](https://capacitorjs.com/docs) + GitHub Actions |

Muốn thay/đổi sprite: sửa chỉ số tile trong `www/js/game.js` (hàm `drawTile`) và `www/js/data.js` (`stages`, `itemTile`, `bagTile`, `tile`, `ptile`) — logic game không phải đổi.

## 🗂️ Cấu trúc dự án

```
├── www/                  ← web game (thư mục gốc của Capacitor)
│   ├── index.html
│   ├── icon-512.png      ← icon tự vẽ bằng scripts/make-icon.py
│   ├── css/style.css
│   ├── assets/kenney-tiny-farm/   ← sprite Kenney Tiny Farm (CC0) + License.txt
│   └── js/
│       ├── data.js       ← cây trồng, cá, vật nuôi, vật phẩm, nhiệm vụ
│       ├── audio.js      ← âm thanh Web Audio tổng hợp
│       └── game.js       ← engine: bản đồ, di chuyển, trồng/câu/nuôi, vẽ pixel
├── scripts/
│   ├── serve.js          ← server tĩnh chạy thử (npm start)
│   ├── make-icon.py      ← sinh icon 512×512
│   └── build-extras.sh   ← cắt hàng rào từ tranh CC0 của Kenney
├── capacitor.config.json
├── .github/workflows/build-apk.yml   ← tự động build APK
└── package.json
```

## 🛣️ Hướng phát triển

- [ ] Khai mỏ/đào quặng như hầm mỏ trong các game RPG nổi tiếng, chế tạo đồ
- [ ] Nội thất nhà, trang trí nông trại, lịch lễ hội theo mùa
- [ ] Thêm NPC trong làng với lịch trình & hội thoại, hệ thống quà tặng kết bạn
- [ ] Nhiều loại cá theo mùa/thời tiết, câu cá đêm bằng mồi phát sáng
- [ ] Chế biến: lò nướng, máy ép nước, thùng ủ rượu…
- [ ] Chế độ 2 người chơi / lưu đám mây

## 📄 Giấy phép

MIT — xem [LICENSE](LICENSE). Trò chơi này là tác phẩm gốc lấy cảm hứng từ dòng game nông trại (Stardew Valley, Harvest Moon…); mọi tên gọi/đồ hoạ gốc đều thuộc về chủ sở hữu của chúng.
