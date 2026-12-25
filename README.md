# game-apk

Kho asset đồ hoạ cho game mobile.

## Nội dung

* `tải xuống*.png` — 5 ảnh mẫu pixel-art ban đầu (sprite strip + sheet avatar),
  dùng làm chuẩn phong cách.
* **[`assets/dark-xianxia/`](assets/dark-xianxia/)** — **Bộ tài nguyên nhân vật
  thể loại Tiên Hiệp Hắc Ám** dựng từ chính các ảnh mẫu trên:
  7 nhân vật có animation, 7 avatar UI, 1 chân dung bust, 9 linh khí, atlas JSON
  và gallery xem trực tiếp.

  → Mở [`assets/dark-xianxia/index.html`](assets/dark-xianxia/index.html) để xem,
  hoặc đọc [`assets/dark-xianxia/README.md`](assets/dark-xianxia/README.md) để
  biết quy ước frame, cách import vào Unity/Godot/JS và cách sinh lại asset.
* `tools/build_assets.py` — pipeline sinh asset (tách nền, cắt frame, ép bảng
  màu, xuất sheet/atlas/avatar/gallery).
