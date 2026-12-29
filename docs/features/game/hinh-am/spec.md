# Lát 6: Hình ảnh và âm thanh

## Goal
Mỗi ải có màu, ánh sáng, cảnh vật và âm thanh riêng, để sự im lặng của Màn Câm được cảm thấy chứ không chỉ kể.

## Business Context
Âm thanh là chủ đề của truyện: hạ quái trả lại tiếng, Vô Thanh lấy tiếng đi, Kết 2 trả lại nhạc.

## User Stories
- Là người chơi, tôi muốn nhận ra ngay mình đang ở ải nào.
- Là người chơi, tôi muốn nghe được đòn sắp tới.

## Functional Requirements
- Low-poly cách điệu, khối rõ. Màu theo ải: xanh rêu, xanh lửa ma, xám bão, đỏ đồng, trắng sương.
- Hoa văn trống Đông Sơn dùng cho giao diện và hiệu ứng chiêu.
- Nhân vật nạp từ GLB qua `public/models/manifest.json`. Dạng người có animation theo kịch bản mục 6; Đốm, Nấm Câm, Ngư Tinh, Màn Câm chuyển động bằng code.
- Trống, chiêng, môi trường, nhạc nền tổng hợp bằng Web Audio, không có file âm thanh.
- Bài hát của Đốm thiếu đúng bốn nốt; Kết 2 bài hát đủ nốt.
- Ải 5 không nhạc nền, chỉ có bước chân và hơi thở của An.

## Business Rules
- Bộ nhân vật chính thức dựng bằng code trong `scripts/build-models.ts`, không tốn phí và không dùng model của bên thứ ba (CHG-01).
- Mỗi mục trong manifest ghi `source` là nguồn gốc của file. Đổi nguồn thì phải ghi vào `docs/assets.md`.
- Một model lỗi không làm hỏng game: nhân vật đó dùng khối thay thế và ghi cảnh báo.

## Permissions
Không áp dụng.

## Integrations
Không có. Model, hình và tiếng đều do code trong repo tạo ra (CHG-01).

## Non Functional Requirements
- 60 khung hình/giây trên laptop phổ thông; tự hạ độ phân giải khi máy yếu.
- Tổng model dưới 10 MB.

