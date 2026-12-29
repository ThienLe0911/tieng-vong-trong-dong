# Tài liệu tổng: Tiếng Vọng Trống Đồng

Cập nhật 29/12/2026. Bản chơi: https://thienle0911.github.io/tieng-vong-trong-dong/.

**Tình trạng: chơi được từ đầu đến cả hai kết.** Nhân vật, cảnh vật và âm thanh đều dựng bằng code, không tốn phí. Còn hai mục phải đo bằng tay (mục 8).

| Hạng mục | Kết quả |
|---|---|
| Nội dung theo kịch bản | Đủ mở đầu, 5 ải, 6 boss, 5 loại quái, 4 chiêu, 4 Tiếng Vọng, 2 kết |
| Test luật chơi (Vitest) | 484 ca đạt, 0 trượt; 3 ca không áp dụng cho con không có chân |
| Test chơi thật (Playwright) | 37 trên 37 ca đạt |
| Tiêu chí trong spec | 97: 95 có ca tự động và đạt, 2 kiểm tay, 0 chưa đạt |
| Chi phí model | 0 đồng, 0 credit Meshy |

## Mục lục

1. Cốt truyện và kịch bản
2. Hướng dẫn chơi
3. Chiêu thức
4. Quái
5. Boss
6. Kiến trúc
7. Nguồn model và credit
8. Kết quả kiểm thử
9. Điểm lệch, việc tồn đọng, việc cần bạn làm

## 1. Cốt truyện và kịch bản

Chép nguyên từ bản đã duyệt [docs/vision/kich-ban.md](vision/kich-ban.md). Nếu hai nơi khác nhau thì bản đã duyệt đúng.

### Tóm tắt

Làng Đồng Vọng sống nhờ một chiếc trống đồng cổ. Đêm nào trống cũng phải vang, nếu không Màn Câm sẽ tràn xuống: một thứ sương nuốt mọi âm thanh, và con gì mất tiếng quá lâu thì hóa quái.

Một đêm, trống vỡ. An, cô thợ đúc 19 tuổi, vác chiếc dùi trống đi tìm bốn mảnh vỡ. Cô tưởng mình đi diệt kẻ phá trống. Càng đi, cô càng hiểu vì sao kẻ ấy làm vậy: chiếc trống cứu cả vùng bằng cách xóa dần người đánh nó khỏi trí nhớ mọi người.

**Câu hỏi của câu chuyện:** nếu sự bình yên của tất cả được trả bằng một người bị lãng quên, ta có quyền làm ngơ không?

Ba boss đầu dựa trên Mộc Tinh, Hồ Tinh và Ngư Tinh trong *Lĩnh Nam chích quái*. Phần còn lại là sáng tác mới.

### Luật của thế giới

1. Tiếng trống đẩy lùi Màn Câm.
2. Mỗi đêm đánh trống, người đánh mất một chút tên mình trong trí nhớ người khác. Mất hết thì không ai còn thấy hay nghe được họ.
3. Vật gì bị Màn Câm chiếm sẽ hóa quái. Đánh bại nó là trả lại tiếng cho nó, không phải giết nó. Quái tan thành đốm sáng kèm một âm thanh: tiếng ếch, tiếng gió, tiếng trẻ cười.

### Nhân vật

| Nhân vật | Vai trò | Ngoại hình | Tính cách, giọng nói |
|---|---|---|---|
| **An** | Người chơi, thợ đúc đồng, 19 tuổi | Tóc búi, áo chàm xắn tay, tạp dề da cháy sém, vác dùi trống đồng dài bằng thân người | Thẳng tính, hay cãi, nói ngắn. Sợ nhất là bị bỏ lại |
| **Đốm** | Chim Lạc bạn đồng hành, chỉ đường, gợi ý | Chim đồng to bằng con gà, hoa văn phát sáng, một cánh sứt | Lắm lời, tự ái. Luôn hát một bài thiếu mất bốn nốt |
| **Cụ Trầm** | Thầy của An, người đánh trống đương nhiệm, boss ải 4 | Lưng còng, râu bạc, bàn tay chai đen | Ít nói, thường gõ nhịp thay lời |
| **Vô Thanh** | Phản diện, boss cuối | Dáng người cao gầy phủ khăn trắng, mặt nạ đồng không có miệng | Không có tiếng, lời hiện bằng chữ. Không ác, chỉ kiệt sức |
| **Mộc Tinh** | Thần rừng bị chiếm, boss ải 1 | Người cây khổng lồ, ngực có hốc sáng | Già, chậm, hiền khi tỉnh |
| **Hồ Tinh** | Thần đầm bị chiếm, boss ải 2 | Người phụ nữ mặt cáo, chín dải đuôi lửa xanh | Mỉa mai, kiêu hãnh |
| **Ngư Tinh** | Thần biển bị chiếm, boss ải 3 | Cá khổng lồ vảy đá, trồi lên từ xoáy nước | Nói từng từ, vang như sấm |

**Bí mật (chỉ lộ ở ải 4–5):** Vô Thanh tên thật là **Ngân**, nghĩa là tiếng vang ngân. Ba trăm năm trước cô cũng 19 tuổi, đánh trống suốt ba đêm liền để cứu cả vùng và bị quên sạch. Chính Ngân đã khắc con chim Lạc lên mặt trống. Bốn nốt Đốm quên chính là tên cô.

### Kịch bản chi tiết

#### MỞ ĐẦU — Làng Đồng Vọng

*Chạng vạng. Khói lò đúc. An kéo bễ, cụ Trầm gõ thử một chiếc chiêng nhỏ. Một bác hàng xóm đi ngang.*

**Hàng xóm:** An đấy à! Chào cả… ông… ông gì ấy nhỉ?
**An:** Cụ Trầm! Bác ở cạnh nhà cụ bốn chục năm rồi đấy!
**Hàng xóm:** Ừ nhỉ. Già rồi, lẩn thẩn quá.
**An:** *(cười)* Thầy xem, cả làng này đãng trí.
**Cụ Trầm:** *(gõ hai nhịp chậm)* …Ừ. Đãng trí.

> *Hướng dẫn: di chuyển, đánh ba hình nộm rơm, né, dùng Nhịp Lửa.*

*Đêm xuống. Cụ Trầm bước lên đài trống. Tiếng trống đầu tiên vang. Đến tiếng thứ hai, một bóng trắng đứng sẵn ở đó, đặt tay lên mặt trống. Mọi âm thanh tắt hẳn. Trống vỡ làm bốn, các mảnh bay về bốn hướng. Sương trắng tràn qua làng.*

