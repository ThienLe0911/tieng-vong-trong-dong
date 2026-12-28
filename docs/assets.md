# Nguồn tài nguyên

## Tình trạng model

- Ngày kiểm tra: 28/12/2026. Phiên làm việc **không có công cụ Meshy**, nên chưa gọi được `get_balance` hay `get_account`. Chưa biết gói và số credit.
- Credit đã dùng: **0 trên trần 1.000**.
- Cả 20 nhân vật trong `public/models/manifest.json` đang là **model tạm** (`"source": "temp"`), dựng bằng code trong `scripts/build-models.ts`, chạy lại bằng `npm run models`. Menu có dòng ghi chú khi còn model tạm.
- Mạng của môi trường đang chặn `mcp.meshy.ai`, `api.meshy.ai` và `assets.meshy.ai`. Connector claude.ai đi đường riêng, nhưng tải file GLB về cần thêm `assets.meshy.ai` vào Allowed domains.

## Tài nguyên khác

| Tài nguyên | Nguồn | Giấy phép |
|---|---|---|
| Font Be Vietnam Pro | gói `@fontsource/be-vietnam-pro` | SIL OFL 1.1 |
| Font Phudu | gói `@fontsource/phudu` | SIL OFL 1.1 |
| Cảnh vật, hiệu ứng, hoa văn trống, biểu tượng chiêu | tự dựng bằng code trong repo | của dự án |
| Mọi âm thanh và nhạc | tổng hợp bằng Web Audio, không có file | của dự án |

## Kế hoạch tạo model bằng Meshy

Làm An trước, kiểm chất lượng và credit thật, rồi mới làm tiếp. Mọi prompt thêm đoạn chung:

> low-poly stylized game character, flat shaded facets, clean silhouette, muted hand-painted colors, Vietnamese folklore, Dong Son bronze motifs, full body, A-pose, facing forward, no base

Giá tham khảo: model có texture 30, gắn xương 5, animation 3 mỗi động tác, remesh 5.

| Mục trong manifest | Prompt riêng | Xương | Động tác cần | Credit ước tính |
|---|---|---|---|---|
| `an` | 19-year-old Vietnamese bronze caster girl, hair bun, indigo shirt with rolled sleeves, scorched leather apron, carrying a bronze drum mallet as long as her body | Có | idle, atk1, atk2, atk3, dodge, q, e, r, f, hit, die | 74 |
| `cu-tram` | giant bronze armor golem, hunched old man inside, drum shard on chest, greenish patina, drum-shaped hammer | Có | idle, atk1, atk2, atk3, knock, hit, die | 62 |
| `moc-tinh` | giant tree spirit, humanoid ancient sandalwood tree, glowing hollow in chest, mossy shoulders, root feet | Có | idle, atk1, atk2, e, hit, die | 59 |
| `ho-tinh` | fox-faced woman spirit, violet robe, nine blue flame tail ribbons, proud pose | Có | idle, atk1, atk2, q, spin, hit, die | 62 |
| `vo-thanh` | tall thin figure draped in white scarves, bronze mask without mouth, dark blue robe | Có | idle, atk1, atk2, atk3, q, e, r, f, hit, die | 71 |
| `ngan` | 19-year-old Vietnamese drummer woman, white shawl, old-style dress, long black hair, bronze headband | Có | idle, atk2, sit, knock | 53 |
| `tram` | hunched old bronze master, white beard, blackened hands, brown clothes | Có | idle, sit, knock, work | 53 |
| `ma-re` | root ghoul made of twisted roots, long arms, dim eyes | Có | idle, attack, hit, die | 53 |
| `linh-vo-oc` | sea snail shell soldier, shell armor, large shell shield | Có | idle, attack, hit, die | 53 |
| `tuong-dat` | bulky clay statue with glowing cracks | Có | idle, attack, hit, die | 53 |
| `bong-cao` | shadow fox, blue ember tail | Bốn chân, giữ chuyển động hiện có | | 35 |
| `ngu-tinh` | colossal stone-scaled fish head and body, glowing eyes, drum shard on forehead | Không | bằng code | 35 |
| `dom` | bronze Lac bird, chicken-sized, glowing engraved patterns, one chipped wing | Không | bằng code | 35 |
| `nam-cam` | round mushroom creature with sealed mouth | Không | bằng code | 35 |
| Tổng | | | | khoảng 733 |

Dân làng, hình nộm và Màn Câm (khối sương) giữ bản dựng bằng code, trừ khi còn dư credit. Tổng ước tính cao hơn khoảng 650–700 đã nêu lúc đầu một chút, vẫn dưới trần 1.000.

### Cách thay một model

1. Tải GLB về ngay (link của Meshy hết hạn), nén: `npx @gltf-transform/cli optimize vao.glb public/models/an.glb --compress meshopt --texture-compress webp --texture-size 1024`.
2. Sửa mục trong `public/models/manifest.json`: `"source": "meshy"`, `height` (mét), `clips` để nối tên animation của Meshy với tên động tác trong game. Không sửa luật chơi.
3. Chạy `npm test` và `npm run e2e`. Hai ca `[HA-01]`, `[HA-03]` kiểm file, động tác và chân chạm đất.
4. Ghi vào bảng dưới.

| Model | Prompt | Task id | Credit | Ngày |
|---|---|---|---|---|
| Chưa có | | | | |
