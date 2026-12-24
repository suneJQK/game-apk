<div align="center">

# 🌾 Nông Trại Pixel RPG

**Game RPG nông trại pixel-art: trồng trọt · chăn nuôi · đánh bắt cá · lên level · làm nhiệm vụ**

[![Build Android APK](https://github.com/suneJQK/game-apk/actions/workflows/build-apk.yml/badge.svg)](https://github.com/suneJQK/game-apk/actions/workflows/build-apk.yml)

HTML5 Canvas thuần (không framework) + Capacitor đóng gói **APK Android** tự động bằng GitHub Actions.

</div>

## 🎮 Cách chơi nhanh

| Hệ thống | Cách làm |
|---|---|
| 🌱 **Trồng trọt** | Cuốc đất ⛏️ → Gieo hạt 🌱 (phím `Q` đổi loại hạt) → Tưới 💧 → **Ngủ** qua đêm cây mới lớn → Thu hoạch bằng Tay ✋ |
| 🐄 **Chăn nuôi** | Mua gà/bò/cừu/heo ở cửa hàng (`B`) → Cho ăn 🌾 (dụng cụ 7) → Chờ có biểu tượng sản phẩm → Tay ✋ ra thu 🥚🥛🧶🍄 |
| 🎣 **Câu cá** | Chọn Cần câu (6), ra bến gỗ bờ ao đông nam → thả vào mặt nước → cá cắn hiện ❗ nhấn nhanh → **Giữ Space/chạm** kéo phao vào vùng xanh |
| 🛏️ **Ngủ & ngày mới** | Hồi năng lượng, cây lớn 1 ngày, vật nuôi đói trở lại. Trời mưa sẽ tự tưới giúp |
| ⭐ **Lên cấp & nhiệm vụ** | Mọi việc đều cho XP. Mở 📜 Nhiệm vụ (`J`) nhận thưởng vàng |

**Điều khiển:** `WASD`/phím mũi tên di chuyển · `1–7` chọn dụng cụ · `Space`/`E` dùng dụng cụ · click ô đất để dùng từ xa · điện thoại có cần analog + nút hành động ⚡ · `I` túi đồ, `B` cửa hàng, `J` nhiệm vụ.

### 🌾 Cây trồng

| Cây | Hạt | Lớn | Bán |
|---|---|---|---|
| Lúa mì 🌾 | 10🪙 | 3 ngày | 25🪙 ×2 |
| Cà rốt 🥕 | 20🪙 | 4 ngày | 45🪙 ×2 |
| Khoai tây 🥔 | 30🪙 | 5 ngày | 80🪙 ×2 |
| Cà chua 🍅 | 35🪙 | 5 ngày | 75🪙 ×2 (tái quả 2 đợt) |
| Dâu tây 🍓 | 50🪙 | 4 ngày | 115🪙 ×2 (tái quả 1 đợt) |
| Bí ngô 🎃 | 80🪙 | 7 ngày | 230🪙 |

### 🐄 Vật nuôi (cho ăn lúa mì/cà rốt/thức ăn → cho sản phẩm)

| Con | Giá | Sản phẩm | Bán |
|---|---|---|---|
| Gà mái 🐔 | 300🪙 | Trứng 🥚 | 35🪙 |
| Cừu 🐑 | 900🪙 | Len 🧶 | 110🪙 |
| Heo 🐷 | 1.000🪙 | Nấm cục 🍄 | 160🪙 |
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

Toàn bộ pixel-art trong game này **được vẽ bằng code Canvas** (gốc tile 16×16 kiểu các game nông trại nổi tiếng, phóng to x2 giữ nét pixel) — repo **không chứa asset đồ hoạ của bất kỳ game nào**. Âm thanh tổng hợp bằng Web Audio API.

Tài nguyên đã khảo sát trên mạng để học hỏi cơ chế/phong cách và có thể dùng để **nâng cấp đồ hoạ** (tải từ nguồn gốc, đọc kỹ giấy phép tại nguồn):

| Tài nguyên | Giấy phép | Dùng để |
|---|---|---|
| [Free Cozy Farm Pixel Starter 16×16 (Honeyfield)](https://lowbitlab-pixelart.itch.io/free-cozy-farm-pixel-starter-honeyfield) — itch.io | CC0 (miễn phí) | Tileset, cây trồng, vật nuôi, icon phong cách Stardew Valley |
| [Hướng dẫn tileset 16×16 kiểu Stardew Valley](https://lowbitlab.github.io/stardew-style-tileset/) | Bài hướng dẫn | Quy chuẩn 16×16, palette, ánh sáng |
| [Farming Sim pixel art — FreePixel](https://freepixel.art/browse/farming/) | Miễn phí (theo trang) | Sprite cây trồng/vật nuôi/dụng cụ tham khảo |
| [Pixel-Ponds (GitHub)](https://github.com/RetsardCo/Pixel-Ponds) | Xem repo gốc | Tham khảo cơ chế farm + mini-game câu cá HTML5 |
| [Capacitor](https://capacitorjs.com/docs) | MIT | Đóng gói web game thành app Android |

Muốn thay đồ hoạ: tải pack CC0 ở trên, cắt sprite rồi thay các hàm `drawTree`, `drawCrop`, `drawAnimal`, `drawHuman` trong `www/js/game.js` bằng `drawImage` — logic game không phải đổi.

## 🗂️ Cấu trúc dự án

```
├── www/                  ← web game (thư mục gốc của Capacitor)
│   ├── index.html
│   ├── icon-512.png      ← icon tự vẽ bằng scripts/make-icon.py
│   ├── css/style.css
│   └── js/
│       ├── data.js       ← cây trồng, cá, vật nuôi, vật phẩm, nhiệm vụ
│       ├── audio.js      ← âm thanh Web Audio tổng hợp
│       └── game.js       ← engine: bản đồ, di chuyển, trồng/câu/nuôi, vẽ pixel
├── scripts/
│   ├── serve.js          ← server tĩnh chạy thử (npm start)
│   └── make-icon.py      ← sinh icon 512×512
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