*Âm thanh trở lại. Cụ Trầm biến mất. Dưới đất còn chiếc dùi trống và một con chim đồng đang lồm cồm bò dậy.*

**Đốm:** Ái… Ai đánh rơi tôi thế? Ba trăm năm nằm yên trên mặt trống, chưa ai dám đánh rơi tôi!
**An:** Con chim… biết nói.
**Đốm:** Con người biết nói. Đấy, tôi cũng ngạc nhiên này.
**An:** Thầy tôi đâu?
**Đốm:** Không biết. Nhưng tôi nghe được bốn mảnh trống. Mảnh gần nhất ở trong rừng, và nó đang khóc.
**An:** *(nhấc dùi)* Dẫn đường.

---

#### ẢI 1 — Rừng Chiên Đàn

**Bối cảnh:** rừng cổ thụ, sương dày, nấm phát sáng. Lá rơi không thành tiếng.
**Quái:** Ma Rễ, Nấm Câm.

*Mở ải:*
**An:** Im quá. Rừng mà không có tiếng ve.
**Đốm:** Tôi hát cho đỡ sợ nhé? *Là la… hừm hừm… la…* Quên mất bốn nốt rồi.
**An:** Bốn nốt mà cũng quên?
**Đốm:** Đấy là bốn nốt quan trọng nhất!

*Sau trận đầu, một Ma Rễ tan đi, để lại tiếng ve kêu ran.*
**An:** Nó… là con ve?
**Đốm:** Là tiếng của con ve. Cô trả lại cho nó rồi đấy.

**Tiếng Vọng 1 (trong hốc cây sau thác):** *Bàn tay một cô gái khắc hình chim lên mặt trống còn nóng.* "Khắc thêm cánh cho mày, để có đi đâu mày cũng biết đường về." — *Hiện chữ **N**.*

**Boss: MỘC TINH**

*Cây chiên đàn giữa rừng cựa mình, nhổ rễ đứng dậy. Mảnh trống găm trong ngực.*
**Mộc Tinh:** TRẢ… LẠI… IM… LẶNG…

- **Giai đoạn 1:** quật tay theo hàng, đâm rễ từ dưới đất.
- **Giai đoạn 2 (còn 50% máu):** gọi Nấm Câm, dậm đất tạo sóng tròn. Đánh vào hốc ngực sáng gây thêm sát thương.

*Sau trận, Mộc Tinh quỳ xuống, lá xanh trở lại.*
**Mộc Tinh:** Ta mơ thấy mình câm… Cảm ơn, người đánh trống.
**An:** Tôi là thợ đúc. Người đánh trống là thầy tôi.
**Mộc Tinh:** Lạ nhỉ. Người đánh trống ta nhớ… là một cô gái. Tên là… *(im lặng lâu)* Ta là cây. Cây không quên. Vậy mà ta quên.

> *Nhận mảnh trống 1. Mở khóa **Sóng Trống**.*

---

#### ẢI 2 — Đầm Xác Cáo

**Bối cảnh:** đầm nước ban đêm, nhà sàn bỏ hoang, đèn lồng xanh lơ lửng.
**Quái:** Bóng Cáo.

*Mở ải. Một ngôi nhà sáng đèn, có bóng cụ Trầm ngồi bên bếp.*
**An:** Thầy!
**Bóng cụ Trầm:** An về rồi à. Ngồi xuống. Không phải đi đâu nữa.
**Đốm:** An. Thầy cô gõ nhịp trước khi nói. Người này không gõ.
**An:** *(siết dùi)* …Ừ. Tôi biết.
*Căn nhà tan thành sương. Bóng Cáo lao ra.*

**Tiếng Vọng 2 (dưới gầm nhà sàn thứ ba):** *Cô gái đứng giữa chợ, người qua lại bước xuyên qua cô.* "Mẹ ơi. Mẹ. Con đây mà." — *Hiện chữ **G**.*

**Boss: HỒ TINH**

**Hồ Tinh:** Cô bé đánh thức cả đầm của ta chỉ để tìm một ông già? Cô có chắc mình còn nhớ mặt ông ta không?
**An:** Râu bạc. Tay đen. Nấu cơm lúc nào cũng khê. Nhớ rõ.
**Hồ Tinh:** Vậy thì nhớ cho kỹ. Sắp chẳng còn ai nhớ hộ cô đâu.

- **Giai đoạn 1:** lướt và cào, phóng cầu lửa xanh.
- **Giai đoạn 2 (60%):** phân thân làm ba, chỉ bản thật có bóng in trên nước.
- **Giai đoạn 3 (25%):** chín đuôi quét vòng tròn, chừa khe hở để né.

*Sau trận, lửa xanh chuyển thành lửa ấm.*
**Hồ Tinh:** Ta lừa được cả thiên hạ, vậy mà có kẻ xóa được trí nhớ của ta. Bực thật.
**An:** Kẻ nào? Người phủ khăn trắng?
**Hồ Tinh:** Người phủ khăn trắng không xóa của ai cả. Người ấy *bị* xóa. Cô nên tự hỏi chiếc trống ăn gì để kêu to đến thế.
**Đốm:** *(nhỏ giọng)* …Tôi không thích câu đó.

> *Nhận mảnh trống 2. Mở khóa **Vòng Đồng**.*

---

#### ẢI 3 — Ghềnh Ngư Tinh

**Bối cảnh:** bãi đá đen, xác thuyền, giông bão mà không nghe tiếng sóng.
**Quái:** Lính Vỏ Ốc.

*Mở ải:*
**An:** Đốm. Bác hàng xóm quên tên thầy. Không phải đãng trí, đúng không?
**Đốm:** Tôi nằm trên mặt trống. Tôi thấy tay người đánh, không bao giờ thấy mặt. Có nhiều đôi tay lắm, An ạ. Tôi chưa từng hỏi họ đi đâu.
**An:** Sao không hỏi?
**Đốm:** Vì tôi sợ câu trả lời.

**Tiếng Vọng 3 (trong khoang thuyền đắm):** *Cô gái đánh trống giữa bão, tay rớm máu, thuyền chài lần lượt cập bờ.* "Về hết chưa? Còn ai ngoài kia không? Vậy tôi đánh thêm một đêm nữa." — *Hiện chữ **Â**.*