## Acceptance Criteria
- HA-01. Mọi nhân vật trong luật chơi đều có mục trong manifest và file GLB hợp lệ; đổi file trong manifest không cần sửa luật chơi.
- HA-02. Thiếu một file model thì game vẫn chạy với khối thay thế.
- HA-03. Nhân vật đứng trên mặt đất, không lún, không đứng chữ T. Mộc Tinh khuỵu người khi ra đòn, chuyển giai đoạn hay lộ điểm yếu cũng không cắm rễ chân quá mốc này (CHG-08).
- HA-04. Camera không xuyên vật cản và không chui xuống đất.
- HA-05. Sáu bối cảnh có màu và cảnh vật khác nhau, đúng mô tả.
- HA-06. Âm thanh tổng hợp bằng code; ải 5 không có nhạc nền; giai đoạn im lặng của Vô Thanh tắt hẳn tiếng.
- HA-07. 60 khung hình/giây trên laptop phổ thông.
- HA-08. Tổng model dưới 10 MB và tải lần đầu dưới 15 MB.
- HA-09. Mọi nhân vật trong manifest dùng bản chính thức dựng bằng code: file có thật, hợp lệ, có hình, không trùng khối thay thế; menu không còn báo là bản dựng thử (CHG-01).
- HA-10. Bài hát của Đốm thiếu bốn nốt; Kết 2 đủ nốt.
- HA-11. Mỗi model không vượt trần: An 10.000 tam giác, boss 14.000, Cụ Trầm và Ngân 10.000, dân làng 6.000, Đốm và mỗi quái 5.000, hình nộm 2.000; mỗi file dưới 600 KB, cả thư mục model dưới 6 MB; không có tọa độ, pháp tuyến hay trọng số xương hỏng (CHG-02, CHG-03).
- HA-12. Mọi nhân vật giữ nguyên tên động tác, thời lượng, chuyển động của xương và chiều cao so với bản trước nâng cấp (CHG-02, CHG-03). Riêng An giữ tên, thời lượng, chiều cao và bốn động tác cốt truyện (`die`, `sit`, `kneel`, `work`); chuyển động các động tác còn lại theo HA-21 đến HA-26 (CHG-08). Riêng 6 boss và 5 quái giữ tên, thời lượng và chiều cao; chuyển động theo HA-27 đến HA-32 (CHG-09). Ngư Tinh, Màn Câm và Nấm Câm trước đây là một khối cứng không có động tác nào, nay được thêm động tác theo đúng tên luật chơi gọi (CHG-09).
- HA-13. An, Mộc Tinh và Ngư Tinh lúc mặt bình thường giữ nguyên hình đã duyệt: cùng số tam giác, cùng diện tích và vị trí của từng chất liệu (CHG-05, CHG-06). Riêng Mộc Tinh được thêm 14 tam giác lửa trong họng, lúc ngậm miệng thì giấu sau thớ gỗ.
- HA-14. Mỗi nhân vật có chất liệu tách biệt cho từng phần (vải, da, tóc, đồng, đá, vỏ sò, lông, lửa, sương...). Nhìn ở khoảng cách lúc chơi phải hơn hẳn bản cũ, có ảnh trước và sau (CHG-02, CHG-03).
- HA-15. Giáp của Cụ Trầm nứt và lộ lửa đồng từ giai đoạn 2, mặt nạ Vô Thanh nứt từ giai đoạn 3; trước đó còn nguyên (CHG-03).
- HA-16. Bốn người dân làng (bác hàng xóm, chị hàng rau, trai làng, bà cụ) khác nhau về tuổi, khuôn mặt và trang phục, không ai dùng chung file. Năm loại quái phân biệt được qua dáng (CHG-03).
- HA-17. Khi Ngân ngồi (`sit`, `knock-sit`), váy phủ theo hai đùi và gối, võng ở giữa, gấu chạm đất; đứng dậy thì váy về dáng đứng (CHG-04).
- HA-18. An, Cụ Trầm (cả lúc bị nhốt trong giáp), Ngân, bốn dân làng, Hồ Tinh, Đốm, Mộc Tinh và Ngư Tinh có đủ sáu hình mặt phụ: nói, cười, buồn, giận, ngạc nhiên, nhắm mắt. Trên mặt người, mỗi hình đổi đúng chỗ của nó: nói thì miệng mở, cười thì khóe miệng lên, buồn thì khóe miệng xuống và đầu mày lên, giận thì đầu mày xuống, ngạc nhiên thì cả mày lên, nhắm thì mắt khép. Không thêm tam giác (CHG-05). Mộc Tinh nói thì hàm gỗ hạ xuống, lộ lò than trong miệng. Ngư Tinh vốn há miệng: giận hay buồn thì hàm khép lên, mỗi tiếng lại há ra (CHG-06).
- HA-19. Sắc mặt đi theo lời thoại: mỗi câu trong kịch bản dạng dữ liệu ghi sẵn sắc mặt của người nói, câu có ghi chú đổi giọng ("khóc, rồi cười") thì đổi mặt giữa câu. Miệng người đang nói mở theo từng tiếng của câu, ngậm ở dấu câu và ngậm hẳn trước khi câu tắt; người không nói thì ngậm. Dấu ba chấm không phải là tiếng (CHG-05).
- HA-20. Trên màn hình, mặt chuyển dần chứ không giật, thỉnh thoảng chớp mắt, hết cảnh truyện thì về bình thường. Máy quay lúc một người có mặt đang nói đứng đủ gần để thấy nét mặt, không xuyên vật cản (CHG-05). Với Mộc Tinh và Ngư Tinh, máy nhắm vào mặt chứ không lấy cả người (CHG-06).
- HA-21. An có xương cổ, hai vai (xương đòn), hai bàn chân, và xương phụ cho tóc, dải khăn đầu, đuôi thắt lưng, hai vạt tạp dề. Hình lúc đứng yên, trần tam giác và dung lượng vẫn theo HA-11, HA-13 (CHG-08).
- HA-22. Bàn chân đang chạm đất không trượt: khi chạy ở mọi hướng, độ trượt dưới 3% quãng đường đi; vừa đi vừa đánh dưới 8%. Đứng đánh thì bàn chân trụ đứng yên. Đế giày không lún quá 1 cm lúc đi, chạy, đánh, dùng chiêu tại chỗ, và không quá 4 cm lúc lướt và Nhịp Lửa (CHG-08).
- HA-23. Ở 60 khung hình/giây, không khớp nào của An xoay quá mức sau giữa hai khung hình, kể cả lúc đổi động tác và lúc vừa chạy vừa đánh: thân, cổ, đầu, vai 0,35 radian; chân 0,65; cánh tay 0,75; tóc và vải 0,5; cổ tay cầm dùi 1,0. Trong pha vung (0,09 giây trước và sau lúc đòn chạm): thân 0,3, chân 0,5, cánh tay 0,6, cổ tay 0,9 (CHG-08).
- HA-24. Lúc luật chơi tính trúng đòn, đầu dùi của cả ba đòn ở trước mặt An hơn 1 m, lệch tâm không quá 0,6 m, thấp hơn đầu người; hai đòn quét đi qua chính giữa quanh lúc đó, đòn 3 bổ tới gần mặt đất mà không chìm. Cuối đòn 1 trùng tư thế đầu đòn 2, cuối đòn 2 trùng tư thế đầu đòn 3 (CHG-08).
- HA-25. Bàn tay và cẳng tay không cắm vào thân ở mọi động tác, mọi hướng đi. Vạt tạp dề luôn nằm trước mặt đùi: đo trên lưới đã biến dạng, không chỗ nào của đùi và gối trong vùng vải che lòi ra trước mặt vải, kể cả lúc hai đùi bắt chéo khi đi ngang (CHG-08).
- HA-26. Tóc, dải khăn và đuôi thắt lưng đung đưa theo chuyển động bằng lò xo tắt dần: có góc tối đa, dừng thì lắng, không vỡ khi khung hình tụt còn 5 đến 10 hình/giây, khi tạm dừng hay khi An hồi sinh ở chỗ khác (CHG-08).
- HA-27. Bàn chân của 4 boss và 4 quái có chân (Mộc Tinh, Hồ Tinh, Cụ Trầm, Vô Thanh, Ma Rễ, Bóng Cáo, Lính Vỏ Ốc, Tượng Đất) bám đất: lúc đi, kể cả khởi bước, dừng và rẽ, chân đang chạm đất trượt dưới 8% quãng đường; lúc đứng ra đòn, chân trụ trôi dưới 2 cm mỗi giây (con cao gấp mấy lần người thì mốc nhân theo cỡ). Có xương bàn chân riêng. Nấm Câm nảy: lúc chạm đất, tâm đế trượt dưới 8% (CHG-09).
- HA-28. Đổi động tác thì giữ đà: ở 60 khung hình/giây, không khớp nào của 11 con đổi tốc độ xoay quá 0,25 radian mỗi khung hình ngoài pha vung, kể cả lúc trúng đòn, choáng, chuyển giai đoạn hay gục. Không tính lúc luật chơi dời boss tức thì hoặc cho lao đi (và 0,1 giây sau đó). Riêng khớp chân của Bóng Cáo, phi 0,42 giây một vòng, mốc là 0,51 (CHG-09).
- HA-29. Dáng đòn khớp vùng đỏ: cú vung chạm đích lệch không quá 0,08 giây (dưới 5 khung hình) so với lúc luật chơi tính trúng, với mọi đòn cận chiến và mọi lần trúng của đòn liên hoàn. Trong 60% đầu của thời gian lấy đà, có bộ phận đã rời dáng đứng hơn 12% chiều cao. Nấm Câm không vung: nó phồng dần từng nấc và to nhất đúng lúc nổ (CHG-09).
- HA-30. Ngư Tinh, Màn Câm, Nấm Câm không có chân: thân uốn liền mạch theo sóng chạy dọc các đốt; Nấm Câm nảy có nén lúc chạm đất và giãn lúc bay, thể tích thay đổi không quá 15% (CHG-09).
- HA-31. Phần mềm của 11 con (rễ, lá, đuôi, tóc, vải, râu, vây, giáp treo) đung đưa bằng lò xo tắt dần: có góc tối đa, dừng thì lắng, không vỡ khi khung hình tụt, khi tạm dừng hay khi đổi chỗ đột ngột (CHG-09).
- HA-32. Đo trên lưới đã biến dạng trong trận thật: không đỉnh nào chìm dưới đất quá mốc HA-03; tay, vũ khí và đuôi không cắm vào thân sâu hơn lúc đứng yên quá 6% chiều cao của con đó; ống chân Hồ Tinh và Vô Thanh nằm trong lòng váy lúc đi và ra đòn (CHG-09).
- HA-33. Ở khớp mà hai khối rời úp lên nhau lúc đứng yên (vai với thân, bắp tay với miếng vai, đùi với hông, đầu với cổ), khối này không rời khối kia ở mọi động tác, của An và cả 11 con: từ trong khớp nhìn ra, phần hướng không gặp vỏ tăng chưa tới một phần tư so với lúc đứng yên (CHG-09).