**Boss: NGƯ TINH**

*Mặt biển lõm xuống thành xoáy. Đầu cá khổng lồ trồi lên, mảnh trống găm trên trán.*
**Ngư Tinh:** BIỂN. PHẢI. NGỦ.

*Đánh trên một mỏm đá tròn, Ngư Tinh trồi lên quanh rìa.*
- **Giai đoạn 1:** đớp mỏm đá, phun cột nước. Phản cột nước bằng Vòng Đồng để làm nó choáng.
- **Giai đoạn 2 (50%):** quật đuôi vỡ một phần mỏm đá, triều dâng thu hẹp chỗ đứng.

*Sau trận, tiếng sóng ùa về.*
**Ngư Tinh:** BA ĐÊM. MỘT NGƯỜI. ĐÁNH TRỐNG. BA ĐÊM.
**An:** Rồi người đó đi đâu?
**Ngư Tinh:** KHÔNG ĐI. VẪN ĐỨNG ĐÓ. KHÔNG AI THẤY.
*An nhìn xuống chiếc dùi trong tay mình.*

> *Nhận mảnh trống 3. Mở khóa **Chim Lạc Giáng**.*

---

#### ẢI 4 — Lò Đúc Cổ

**Bối cảnh:** lòng núi lửa, kênh đồng nóng chảy, hàng trăm chiếc trống hỏng xếp thành vách.
**Quái:** Tượng Đất.

*Mở ải. Trên vách là một hàng dấu tay, dưới mỗi dấu có một chỗ khắc tên đã mòn nhẵn.*
**An:** Dấu tay những người đánh trống. Tên bị mài hết rồi.
**Đốm:** Không ai mài cả. Chữ cũng quên họ.
*Dấu tay cuối cùng còn mới. Tên chỉ còn đọc được một nửa: "Tr…"*
**An:** …Thầy.

**Tiếng Vọng 4 (sau chiếc trống hỏng lớn nhất):** *Cô gái đứng trước trống, khăn trắng phủ dần lên người.* "Tôi không cần được cảm ơn. Tôi chỉ muốn có ai đó gọi tôi về ăn cơm." — *Hiện chữ **N**.*

**Boss: CỤ TRẦM, Giáp Đồng**

*Một bộ giáp đồng khổng lồ quỳ bên lò. Bên trong là cụ Trầm, mảnh trống thứ tư ghì trên ngực. Cụ đã tự ôm lấy mảnh trống để giữ Màn Câm lại trong núi.*
**An:** Thầy! Con đây! An đây!
**Cụ Trầm:** *(gõ hai nhịp chậm lên giáp)* …Đừng… lại gần… con.
*Mắt giáp sáng trắng. Giáp đứng dậy.*

- **Giai đoạn 1:** búa nện, sóng đồng nóng chạy theo đường thẳng.
- **Giai đoạn 2 (50%):** giáp nứt, cụ gõ nhịp báo trước chính đòn của mình để An né. *Thầy vẫn đang dạy trò.*

*Sau trận, giáp vỡ. An đỡ cụ. Cụ mở miệng nhưng không còn tiếng.*
**An:** Thầy biết từ đầu. Biết là đánh trống thì sẽ bị quên. Sao thầy không nói?
*Cụ Trầm gõ nhịp lên mu bàn tay An. Phụ đề: "Vì con sẽ giành đánh thay."*
**An:** *(khóc, rồi cười)* Đúng là con sẽ giành thật.
*Cụ đặt chiếc dùi cũ của mình vào tay cô.*

> *Nhận mảnh trống 4 và **Dùi của thầy**.*

---

#### ẢI 5 — Đài Im Lặng

**Bối cảnh:** một đài trống lơ lửng giữa biển sương trắng, bậc thang ghép từ kỷ vật bị quên: guốc, nón, thư, đồ chơi. Không nhạc nền, chỉ có tiếng bước chân và hơi thở của An.
**Quái:** Ma Rễ, Bóng Cáo, Tượng Đất, trong một chặng leo ngắn.

*Trên đỉnh, Vô Thanh đứng quay lưng, tay đặt lên khung trống rỗng. Lời hiện bằng chữ giữa không trung.*
**Vô Thanh:** `Ngươi mang trống trở lại. Để ai đánh?`
**An:** Tôi.
**Vô Thanh:** `Rồi ai nhớ ngươi?`
**An:** …
**Vô Thanh:** `Ba trăm năm ta đứng cạnh họ. Không ai rót cho ta một chén nước. Để tất cả cùng im lặng. Như thế mới công bằng.`

**Boss: VÔ THANH**

- **Giai đoạn 1:** dải khăn quất tầm xa, dịch chuyển ra sau lưng An.
- **Giai đoạn 2 (65%):** tắt hẳn âm thanh. Không còn tiếng trống báo đòn, chỉ còn dấu hiệu trên mặt đất.
- **Giai đoạn 3 (30%):** mặt nạ nứt. Vô Thanh dùng lại chính các chiêu của An. *Cô cũng từng là người đánh trống.*

*Khi Vô Thanh còn 10% máu, trận đấu rẽ nhánh theo số Tiếng Vọng đã tìm được.*

---

#### KẾT 1 — "Người đánh trống" (chưa đủ 4 Tiếng Vọng)

*An tung đòn cuối. Vô Thanh tan thành sương. Trống được đúc lại. Màn Câm vẫn tràn tới. An nhìn chiếc dùi, rồi đánh.*

*Trống vang. Bình minh. Vài mùa sau, An đi qua chợ làng.*
**Hàng xóm:** Chào cô… cô gì ấy nhỉ?
**An:** *(cười)* Không sao đâu bác.
*Đốm đậu trên vai cô.*
**Đốm:** An. Tên cô là An. Tối nào tôi cũng nhắc lại, để khỏi quên.
**An:** Còn bốn nốt kia?
**Đốm:** Vẫn chưa nhớ ra. Mà tôi cứ thấy… chúng ta đã bỏ sót ai đó.

> *Màn hình kết hiện số Tiếng Vọng còn thiếu và cho phép chơi lại ải.*

#### KẾT 2 — "Gọi tên" (đủ 4 Tiếng Vọng)

*Đốm bỗng hát trọn bài. Bốn nốt vang lên, bốn chữ cái ghép lại giữa không trung: **N – G – Â – N**.*

**Đốm:** Tôi nhớ rồi. Người khắc cánh cho tôi. Trời ơi, tôi nhớ rồi!

> *Người chơi giữ phím **F** để **Gọi tên**.*

**An:** NGÂN!
*Mặt nạ vỡ. Lần đầu sau ba trăm năm có một tiếng nói.*
**Ngân:** …Ai… gọi tôi đấy?
**An:** Em là An. Muộn rồi, chị về ăn cơm đi.

*Không còn ai giữ, Màn Câm trỗi dậy thành một khối sương khổng lồ.*

**Trận cuối: MÀN CÂM.** *An và Ngân đánh cùng nhau. Mỗi lần trúng đòn, một âm thanh từ các ải trước trở lại: tiếng ve, tiếng lửa, tiếng sóng, tiếng gõ của thầy. Bốn âm thanh hòa thành nhạc nền chính của game.*

*Trống được đúc lại trong sân làng. An cầm dùi, nhưng không đánh. Cô đưa nó cho bác hàng xóm.*
**An:** Mỗi người một tiếng. Trống lấy của mỗi người một chút thôi.
**Hàng xóm:** Mất một chút là mất gì?
**Ngân:** Chắc là quên chỗ để dép.
**Hàng xóm:** Ôi dào, cái đó tôi quên sẵn rồi!

*Cả làng xếp hàng, mỗi người đánh một tiếng. Tên những người đánh trống xưa hiện lại trên vách lò. Trên mặt trống mới, cạnh hình chim Lạc, có thêm hai chữ: **Ngân** và **Trầm**.*

*Cảnh cuối: một mâm cơm. An, cụ Trầm, Ngân. Cơm khê. Cụ Trầm gõ hai nhịp. Lần này Ngân gõ đáp lại.*

**HẾT**

## 2. Hướng dẫn chơi

Chơi trên máy tính, bằng Chrome, Edge hoặc Firefox bản mới, có chuột và bàn phím.

| Phím | Việc |
|---|---|
| W A S D | Di chuyển |
| Chuột, hoặc phím mũi tên | Xoay camera |
| Chuột trái, hoặc J | Đánh, bấm liên tiếp hoặc giữ để ra chuỗi 3 đòn; vừa chạy vừa đánh được |
| Space | Né, không trúng đòn trong lúc lướt |
| Q, E, R, F | Bốn chiêu |
| Enter | Sang câu thoại kế; giữ để bỏ qua cảnh |
| Esc | Tạm dừng |

- Vùng đỏ dưới đất là chỗ đòn sắp chạm. Mỗi đòn lớn của boss còn báo bằng một hồi trống.
- Đốm bay trước để chỉ đường. Khi nó sáng nhấp nháy là gần một Tiếng Vọng. Sạch bãi cạnh ngách mà chưa nhặt thì Đốm bay về phía ngách vài giây, và có cột sáng nhạt phía trên chỗ giấu ([ảnh trước và sau](images/nang-cap/ngach-truoc-sau.jpg)).
- Mỗi ải 1–4 giấu một Tiếng Vọng: trong hốc cây sau thác, dưới gầm nhà sàn thứ ba, trong khoang thuyền đắm, sau chiếc trống hỏng lớn nhất. Đủ bốn thì mở Kết 2.
- Thua thì về điểm lưu gần nhất, không mất chiêu hay Tiếng Vọng. Chơi lại ải bất cứ lúc nào từ mục Chọn ải.
- Tiến trình lưu trong trình duyệt. Xóa dữ liệu trang là mất.

## 3. Chiêu thức

| Phím | Chiêu | Tác dụng | Sát thương | Hồi (giây) | Mở khóa |
|---|---|---|---|---|---|
| Chuột trái | Đánh thường | Chuỗi 3 đòn, đòn cuối hất lùi. Giữ phím di chuyển thì vẫn đi được 70% tốc độ ở đòn 1, 2 và 45% ở đòn 3 | 11, 12, 22 | Không | Từ đầu |
| Space | Né | Lướt 5,2 m, bất tử 0,38 giây | | 1,5 | Từ đầu |
| Q | Nhịp Lửa | Lao tới bổ dùi, cháy thêm 3 giây | 26 + 18 cháy | 5 | Từ đầu |
| E | Sóng Trống | Đẩy lùi và làm choáng quanh An, phá khiên | 18 | 9 | Sau ải 1 |
| R | Vòng Đồng | Chặn sát thương 3 giây, phản đạn | | 14 | Sau ải 2 |
| F | Chim Lạc Giáng | Đốm khổng lồ bổ xuống một vùng | 130 | 35 | Sau ải 3 |

Dùi của thầy (sau ải 4): sát thương tăng 25%, mọi thời gian hồi giảm 20%.

## 4. Quái

| Quái | Ải | Máu | Sát thương | Cách đánh | Âm thanh trả lại |
|---|---|---|---|---|---|
| Ma Rễ | 1, 5 | 46 | 10 | Đi chậm, vung tay. Lùi ra khi nó giơ tay | Tiếng ve |
| Nấm Câm | 1 | 24 | 20 | Phình rồi nổ. Hạ trước khi nổ, hoặc tránh xa | Tiếng ếch |
| Bóng Cáo | 2, 5 | 34 | 9 | Nhanh, cắn rồi lùi | Tiếng gió |
| Lính Vỏ Ốc | 3 | 62 | 13 | Khiên phía trước. Vòng ra sau, hoặc dùng Sóng Trống | Tiếng chim biển |
| Tượng Đất | 4, 5 | 135 | 24 | Đòn rộng, báo trước lâu | Tiếng trẻ cười |

## 5. Boss

| Boss | Ải | Máu | Giai đoạn | Đòn và mẹo |
|---|---|---|---|---|
| Mộc Tinh | 1 | 1.350 | 50% | Quật tay theo hàng, đâm rễ. Giai đoạn 2 gọi Nấm Câm, dậm sóng tròn rồi lộ hốc ngực: đánh từ phía trước được gấp đôi |
| Hồ Tinh | 2 | 1.550 | 60%, 25% | Lướt cào, cầu lửa. Phân thân làm ba, bản thật có bóng dưới nước. Chín đuôi quét vòng, đứng vào khe hở |
| Ngư Tinh | 3 | 1.700 | 50% | Đớp đá, phun nước: bật Vòng Đồng để phản và làm choáng. Giai đoạn 2 mỏm đá vỡ dần |
| Cụ Trầm, Giáp Đồng | 4 | 2.100 | 50% | Búa nện, sóng đồng chạy thẳng. Giai đoạn 2 cụ gõ nhịp báo trước: hai nhịp là búa đôi, ba nhịp là sóng đồng quạt |
| Vô Thanh | 5 | 2.800 | 65%, 30% | Dải khăn, hiện ra sau lưng. Giai đoạn 2 tắt hẳn tiếng, chỉ còn vùng đỏ. Giai đoạn 3 dùng bốn chiêu của An. Còn 10% máu thì rẽ nhánh kết |
| Màn Câm | 5, Kết 2 | 2.600 | 80%, 60%, 40%, 20% | Vươn tay, sương rơi, sóng sương, nuốt chửng. Ngân đánh cùng. Mỗi nấc trả lại một âm thanh |