## Out Of Scope
Bóng đổ động nhiều nguồn sáng, hậu kỳ nặng, file nhạc thu âm, model tạo bằng dịch vụ trả phí. Biểu cảm cho Vô Thanh (mặt nạ không miệng, nói bằng chữ) và quái. Hoạt ảnh mới cho Đốm, Cụ Trầm lúc thường, Ngân, dân làng và hình nộm (CHG-09). Khớp miệng theo từng âm vị, vì game không có giọng đọc.

## Change Log

### CHG-09 (29/12/2026): hoạt ảnh quái và boss mượt hơn
- **Trước:** 6 boss và 5 quái dùng chung một bộ động tác dạng người, 1 đến 32 xương, cả thân chuyển cùng lúc. Chân trượt 48 đến 512% quãng đường đi. Cú vung chạm đích sớm hơn lúc tính trúng 0,3 đến 0,6 giây, nên dáng boss không giúp người chơi đọc vùng đỏ. Ngư Tinh, Màn Câm và Nấm Câm là khối cứng được đẩy và xoay.
- **Sau:** mỗi con có bộ xương và động tác riêng, mỗi bộ phận có mốc riêng. Bộ phát động tác của An được tách thành phần chung cho mọi cơ thể (bàn chân bám đất, giữ đà khi đổi động tác, lò xo cho phần mềm). Lấy đà, vung và dư âm được canh theo thời điểm trúng đòn của luật chơi.
- **Lý do:** người dùng chơi thử An sau CHG-08 và yêu cầu "làm tiếp boss", "giao phiên cloud làm mượt quái và boss ở PR riêng".
- **Tiêu chí:** thêm HA-27 đến HA-33. HA-12 không còn khóa chuyển động của 11 con này, vẫn khóa tên, thời lượng và chiều cao. Ngoại lệ nhấc người của Mộc Tinh trong HA-12 không còn cần, vì động tác mới không lún.
- **Không đổi:** luật chơi, sát thương, máu, tầm đánh, thời gian báo trước, thời điểm đòn chạm, hình lúc đứng yên, sắc mặt và miệng, khe nứt theo giai đoạn, trần tam giác và dung lượng, hoạt ảnh của An và các nhân vật khác. Không thêm thư viện, không dùng dịch vụ trả phí.