Mọi con số nằm trong một file: `src/core/data/balance.ts`.

## 6. Kiến trúc

- Three.js, TypeScript, Vite, Web Audio, Vitest, Playwright, GitHub Actions, GitHub Pages.
- **Luật chơi tách khỏi phần vẽ.** `src/core` chạy theo bước cố định 1/60 giây, không biết tới trình duyệt, nên test được không cần WebGL. Phần hình, tiếng, giao diện chỉ đọc trạng thái và sự kiện.
- **Model qua manifest.** Thay file trong `public/models/manifest.json` là đổi nhân vật, không sửa luật chơi.
- **Bản build riêng cho kiểm thử.** Người chơi máy bấm nút qua luật chơi thật và chạy nhanh. Bản phát hành không chứa phần này, có test xác nhận.

| Quyết định | Trạng thái |
|---|---|
| [001 Bộ công nghệ](architecture/decisions/001-cong-nghe.md) | Accepted |
| [002 Tách luật chơi](architecture/decisions/002-tach-luat-choi.md) | Proposed, chờ bạn xem |
| [003 Model qua manifest](architecture/decisions/003-model-qua-manifest.md) | Proposed, chờ bạn xem |
| [004 Bản build kiểm thử](architecture/decisions/004-ban-build-kiem-thu.md) | Proposed, chờ bạn xem |
| [005 Bộ nhân vật dựng bằng code](architecture/decisions/005-model-dung-bang-code.md) | Accepted, thay phần model của 001 |

Spec, việc và kiểm chứng của từng lát: [docs/features/game](features/game/spec.md). Cách chạy: [README](../README.md).

## 7. Nguồn model và credit

20 nhân vật, mỗi người một file GLB, tổng 5,3 MB, dựng bằng `scripts/build-models.ts`. Đây là bản chính thức. Kế hoạch đầu là dùng Meshy, nhưng gói miễn phí không cho tải model về, nên người dùng quyết định ngày 28/12/2026 không tốn phí và bỏ Meshy ([CHG-01](features/game/hinh-am/spec.md#change-log), [ADR 005](architecture/decisions/005-model-dung-bang-code.md)). Đã dùng 0 credit. Nguồn của mọi tài nguyên: [assets.md](assets.md).

Cả 20 đã được dựng lại chi tiết hơn: An và Mộc Tinh ở [CHG-02](features/game/hinh-am/spec.md#change-log), phần còn lại ở [CHG-03](features/game/hinh-am/spec.md#change-log). Luật chơi, vùng va chạm, chiều cao và động tác giữ nguyên; riêng động tác của An được viết lại ở CHG-08.

| Nhân vật | Tam giác trước → sau | Trần | File trước → sau | Ảnh trước và sau |
|---|---|---|---|---|
| An | 1.280 → 9.946 | 10.000 | 106 → 284 KB | [cận cảnh](images/nang-cap/an-can-canh.jpg), [lúc chơi](images/nang-cap/an-luc-choi.jpg), [ra đòn](images/nang-cap/an-ra-don.jpg) |
| Mộc Tinh | 1.260 → 13.999 | 14.000 | 96 → 381 KB | [cận cảnh](images/nang-cap/moc-tinh-can-canh.jpg), [lúc chơi](images/nang-cap/moc-tinh-luc-choi.jpg), [ra đòn](images/nang-cap/moc-tinh-ra-don.jpg) |
| Hồ Tinh | 1.088 → 13.995 | 14.000 | 131 → 404 KB | [cận cảnh](images/nang-cap/ho-tinh-can-canh.jpg), [lúc chơi](images/nang-cap/ho-tinh-luc-choi.jpg) |
| Cụ Trầm trong Giáp Đồng | 1.102 → 13.878 | 14.000 | 82 → 378 KB | [cận cảnh](images/nang-cap/cu-tram-giap-dong-can-canh.jpg), [lúc chơi](images/nang-cap/cu-tram-giap-dong-luc-choi.jpg), [lúc nứt](images/nang-cap/cu-tram-giap-dong-nut.jpg) |
| Ngư Tinh | 1.840 → 11.714 | 14.000 | 58 → 341 KB | [cận cảnh](images/nang-cap/ngu-tinh-can-canh.jpg), [lúc chơi](images/nang-cap/ngu-tinh-luc-choi.jpg) |
| Vô Thanh | 1.000 → 12.862 | 14.000 | 109 → 286 KB | [cận cảnh](images/nang-cap/vo-thanh-can-canh.jpg), [lúc chơi](images/nang-cap/vo-thanh-luc-choi.jpg) |
| Màn Câm | 1.212 → 9.812 | 14.000 | 35 → 126 KB | [cận cảnh](images/nang-cap/man-cam-can-canh.jpg), [lúc chơi](images/nang-cap/man-cam-luc-choi.jpg) |
| Cụ Trầm | 812 → 8.812 | 10.000 | 54 → 243 KB | [cận cảnh](images/nang-cap/tram-can-canh.jpg) |
| Ngân | 976 → 9.452 | 10.000 | 65 → 268 KB | [cận cảnh](images/nang-cap/ngan-can-canh.jpg), [váy lúc ngồi](images/nang-cap/vay-ngan-ngoi.jpg) |
| Đốm | 462 → 4.026 | 5.000 | 16 → 84 KB | [cận cảnh](images/nang-cap/dom-can-canh.jpg) |
| Ma Rễ | 488 → 4.995 | 5.000 | 39 → 155 KB | [cận cảnh](images/nang-cap/ma-re-can-canh.jpg), [lúc chơi](images/nang-cap/ma-re-luc-choi.jpg) |
| Nấm Câm | 388 → 4.545 | 5.000 | 13 → 84 KB | [cận cảnh](images/nang-cap/nam-cam-can-canh.jpg), [lúc chơi](images/nang-cap/nam-cam-luc-choi.jpg) |
| Bóng Cáo | 496 → 4.188 | 5.000 | 36 → 110 KB | [cận cảnh](images/nang-cap/bong-cao-can-canh.jpg), [lúc chơi](images/nang-cap/bong-cao-luc-choi.jpg) |
| Lính Vỏ Ốc | 662 → 4.802 | 5.000 | 45 → 143 KB | [cận cảnh](images/nang-cap/linh-vo-oc-can-canh.jpg), [lúc chơi](images/nang-cap/linh-vo-oc-luc-choi.jpg) |
| Tượng Đất | 336 → 4.148 | 5.000 | 34 → 120 KB | [cận cảnh](images/nang-cap/tuong-dat-can-canh.jpg), [lúc chơi](images/nang-cap/tuong-dat-luc-choi.jpg) |
| Bác hàng xóm | 808 → 5.981 | 6.000 | 53 → 174 KB | [cận cảnh](images/nang-cap/hang-xom-can-canh.jpg) |
| Chị hàng rau | 800 → 5.948 | 6.000 | 53 → 173 KB | [cận cảnh](images/nang-cap/lang-nu-can-canh.jpg), [váy lúc bước](images/nang-cap/vay-chi-hang-rau.jpg) |
| Trai làng | 808 → 5.934 | 6.000 | 53 → 167 KB | [cận cảnh](images/nang-cap/lang-nam-can-canh.jpg) |
| Bà cụ (file mới) | 800 → 5.350 | 6.000 | 53 → 155 KB | [cận cảnh](images/nang-cap/lang-ba-can-canh.jpg) |
| Hình nộm | 252 → 1.819 | 2.000 | 8 → 44 KB | [cận cảnh](images/nang-cap/hinh-nom-can-canh.jpg) |

Kết 2: [cả làng](images/nang-cap/ket-2-ca-lang.jpg), [mâm cơm cuối](images/nang-cap/ket-2-mam-com.jpg).

Tải của cảnh nặng nhất, đo trong game (1280×720, tính cả lượt vẽ bóng đổ), trước và sau CHG-03:

| Cảnh | Tam giác | Lượt vẽ |
|---|---|---|
| Ải 1, đợt đông nhất: 3 Nấm Câm, 2 Ma Rễ | 441.470 → 492.426 (+12%) | 91 → 100 |
| Ải 2, đợt đông nhất: 5 Bóng Cáo | 365.908 → 410.836 (+12%) | 111 → 118 |
| Kết 2, cả làng quanh trống | 125.436 → 189.510 (+51%) | 56 → 98 |
| Kết 2, mâm cơm | 120.828 → 160.908 (+33%) | 41 → 55 |

Phần lớn tam giác là cây cối. Cảnh làng tăng nhiều theo tỉ lệ nhưng vẫn chưa bằng nửa cảnh quái ở ải 1. Số tam giác không thay được khung hình đo thật trên máy yếu.

### Biểu cảm mặt theo lời thoại (CHG-05, CHG-06)

| Phần | Cách làm |
|---|---|
| Ai có | An, Cụ Trầm (cả lúc bị nhốt trong giáp), Ngân, bốn dân làng, Hồ Tinh, Đốm, Mộc Tinh, Ngư Tinh. Vô Thanh thì không: theo kịch bản mặt nạ không có miệng, lời hiện bằng chữ |
| Hình mặt | Sáu hình phụ trong file GLB: nói, cười, buồn, giận, ngạc nhiên, nhắm mắt. Không thêm tam giác, trừ 14 tam giác lửa trong họng Mộc Tinh. Mỗi file nặng thêm từ 6 đến 57 KB |
| Sắc mặt | Ghi kèm từng câu trong `src/core/data/script.ts`: thường, vui, dịu, buồn, lo, giận, quyết tâm, ngạc nhiên, mỉa mai. Câu "khóc, rồi cười" đổi mặt giữa chừng |
| Miệng | Mỗi chữ mở một lần, nguyên âm rộng thì mở to hơn, ngậm ở dấu câu (`src/core/speech.ts`). Game không có giọng đọc nên miệng đi theo chữ |
| Máy quay | Lúc một người có mặt đang nói thì quay từ ngực trở lên, ở phía trước mặt. Trước đây lấy cả người từ xa nên không thấy nét mặt. Với Mộc Tinh và Ngư Tinh, máy nhắm vào mặt và đi theo khi đầu cử động |
| Hai boss lớn | Mộc Tinh nói thì hàm gỗ hạ, lộ lửa trong họng. Ngư Tinh vốn há miệng, nên giận hay buồn thì hàm khép lên, mỗi tiếng lại há ra |

Ảnh: [sáu sắc mặt của từng người](images/nang-cap/mat-bang-sac-thai.jpg), [cảnh truyện trước và sau](images/nang-cap/mat-truoc-sau.jpg), [sắc mặt hai boss](images/nang-cap/mat-hai-boss.jpg), [hai boss trước và sau](images/nang-cap/mieng-hai-boss-truoc-sau.jpg).

### Vừa di chuyển vừa đánh (CHG-07)

| Phần | Cách làm |
|---|---|
| Luật | Đi theo hướng bấm trong lúc đánh, mặt vẫn hướng vào mục tiêu. Đòn đã chạm mà chỉ di chuyển thì bỏ phần thu đòn, chạy ngay. Nhịp ra đòn, sát thương, tầm đánh giữ nguyên |
| Hình | Thân trên của An đánh, hông và chân đi theo hướng bấm. Cách làm hiện tại ở mục CHG-08 ngay dưới. Quái và boss xem mục CHG-09 |
| Người chơi máy | Có thêm chế độ vòng quanh mục tiêu mà đánh, đi được tới cả hai kết |

Ảnh: [bốn hướng đi trong lúc đánh](images/nang-cap/vua-di-vua-danh.jpg).

Đo bằng người chơi máy, 8 lượt mỗi mức phản xạ, bản trước so với bản này lúc vừa đi vừa đánh. Máu và sát thương không chỉnh.

| Phản xạ | Trước | Sau |
|---|---|---|
| 0,28 đến 0,6 giây | Tới kết mọi lượt; trung bình mỗi boss 44–74 giây; gục 2 lần trong 24 lượt | Tới kết mọi lượt; trung bình mỗi boss 44–70 giây; không gục |
| 0,9 giây | Kẹt ở Hồ Tinh, không lượt nào qua | Qua Hồ Tinh và Ngư Tinh, kẹt ở Cụ Trầm |
| 1,3 giây | Kẹt ở Mộc Tinh, không lượt nào qua | Qua Mộc Tinh và Hồ Tinh, kẹt ở Ngư Tinh |

Người phản xạ tốt gần như không thấy khác về độ khó. Người phản xạ chậm thấy dễ hơn rõ, vì trong lúc đánh vẫn rời được vùng đỏ.

### Hoạt ảnh của An (CHG-08)

An có 33 xương thay vì 14: thêm cổ, hai vai, hai bàn chân, và xương phụ cho tóc, dải khăn đầu, đuôi thắt lưng, tạp dề. Mười hai động tác được viết lại trong `scripts/models/an-dong-tac.ts`.

| Phần | Cách làm |
|---|---|
| Chân (`src/render/walker.ts`, `leg.ts`) | Đặt bàn chân cố định trên mặt đất rồi tính ngược góc đùi và cẳng. Có bước bắt đầu, bước dừng, chạy tám hướng, nghiêng người khi rẽ |
| Đòn đánh | Mỗi bộ phận có mốc riêng: hông, ngực, vai, tay, rồi tới dùi. Cuối đòn này là đầu đòn sau |
| Đổi động tác | Giữ đà của tư thế đang có rồi tắt dần, thay cho trộn cố định |
| Tóc, khăn, tạp dề (`src/render/sway.ts`) | Lò xo tắt dần, có góc tối đa, chia nhỏ bước khi khung hình tụt |

| Số đo | Trước | Sau |
|---|---|---|
| Bàn chân trượt khi chạy, tùy hướng | 17–37% quãng đường | dưới 1% |
| Bàn chân trượt khi vừa đi vừa đánh | 16–30% | 1,5–4% |
| Đế giày lún sâu nhất khi đánh; khi lướt | 7,7 cm; 12,7 cm | 0,4 cm; 3,4 cm |
| Ngực xoay nhiều nhất giữa hai khung hình lúc vung | 0,51 radian | 0,24 radian |
| Chỗ đùi, gối lòi ra trước mặt vải tạp dề, khung hình tệ nhất | có, gần như mỗi bước chạy | 0 |
| Đầu dùi đòn 3 lúc tính trúng | cao 2,6 m, còn trên đầu | sát đất, trước mặt 1,3–1,5 m |
| Thời gian tính xương mỗi khung hình (Node, máy cloud) | 0,007 ms | 0,04 ms |

Vài khớp nay xoay nhanh hơn bản cũ giữa hai khung hình, là cố ý, và có trần trong HA-23: cổ tay cầm dùi lúc lấy đà (0,96 radian, trước 0,36) vì dùi vung theo cổ tay chứ không cứng theo cánh tay; cẳng tay trái lúc đẩy khiên đồng (0,60, trước 0,11); cẳng tay phải lúc lấy đà (0,54, trước 0,26); gối lúc bắt đầu chạy (0,46, trước 0,28) vì bước dài hơn.

Ảnh: [trước và sau](images/nang-cap/an-hoat-anh.jpg), [tạp dề lúc chạy](images/nang-cap/an-tap-de.jpg) (hàng 1 và 3 là bản đầu của CHG-08, hàng 2 và 4 là bản đã sửa).

### Hoạt ảnh quái và boss (CHG-09)

Sáu boss và năm quái có bộ động tác riêng, mỗi con theo cơ thể của nó. Phần chung tách từ bộ phát của An (`src/render/walker.ts`), dáng đi và phần mềm của từng con ở `src/render/beasts.ts`, mốc trúng đòn ở `src/render/beat.ts`, động tác soạn trong `scripts/models/*-dong-tac.ts`. Hoạt ảnh An không đổi.

| Con | Cách chuyển động |
|---|---|
| Mộc Tinh | Bước gần hai giây một vòng, đặt cả tảng rễ xuống đất; tán lá, râu, dây leo đung đưa |
| Hồ Tinh | Lướt sát đất, chín đuôi và tóc theo sau; lao rồi cào |
| Ngư Tinh | Sóng uốn chạy từ cổ ra đuôi, ngoi lên lấy đà rồi mới đớp, phun, quật |
| Giáp Đồng | Nặng, xoay hông trước rồi mới tới búa; giáp treo lắc |
| Vô Thanh | Chậm, liền mạch, khăn và tóc kéo theo |
| Màn Câm | Cột sương trôi, ngực kéo đi trước, gấu sương lê sau |
| Ma Rễ, Lính Vỏ Ốc, Tượng Đất | Bước đúng độ dài chân, lấy đà rõ, thu về hết nhịp thở |
| Bóng Cáo | Phi bốn chân, chân sau có khớp gập ngược; thu mình rồi phóng, ngoạm đúng lúc |
| Nấm Câm | Nảy: chạm đất thì nén, bật thì giãn; phồng ba nấc rồi nổ |

Số đo trong trận do luật chơi thật chạy ra, bản trước rồi đến bản này. "Trượt" là quãng bàn chân trôi khi đang chạm đất so với quãng thân đi được; "trôi" là tốc độ bàn chân trôi lúc đứng đánh; "lún" là chỗ thấp nhất của lưới dưới mặt đất; "đổi tốc" là mức một khớp đổi tốc độ nhiều nhất giữa hai khung hình ngoài lúc vung; "lệch nhịp" là khoảng cách giữa lúc tay hoặc vũ khí vung tới và lúc luật chơi tính trúng.

| Con | Trượt khi đi | Trôi khi đánh (cm/s) | Lún sâu nhất (cm) | Đổi tốc (radian/khung) | Lệch nhịp (giây) |
|---|---|---|---|---|---|
| Mộc Tinh | 449% → 7% | 61,4 → 1,1 | 148 → 29 (lúc gục, còn lại dưới 15) | 0,28 → 0,18 | 0,49 → 0,06 |
| Hồ Tinh | 60% → 6% | 25,6 → 1,2 | 31 → 3 | 0,20 → 0,25 | 0,17 → 0,01 |
| Giáp Đồng | 265% → 4% | 52,3 → 1,2 | 166 → 27 (lúc gục) | 0,22 → 0,23 | 0,26 → 0,02 |
| Vô Thanh | 101% → 6% | 21,4 → 1,8 | 48 → 7 | 0,24 → 0,24 | 0,34 → 0,01 |
| Ma Rễ | 133% → 5% | 28,6 → 1,5 | 7 → 10 | 0,11 → 0,19 | 0,02 → 0,01 |
| Lính Vỏ Ốc | 159% → 5% | 26,4 → 1,5 | 9 → 2 | 0,15 → 0,25 | 0,01 → 0,02 |
| Tượng Đất | 221% → 4% | 60,4 → 1,8 | 19 → 2 | 0,42 → 0,21 | 0,46 → 0,01 |
| Bóng Cáo | 183% → 6% | 39,4 → 2,0 | 21 → 0 | 0,60 → 0,45 | 0,09 → 0,02 |

Ngư Tinh, Màn Câm và Nấm Câm trước đây là một khối cứng, không có xương nên không có số để so; nay có xương dọc thân, sóng uốn và nén giãn. Chưa phải số nào cũng giảm: Ma Rễ lún thêm 3 cm khi quật tay, và ống chân của Hồ Tinh, Giáp Đồng, Ma Rễ, Lính Vỏ Ốc đổi tốc nhanh hơn trước vì nay chân bám đất thật. Tất cả vẫn trong mốc của spec.

Lúc xem hình còn thấy chân Hồ Tinh và Vô Thanh thò ra trước gấu áo ở khoảng 38% và 49% số khung hình. Tấm váy nay phủ theo chân; còn dưới 1%, chỉ lúc vọt đi.

Tốc độ, đo trên máy cloud bằng card đồ họa giả lập: phần tính hoạt ảnh tăng nhiều nhất 0,6 mili giây mỗi khung hình (cảnh sáu quái ở ải 5: 0,43 → 1,04), số lệnh vẽ gần như không đổi. Tốc độ khung hình trên máy thật vẫn phải kiểm tay.

Ảnh trước và sau: [sáu boss](images/nang-cap/quai-boss.jpg), [năm quái](images/nang-cap/quai-boss-2.jpg).

## 8. Kết quả kiểm thử

| Nhóm | Kết quả | Gồm |
|---|---|---|
| Vitest | 484 đạt, 0 trượt, 3 không áp dụng | Chiến đấu, quái, boss, mở khóa, lưu, rẽ nhánh kết, thoại đúng nguyên văn, model, âm nhạc |
| Playwright, bản phát hành | 12/12 đạt | Bấm phím thật, menu, cài đặt, dữ liệu lưu hỏng, font, không lộ chế độ kiểm thử |
| Playwright, bản kiểm thử | 25/25 đạt | Từ mở đầu tới Kết 1 và Kết 2, chết và hồi sinh, tải lại trang, tạm dừng, thiếu file model, im lặng ở ải 5, chân chạm đất, camera, sắc mặt theo lời thoại |
| Lỗi console | 0 | Mọi ca Playwright đều kiểm |
| Xem ảnh | Đã xem cả 6 bối cảnh, 6 boss, 5 loại quái, mọi cảnh truyện, mọi màn hình menu | |

**Kiểm tay, chưa tính là đạt:**

| Mã | Cần đo | Cách làm |
|---|---|---|
| HA-07 | 60 khung hình/giây lúc giao tranh dày hiệu ứng, trên laptop phổ thông | Mở bằng Chrome, bật Rendering → Frame Rendering Stats trong DevTools, đánh boss ải 2 và ải 5. Đã đo một phần: Apple M2 Pro, Chrome, 1280×720, cảnh boss đứng yên của cả 5 ải được khoảng 60 khung hình/giây, p95 dưới 19 ms, không lỗi console. Đánh Mộc Tinh 12 giây ở 1920×1080, cùng máy: model cũ 58,4 khung hình/giây (p95 18,9 ms), model mới 60,1 (p95 19,4 ms, chậm nhất 29,5 ms). Đo CHG-03 ở commit 459d56d, cùng máy, 1920×1080, đang giao tranh, mỗi cảnh 4,5 giây, bản trước mọi nâng cấp → bản mới: Hồ Tinh 60,2 → 60,2 khung hình/giây; Cụ Trầm 58,7 → 60,0; Vô Thanh 60,2 → 60,2; ải 5 với 4 quái 59,8 → 60,0; p95 bản mới 19,9–20,6 ms, không lỗi console. Trình duyệt giới hạn khoảng 60 nên chưa biết còn dư bao nhiêu; chưa đo trên máy yếu |
| GM-04 | 35–45 phút một lượt | Cho người chưa chơi bao giờ chơi tới một kết, bấm giờ. Người chơi máy mất 20–26 phút, nên con số cho người thật mới là ước tính |

Độ khó cũng chưa có người thật thử. Máu và sát thương cân theo người chơi máy, có thể cần chỉnh.

## 9. Điểm lệch, việc tồn đọng, việc cần bạn làm

### Lệch so với kịch bản

| Kịch bản | Game | Lý do |
|---|---|---|
| Quái tan thành đốm sáng | Đốm sáng còn hồi một ít máu | Kịch bản không nói cách hồi máu giữa ải |
| Màn Câm: mỗi lần trúng đòn, một âm thanh trở lại | Âm thanh trở lại ở 4 nấc máu | Bốn âm thanh mà boss chịu hàng chục đòn; chia nấc để nghe rõ từng tiếng |
| Tên những người đánh trống xưa hiện trên vách lò | Chỉ đọc được Ngân và Trầm, bốn tên giữa là hoa văn | Kịch bản không đặt tên cho họ |
| Không nói thua Màn Câm thì sao | Đánh lại từ Màn Câm, không phải đánh lại Vô Thanh | Tránh bắt gọi tên hai lần |
| Lời dẫn cảnh | Một số câu rút gọn khi hình đã cho thấy | Phụ đề ngắn hơn. Lời thoại giữ nguyên văn, có test |

### Việc cần bạn làm

- Xem ba quyết định kiến trúc đang ở trạng thái Proposed: 002, 003, 004.

### Tồn đọng

- Đo khung hình lúc giao tranh dày trên laptop phổ thông; bấm giờ một lượt của người mới; chỉnh độ khó theo phản hồi.
- Ngoài phạm vi bản đầu theo kịch bản: điện thoại, chơi mạng, lồng tiếng.