### CHG-08 (28/12/2026): hoạt ảnh An mượt hơn
- **Trước:** An có 14 xương, tóc và vải đứng cứng theo thân. Bước chạy ngắn hơn quãng đường đi nên bàn chân trượt 17 đến 37% tùy hướng. Cả người chuyển cùng lúc, đòn đánh thiếu lấy đà và dư âm, đòn 3 chưa bổ xuống khi luật chơi đã tính trúng (đầu dùi còn trên cao 2,6 m).
- **Sau:** An có 33 xương. Mười hai động tác được viết lại, mỗi bộ phận có mốc riêng: hông đi trước, rồi ngực, vai, tay, dùi. Lúc chơi, bàn chân được đặt cố định trên mặt đất rồi mới tính góc đùi và cẳng, nên có bước bắt đầu, bước dừng, chạy tám hướng và nghiêng người khi rẽ. Đổi động tác thì giữ đà đang có thay vì trộn cố định.
- **Lý do:** người dùng chơi thử và nhận xét "Hoạt ảnh đang còn thô và cứng", muốn tách riêng tay, chân, đầu, thân để chỉnh từng hành động. Người dùng nhắc tới Live2D; đó là công cụ cho tranh 2D, nên ý này được làm bằng hệ xương 3D có sẵn, không thêm thư viện.
- **Tiêu chí:** thêm HA-21 đến HA-26. HA-12 không còn khóa chuyển động của An, trừ bốn động tác cốt truyện. CD-16 của lát chiến đấu đổi câu "đánh đứng yên dùng động tác cả người" thành "thân trên theo động tác đánh, bàn chân bám đất". HA-12 cho Mộc Tinh nhấc người ở sáu động tác khuỵu, vì HA-12 (giữ nguyên chuyển động) và HA-03 (không lún) mâu thuẫn nhau: chính động tác cũ làm rễ chân cắm sâu tới 51 cm.
- **Không đổi:** luật chơi, sát thương, tầm đánh, tên và thời lượng động tác, thời điểm đòn chạm, hình An lúc đứng yên, chiều cao, số tam giác, các nhân vật khác (trừ sáu động tác khuỵu của Mộc Tinh ở HA-12).

### CHG-06 (28/12/2026): Mộc Tinh và Ngư Tinh cử động miệng khi nói
- **Trước:** hai boss này nói mà miệng đứng yên, máy quay đứng xa hơn 10 m. Câu "BIỂN. PHẢI. NGỦ." còn bị giữ ở góc xa của lời dẫn trước đó.
- **Sau:** cả hai có sáu hình mặt phụ như các nhân vật khác, miệng theo từng tiếng, máy quay lại gần mặt.
- **Lý do:** người dùng yêu cầu làm tiếp điểm tồn đọng của CHG-05.
- **Tiêu chí:** HA-18, HA-19, HA-20 mở rộng cho hai boss. HA-13 thay khóa từng byte của `moc-tinh.glb` bằng khóa hình lúc mặt bình thường, áp dụng cho cả Ngư Tinh.
- **Không đổi:** lời thoại, thời gian mỗi câu, luật chơi, động tác, chiều cao, ánh sáng, máy quay lúc đánh. Số tam giác giữ nguyên, trừ 14 tam giác lửa trong họng Mộc Tinh (tổng 13.999, dưới trần 14.000).

### CHG-05 (28/12/2026): biểu cảm mặt theo lời thoại
- **Trước:** mặt nhân vật đứng yên suốt cảnh truyện, chỉ có phụ đề cho biết ai nói và nói với tâm trạng gì.
- **Sau:** mặt có sáu hình phụ trong file GLB. Sắc mặt ghi kèm từng câu trong `script.ts`, miệng cử động theo từng tiếng của câu. Máy quay lúc có người nói lại gần hơn để thấy mặt.
- **Lý do:** người dùng yêu cầu làm tiếp điểm tồn đọng này.
- **Tiêu chí:** thêm HA-18, HA-19, HA-20. HA-13 đổi phạm vi: `an.glb` phải đổi vì An là người nói nhiều nhất, nên thay khóa từng byte bằng khóa hình lúc mặt bình thường. `moc-tinh.glb` vẫn khóa từng byte.
- **Không đổi:** lời thoại, thời gian mỗi câu, luật chơi, động tác, chiều cao, số tam giác, ánh sáng.

### CHG-04 (28/12/2026): sửa váy Ngân và váy chị hàng rau
- **Trước:** Ngân ngồi thì cả vạt váy bị xương bẻ thành một khối phồng cứng. Chị hàng rau bước thì một mảng váy bị nhạt màu; váy Hồ Tinh và áo Vô Thanh lúc ra đòn cũng vậy.
- **Sau:** Ngân có dáng váy nặn riêng cho tư thế ngồi, lưu thành dáng phụ trong `ngan.glb` và chỉ bật ở `sit`, `knock-sit`. Chất liệu vải lấy hướng mặt thật ở chỗ bị xương kéo xiên, nên không còn bị coi nhầm là viền sáng.
- **Lý do:** người dùng yêu cầu sửa nốt hai điểm tồn đọng của CHG-03.
- **Tiêu chí:** thêm HA-17; ảnh trước và sau thuộc HA-14.
- **Không đổi:** luật chơi, chuyển động của xương, chiều cao, lời thoại, hai file An và Mộc Tinh.

### CHG-03 (28/12/2026): nâng cấp hình 17 nhân vật còn lại
- **Trước:** chỉ An và Mộc Tinh có hình chi tiết, đứng cạnh nhân vật khác thấy chênh.
- **Sau:** mọi nhân vật cùng một chất lượng, cùng cách dựng bằng code. Vô Thanh có mặt nạ đồng không miệng, Màn Câm là khối sương chuyển động, giáp Cụ Trầm nứt ở giai đoạn 2. Người dân thứ ba trước dùng chung file với chị hàng rau, nay là một bà cụ riêng (`lang-ba.glb`), vì hai người đứng cạnh nhau ở Kết 2.
- **Lý do:** người dùng xem ảnh CHG-02 và đồng ý làm tiếp mọi nhân vật còn lại.
- **Tiêu chí:** HA-11 đến HA-14 mở rộng cho mọi nhân vật, thêm HA-15, HA-16. HA-13 đổi phạm vi: trước khóa 17 file chưa nâng cấp, nay khóa hai file đã duyệt.
- **Không đổi:** luật chơi, vùng va chạm, chiều cao, thời điểm đòn, động tác, ánh sáng và hậu kỳ chung, lời thoại, hai file An và Mộc Tinh. Viền sáng trong chất liệu nhân vật được sửa một lỗi nhỏ (vải quay khỏi camera bị sáng trắng), áp dụng cho mọi nhân vật. Chỉ đưa vào `main` sau khi người dùng xem ảnh.

### CHG-02 (28/12/2026): nâng cấp hình An và Mộc Tinh
- **Trước:** hai nhân vật ghép từ khối hộp và trụ, khoảng 1.300 tam giác, một chất liệu chung.
- **Sau:** thân, tay, chân thuôn liền khối, khớp không hở khi cử động, chất liệu riêng cho từng phần. Vẫn low-poly cách điệu, vẫn dựng bằng code.
- **Lý do:** người dùng thấy hình "đang ở dạng hơi thô chút" và chọn làm trước hai nhân vật này.
- **Tiêu chí:** HA-11, HA-12, HA-13, HA-14.
- **Không đổi:** luật chơi, vùng va chạm, chiều cao, động tác, ánh sáng và hậu kỳ chung, các nhân vật khác. Chỉ đưa vào `main` sau khi người dùng xem ảnh và đồng ý.

### CHG-01 (28/12/2026): bỏ Meshy, bộ model dựng bằng code là bản chính thức
- **Trước:** HA-09 đòi toàn bộ nhân vật dùng model Meshy; model dựng bằng code chỉ là bản tạm.
- **Sau:** bộ model dựng bằng code là bản chính thức. HA-09 kiểm tính hợp lệ của bộ này.
- **Lý do:** người dùng quyết định không tốn phí ("không tốn phí nhé. nếu không miễn phí thì bỏ qua"). Gói Meshy miễn phí có 100 credit nhưng không cho tải model về, nên không dùng được.
- **Ảnh hưởng:** Business Rules, Integrations, HA-09, `source` trong manifest, dòng ghi chú ở menu, [ADR 005](../../../architecture/decisions/005-model-dung-bang-code.md). Luật chơi không đổi.
