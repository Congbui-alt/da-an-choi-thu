// Vụ án "Di chúc dưới đáy ly" (The Cellar's Vintage) — cơ chế riêng: Vết nhơ & 5 Phong Bì Đỏ (mode: "envelopes").
// Luật chạy trong engine.js (phần "CƠ CHẾ PHONG BÌ"), giao diện trong app.js (phần "GIAO DIỆN PHONG BÌ").
(function () {
  const C = {
    id: "di-chuc-duoi-day-ly",
    mode: "envelopes",
    title: "Di chúc dưới đáy ly",
    brand: "Dưới đáy ly",
    tagline: "Năm chiếc ly vang đỏ. Một căn hầm khóa kín. Chín mươi phút để mua sự thật bằng chính bí mật của mình.",
    hero: "Di chúc\ndưới đáy ly",
    players: 5,
    minutes: 25,
    difficulty: "Khó vừa",
    roomMax: 10,
    welcome: "Mỗi người giữ 2 Vết nhơ. Cả bàn phải hy sinh 8 trong 10 Vết nhơ để mở hết 5 Phong Bì Đỏ.",
    intro: [
      "Năm chiếc ly pha lê đựng đầy vang đỏ. Một lời triệu tập không thể chối từ từ kẻ ẩn danh mang mật danh \"V.\" — kẻ đã tống tiền cả năm vị khách suốt một năm qua.",
      "Từ 19 giờ 45 đến 20 giờ 00, năm vị khách lần lượt bước vào căn hầm rượu biệt lập dưới lòng đất. Mỗi người tìm đúng chiếc ghế gắn bảng tên của mình; trước mỗi chỗ đã đặt sẵn một ly vang đỏ trên ô cảm biến trọng lượng.",
      "Đúng 20 giờ, màn hình hộp hồ sơ yêu cầu tất cả uống cạn ly chào mừng. Năm chiếc ly vừa chạm đáy, cửa thép khóa sinh trắc học, loa trần vang giọng \"V.\": rượu có độc tố, đúng 90 phút nữa sẽ phát tác. Rồi đèn tắt phụt ba mươi giây.",
      "Khi đèn sáng lại, giữa bàn tiệc là một thi thể mặc vest nhung đỏ thẫm, đeo mặt nạ nửa mặt của \"V.\", ngực cắm con dao mở nút chai. BS. Trần Minh Khang — bác sĩ duy nhất trong phòng — bắt mạch rồi báo: nạn nhân vừa bị đâm trong ba mươi giây tối. Thuốc giải nằm trong két sắt cuối phòng — chỉ mở khi các bạn vạch trần sự thật cuối cùng.",
    ],
    rules: [
      "Đồng hồ sinh tử đếm ngược từ 90:00 (giờ cốt truyện, chạy nhanh khoảng 5 lần so với thời gian thật). Cả ván chơi kéo dài khoảng 22 phút thật.",
      "Mỗi người giữ 2 Vết nhơ (bí mật đáng xấu hổ) trong tab Hồ sơ của tôi. Cả bàn có 10 Vết nhơ.",
      "Muốn mở một Phong Bì Đỏ, cả bàn phải công khai đủ số Vết nhơ: phong bì #1 và #2 giá 1, phong bì #3, #4, #5 giá 2. Mở hết cần 8 Vết nhơ.",
      "Vết nhơ đã công khai thì cả bàn đều đọc được và không rút lại được. Một người được góp cả 2 Vết nhơ vào cùng một phong bì.",
      "Phong bì mở dần theo vòng: Vòng 1 mở #1, #2; giữa Vòng 2 mở #3 (sau khi độc phát tác), #4 mở khi #3 đã bóc hoặc sang Vòng 3; Vòng 3 mở #5.",
      "Cuối ván bỏ phiếu kín: Câu 1 chọn Hung thủ chính, Câu 2 chọn Đồng phạm (hoặc Không có đồng phạm). Phiếu nháp hợp lệ sẽ tự chốt khi hết giờ. Hòa phiếu thì bầu lại 45 giây.",
      "Thuốc giải chỉ mở nếu cả bàn chỉ đúng kẻ chủ mưu. Mỗi vai có mục tiêu riêng, tối đa 10 điểm.",
    ],
    // vị trí ghế cố định (sơ đồ bàn tiệc)
    seats: { KHANG: 1, QUYEN: 2, YEN: 3, BAO: 4, DAT: 5 },
    characters: [
      {
        id: "KHANG", name: "BS. Trần Minh Khang", short: "Khang", age: 42, color: "#5b8bd6", seat: 1,
        role: "Bác sĩ Cấp cứu, Giám đốc Bệnh viện Tư nhân An Tâm",
        look: "Sơ mi trắng, vest xám than, đồng hồ cơ dây da nâu ở tay phải.",
        culprit: true, secretRole: "HUNG THỦ CHÍNH — CHỦ TIỆC THẬT \"V.\"",
        story: [
          "Trong mắt xã hội, bạn là bác sĩ cấp cứu tài giỏi. Nhưng suốt một năm qua, bạn chính là \"V.\" — kẻ ẩn danh tống tiền bốn khách mời. Khi K. — kỹ thuật viên hệ thống cũ của bạn — phát hiện thân phận thật và quay sang tống tiền ngược, bạn buộc phải diệt khẩu, đồng thời dùng xác K. để \"khai tử\" danh tính \"V.\" vĩnh viễn. Bạn nắm mã ghi đè két thuốc giải để tự giải độc sau khi mọi chuyện kết thúc.",
          "3 ngày trước: Bạn trích xuất một ống thuốc gây mê tĩnh mạch liều cao từ kho dược bệnh viện của mình. Bạn cần một hacker cài mã độc Bluetooth điều khiển đèn, loa, cửa sập tại hầm rượu, và bạn chọn đúng Lê Hoàng Yến — chuyên gia an ninh mạng mà chính bạn, trong vai \"V.\", đang tống tiền. Qua dark web, bạn liên lạc với cô dưới vỏ một \"nạn nhân khác của V.\", gửi kèm một đoạn trích hồ sơ tống tiền của cô làm bằng chứng, và hứa sẽ xóa vĩnh viễn hồ sơ đó. Bạn còn trả cô 500 triệu ẩn danh để xóa log ra vào của tòa nhà. Yến hoàn toàn không biết người thuê mình là bạn. Bạn lắp thêm một camera ẩn để giám sát, gài \"Công tắc người chết\": nếu bạn bị bắt hoặc không nhập mã gia hạn sau 90 phút, hệ thống tự gửi hồ sơ cũ của Yến và video cô thao tác trong bóng tối cho cảnh sát.",
          "18h15 (trước giờ hẹn 105 phút): Log ra vào đã bị xóa, bạn đi lối thang kỹ thuật nội bộ (không qua sảnh khách) lên tầng kỹ thuật gặp K. Bạn tiêm thuốc gây mê rồi siết cổ K. đến chết vào khoảng 18h30. Bạn mặc cho xác bộ vest nhung đỏ, đeo mặt nạ \"V.\", dùng sáp hóa trang, keo dán da loại phổ thông và mảnh mặt nạ cao su đúc sẵn mua qua kênh ẩn danh tạo vết sẹo giả trên cằm để gài Quyên, cắm dao mở nút chai lên ngực, rồi treo xác lên cửa sập ròng rọc. Sau đó bạn pha độc tố tác dụng chậm vào 4 ly vang (Khang, Yến, Quyên, Đạt), cố tình để ly của Bảo sạch để gài Bảo làm nghi phạm. 19h00 bạn rời hầm bằng chính lối kỹ thuật.",
          "19h45: Bạn vòng ra cổng trước, đi qua sảnh khách như vừa mới đến. Bạn bất ngờ thấy camera sảnh đã tắt (không rõ vì sao — càng tốt cho bạn) rồi ngồi vào Ghế 1. 20h00: Cả 5 người uống rượu, cửa khóa, loa phát ghi âm, đèn tắt 30 giây, xác K. rơi xuống bàn. Đèn sáng, bạn bắt mạch rồi báo nạn nhân vừa bị đâm trong 30 giây tối — cố tình lờ đi chuyện quanh vết dao không có máu phun.",
          "Lời nói dối: Khai bạn đến đúng giờ (19h45). Nếu bị hỏi vì sao khám sơ bộ bỏ sót vết dao không chảy máu hay sai giờ chết: viện cớ vừa bị sốc sau lời đe dọa, đèn hầm mờ trên nền vải nhung đỏ, hầm lạnh 16°C và K. có thể có bệnh nền khiến cơ thể cứng nhanh. Nếu bị hỏi về lô thuốc (Phong bì #5): mã mở tủ là mã khẩn cấp dùng chung của phòng trực Ban Giám đốc — có kẻ đã lấy cắp mã để gài bạn.",
          "Lái nghi ngờ: Qua hồ sơ tống tiền cũ, bạn biết Bảo am hiểu cấu trúc hầm — hãy nhấn mạnh việc hắn có bản thiết kế trần kỹ thuật và camera sảnh tắt lúc 19h45. Bạn không biết ai tắt camera, cũng không biết có ai đụng vào ly. Dùng chi tiết mặt nạ, sáp hóa trang để hướng nghi ngờ vào Quyên. Nếu Phong bì #3 mở, hệ thống sẽ lộ thân phận của bạn cho Yến và mở Kênh mật để hai người phối hợp.",
        ],
        stains: [
          "Tuồn thuốc gây mê tĩnh mạch kiểm soát đặc biệt ra khỏi bệnh viện trong tuần này.",
          "Có mặt tại hầm rượu từ 18h15 (trước giờ hẹn 105 phút) nhưng khai gian là đến đúng giờ.",
        ],
        missionsText: [
          "Thoát tội: Câu 1 của phiếu bầu không chọn ra Khang (+4).",
          "Giữ kín Vết nhơ: mỗi Vết nhơ còn khóa đến cuối ván (+1/vết, tối đa +2).",
          "Liên kết đồng phạm: gửi ít nhất 1 tin trong Kênh mật (+1) và đồng phạm không bị chọn ở Câu 2 (+1). Nếu Phong bì #3 không mở (không có Kênh mật): đồng phạm không bị chọn ở Câu 2 là được trọn +2.",
          "Thao túng nghi ngờ: ít nhất 2 người phe vô tội bầu Quyên, Bảo hoặc Đạt ở Câu 1 (+2).",
        ],
      },
      {
        id: "YEN", name: "Lê Hoàng Yến", short: "Yến", age: 31, color: "#a46bd1", seat: 3,
        role: "Chuyên gia An ninh mạng",
        look: "Áo khoác dài tay màu tối, đồng hồ điện tử màn hình tối viền kim loại đen ở cổ tay trái.",
        accomplice: true, secretRole: "NGƯỜI NẮM THIẾT BỊ — PHE ÁC (chưa biết chủ mưu)",
        story: [
          "Bạn là chuyên gia an ninh mạng với quá khứ không mấy sạch sẽ. Nhiều năm trước, vì kẹt tiền, bạn tham gia đánh cắp dữ liệu nội bộ một ngân hàng khiến một đồng nghiệp bị đổ oan rồi tự sát. Kẻ ẩn danh \"V.\" dùng chuyện đó để tống tiền bạn suốt một năm.",
          "Ba ngày trước, một tài khoản ẩn danh khác trên dark web liên hệ, tự xưng cũng là nạn nhân của \"V.\" và gửi kèm một đoạn trích hồ sơ tống tiền của chính bạn để chứng minh. Hắn hứa sẽ xóa sạch mọi dấu vết tống tiền của \"V.\" nếu bạn giúp hắn một việc: cài mã độc kích hoạt từ xa qua Bluetooth để tắt đèn và camera trong 30 giây vào đêm tiệc này. Bạn tin mình đang hợp tác với một nạn nhân khác để lật đổ \"V.\". Cũng trong tuần đó, bạn nhận 500 triệu tiền mặt ẩn danh để xóa log truy cập an ninh của tòa nhà này — đủ để bắt đầu một cuộc đời mới. \"Đối tác\" cảnh báo: lộ giao dịch này ra trước đám đông thì mọi chứng cứ về bạn sẽ bị tung ra.",
          "3 ngày trước: Bạn xóa log truy cập tòa nhà theo thỏa thuận, nhận thiết bị phát Bluetooth và một bộ thu không dây, cài mã độc hẹn giờ vào tủ điện và đấu bộ thu vào hộp kỹ thuật dưới gầm bàn theo chỉ dẫn của \"đối tác\". 19h45 – 20h00: Bạn bước vào hầm với tư cách khách mời (áo khoác tối màu, đồng hồ điện tử ở cổ tay trái), lo lắng vì lần đầu gặp những người khác. Ghế của bạn là Ghế 3, ngay sát hộp kỹ thuật; thiết bị phát giấu trong túi áo khoác.",
          "20h00: Cả bàn uống cạn ly vang, cửa hầm khóa. Bạn bấm thiết bị trong túi áo: loa phát giọng \"V.\" 20 giây, rồi 20h00:20 đèn tắt phụt 30 giây; cửa sập trên trần bung ra, một vật nặng rơi xuống bàn. 20h00:46 (4 giây trước khi đèn sáng), đúng giao kèo, bạn cúi xuống tháo bộ thu tín hiệu cửa sập khỏi hộp kỹ thuật và nhét vào túi áo khoác. Cổ tay áo trái quệt phải một vệt bụi than đen ở mép hộp.",
          "Khi đèn sáng: Bạn thấy một thi thể đeo mặt nạ \"V.\" trên bàn, ngực cắm dao. Bạn hoảng loạn thật sự — bạn chỉ được thuê tạo tình huống cô lập, không phải tham gia một vụ giết người. Bạn cũng đã uống ly vang có độc.",
          "Chiến lược: Tuyệt đối không nhận chuyện cài mã độc hay nhận 500 triệu. Nếu ai soi sóng Bluetooth hay vệt bụi trên tay áo, hãy nói bạn quệt mép bàn khi bám tay trong bóng tối, và kéo nghi ngờ sang Phạm Quốc Bảo ngồi sát bạn (bạn chưa biết bí mật của Bảo — chỉ dùng điều đã công khai). Phủ nhận mọi liên quan đến hệ thống đèn; khẳng định bạn chỉ là khách mời đến \"đối chất\" với V. như mọi người. Nếu hệ thống gửi tin nhắn riêng cho bạn, hãy đọc kỹ và làm theo để bảo toàn tính mạng.",
        ],
        stains: [
          "Mang thiết bị phát/phá sóng Bluetooth tầm ngắn giấu trong túi áo khoác đêm nay.",
          "Nhận 500 triệu ẩn danh 3 ngày trước để xóa log truy cập an ninh tòa nhà nơi đặt hầm rượu.",
        ],
        missionsText: [
          "Bảo vệ liên minh: đối tác bí mật của bạn (chủ mã phiên V-09-RED, sẽ lộ diện khi hồ sơ liên quan mở ra) không bị chọn là Hung thủ ở Câu 1 (+4).",
          "Giữ kín Vết nhơ: mỗi Vết nhơ còn khóa đến cuối ván (+1/vết, tối đa +2).",
          "Đánh lạc hướng: tính riêng phiếu của người vô tội, Phạm Quốc Bảo bị nghi (Câu 1 + Câu 2) nhiều hơn bạn (+2).",
          "Sống sót: bạn không bị chọn là Đồng phạm ở Câu 2 (+2).",
        ],
      },
      {
        id: "QUYEN", name: "Đặng Thục Quyên", short: "Quyên", age: 34, color: "#d07a5a", seat: 2,
        role: "Chuyên gia Hóa trang Hiệu ứng Đặc biệt (SFX)",
        look: "Váy đen cổ lọ, khăn choàng len đỏ đô.",
        secretRole: "NGƯỜI CHƠI VÔ TỘI",
        story: [
          "Trong giới điện ảnh, bạn là chuyên gia hóa trang hiệu ứng đặc biệt, có thể tạo ra vết thương giả sống động như thật. Nhưng hai năm trước, vì nợ viện phí gia đình, bạn nhận tiền hóa trang vết bầm giả và dựng hiện trường ngụy tạo cho một kẻ quyền lực, đẩy người vô tội vào tù. Một năm qua, \"V.\" nắm bằng chứng đó để tống tiền bạn.",
          "2 tuần trước: Quá tuyệt vọng, bạn bí mật gặp K. — tự nhận là cựu kỹ thuật viên của \"V.\" — để mua danh tính thật của hắn. K. nói sắp có bằng chứng chí mạng về ông chủ cũ và hẹn giao dịch lần hai, nhưng gần đây bặt tin. Do gặp nơi góc tối và K. đội mũ sụp mặt, bạn chỉ nhớ vóc dáng trung niên gầy, giọng khàn nhẹ.",
          "19h45 – 20h00: Rời phim trường, bạn lái xe thẳng tới hầm rượu nên chưa kịp dọn đồ nghề trong cốp. Trước lúc ổn định chỗ ngồi, bạn thoáng thấy Vũ Thành Đạt đứng nán lại gần ghế anh ta một lát. Lê Hoàng Yến khá bồn chồn, còn BS. Trần Minh Khang rất điềm tĩnh.",
          "20h00: Cả nhóm uống cạn vang theo yêu cầu trên màn hình. Rượu đậm vị, không có mùi lạ. Cửa hầm khóa, loa báo rượu có độc. Đèn tắt 30 giây; bạn nghe tiếng ròng rọc trên trần, cửa sập mở, rồi vật nặng rơi sầm xuống bàn hất đổ chân nến đồng. Khi đèn sáng lại: xác người mặc vest nhung đỏ, đeo mặt nạ \"V.\", ngực cắm dao mở nút chai.",
          "Chiến lược: Bạn vô tội và có thể đã trúng độc. Nếu bị soi đồ nghề trong cốp xe, hãy nói đó là đạo cụ phim trường hôm nay. Với nghề SFX, bạn luôn tự đúc khuôn thủ công riêng cho từng diễn viên và chỉ dùng keo dán da y tế cao cấp — khi phong bì điều tra mở ra chi tiết về chất liệu hóa trang, hãy đối chiếu kỹ thuật đó để chứng minh không phải sản phẩm của mình.",
          "Đừng vội khai chuyện gặp K. khi chưa cần. Chỉ khi thẻ điều tra nhắc đến cái tên K., hãy cân nhắc công khai cuộc gặp để ghép nối dữ kiện. Cả nhóm cần 8 Vết nhơ để mở hết 5 phong bì: chọn thời điểm hy sinh hợp lý.",
        ],
        stains: [
          "Cốp xe đỗ dưới tầng hầm có sẵn sáp hóa trang vết thương, keo dán da và mặt nạ cao su.",
          "Từng bí mật gặp riêng K. cách đây 2 tuần để mua thông tin về danh tính thật của \"V.\".",
        ],
        missionsText: [
          "Vạch mặt chủ mưu: bầu đúng Hung thủ ở Câu 1 (+3).",
          "Lật tẩy đồng phạm: bầu đúng Đồng phạm ở Câu 2 (+2).",
          "Thanh minh: không thuộc nhóm nhiều phiếu nhất ở Câu 1 (+3).",
          "Cân bằng & cứu nhóm: công khai đúng 1 Vết nhơ, HOẶC công khai cả 2 và cả bàn mở từ 4 phong bì trở lên (+2).",
        ],
      },
      {
        id: "BAO", name: "Phạm Quốc Bảo", short: "Bảo", age: 38, color: "#c9a45c", seat: 4,
        role: "Kiến trúc sư trưởng & Giám đốc Thi công",
        look: "Áo khoác kaki màu be, quần tây sẫm, giày da mũi cứng.",
        secretRole: "NGƯỜI CHƠI VÔ TỘI",
        story: [
          "Bạn nổi tiếng thẳng tính, từng đứng đầu nhiều dự án cải tạo cao cấp — trong đó có chính căn hầm rượu đêm nay. Ba năm trước, vì kẹt dòng tiền, bạn ký nghiệm thu khống phần kết cấu một công trình thương mại, dẫn đến sập trần làm hai công nhân bị thương nặng rồi vung tiền ém nhẹm. \"V.\" nắm trọn chứng cứ đó suốt một năm. Lo sợ đêm nay \"V.\" giăng bẫy, bạn giấu sẵn một con dao bấm phòng thân trong túi áo khoác trong.",
          "Trước đêm tiệc: Công ty bạn từng thiết kế và thi công tầng kỹ thuật phía trên hầm rượu, gồm hệ thống ròng rọc và cửa sập vận chuyển thùng rượu. Bạn vẫn lưu bản thiết kế gốc trong máy tính văn phòng.",
          "19h35 – 19h45: Bạn đến sớm khu sảnh ngoài. Sợ camera ghi lại cảnh mình lén chỉnh con dao trong áo, bạn tìm quản lý hầm — người quen cũ — dùng lời lẽ cứng rắn buộc ông ta ngắt camera sảnh ngoài đúng 19h45.",
          "19h45 – 20h00: Thấy đèn camera đã tắt, bạn mới bước vào phòng tiệc. Ghế của bạn nằm sát cạnh ghế Vũ Thành Đạt. Trước lúc mọi người ngồi xuống, bạn mải ngước nhìn kết cấu trần hầm theo thói quen nghề nghiệp và chỉnh lại vạt áo khoác nên không để ý quanh bàn có động tĩnh gì.",
          "20h00: Rượu chỉ có vị đậm chát của vang lâu năm, không có gì lạ. Cửa khóa, loa báo có độc, đèn tắt 30 giây. Trong bóng tối, tay siết chặt cán dao bấm, đôi tai nghề nghiệp của bạn nhận ra tiếng ròng rọc và bản lề cửa sập bật mở. Khi đèn sáng: con dao trên ngực xác không phải dao của bạn — nhưng cái cửa sập vừa thả xác xuống lại chính là công trình do bạn thiết kế.",
          "Chiến lược: Nếu bị hỏi về bản thiết kế, nhấn mạnh công trình đã bàn giao từ lâu, ai tiếp quản hầm đều tiếp cận được tầng kỹ thuật. Chỉ thừa nhận chuyện ép tắt camera khi thật sự bị dồn vào thế bí — con dao bấm vẫn nằm trong túi bạn và khác hẳn con dao mở nút chai trên ngực xác. Hãy để ý kỹ mọi thay đổi bất thường của cơ thể mình và phản ứng của những người khác — cuối ván bạn sẽ có một câu hỏi riêng về chiếc ly của mình.",
        ],
        stains: [
          "Nắm giữ bản thiết kế gốc của hệ thống trần kỹ thuật và cửa sập hầm rượu.",
          "Ép quản lý hầm tắt camera sảnh ngoài lúc 19h45 (trước giờ hẹn 15 phút) để che giấu con dao bấm mang theo người.",
        ],
        missionsText: [
          "Vạch mặt chủ mưu: bầu đúng Hung thủ ở Câu 1 (+3).",
          "Lật tẩy đồng phạm: bầu đúng Đồng phạm ở Câu 2 (+2).",
          "Thoát án chủ mưu: không thuộc nhóm nhiều phiếu nhất ở Câu 1 (+2).",
          "Thoát án đồng phạm: không thuộc nhóm nhiều phiếu nhất ở Câu 2, hoặc chỉ bị 1 phiếu khi có từ 2 người chọn Không có đồng phạm (+1).",
          "Kiểm chứng ly vang: ở câu hỏi riêng cuối ván, chỉ đúng ai đã tác động vào chiếc ly tại ghế bạn trước 20h00, hoặc chọn Không có ai (+2).",
        ],
      },
      {
        id: "DAT", name: "Vũ Thành Đạt", short: "Đạt", age: 36, color: "#4fa98a", seat: 5,
        role: "Chuyên gia Hóa dược & Độc chất",
        look: "Sơ mi xanh nhạt, gile len xám, kính gọng mảnh.",
        secretRole: "NGƯỜI CHƠI VÔ TỘI",
        story: [
          "Bạn là chuyên gia hóa dược uy tín về độc chất thần kinh. Hai năm trước, vì áp lực giữ gói tài trợ, bạn giấu dữ liệu phản ứng phụ trong hồ sơ thử nghiệm lâm sàng, khiến một bệnh nhân hôn mê rồi phải chi tiền ém nhẹm. \"V.\" giữ bản báo cáo gốc để tống tiền bạn. Lo bị chuốc thuốc mê đêm nay, bạn tự pha và giấu sẵn một lọ dung dịch chống sốc thần kinh trong túi áo.",
          "19h45 – 20h00: Bạn vào phòng tiệc khi Phạm Quốc Bảo đã có mặt, ba vị khách kia tới sau. Ghế bạn sát cạnh Bảo. Theo thói quen nghề nghiệp, bạn cúi ngửi ly gắn tên mình: hương vang rất đậm, nhưng khứu giác nhạy hóa chất của bạn bắt được một mùi dung môi lạ thoang thoảng. Bạn ngửi nhanh ly của Bảo ngay bên cạnh: chỉ có mùi vang thuần.",
          "Nghi \"V.\" hạ độc riêng mình, nhân lúc Bảo mải nhìn trần hầm và chỉnh vạt áo khoác, bạn lén tráo hai chiếc ly. Dung tích tương đương nên cảm biến không báo động.",
          "20h00: Cả năm người uống cạn vang. Cửa khóa, loa báo rượu có độc tố 90 phút. Đèn tắt 30 giây; bạn nghe tiếng ròng rọc, cửa sập bật mở, vật nặng rơi sầm xuống bàn kèm tiếng kim loại lăn. Khi đèn sáng lại: xác người mặc vest nhung đỏ đeo mặt nạ \"V.\". Bạn lạnh gáy: vì đã uống ly lấy từ ghế Bảo, gần như chắc chắn bạn không trúng độc — còn Bảo đã uống ly có mùi lạ kia.",
          "Lọ chống sốc (Vết nhơ 2) dễ khiến bạn bị nghi là đã thủ sẵn thuốc giải, dù nó vô dụng trước độc tố đêm nay. Bạn có thể dùng Vết nhơ 2 góp phí sớm để che cho Vết nhơ 1; nếu bị hỏi, hãy giải thích thẳng công dụng của nó.",
          "Theo kinh nghiệm nghề nghiệp, độc tố 90 phút thường gây triệu chứng giữa chừng. Nếu người khác phát bệnh còn bạn vẫn bình thường, cả phòng sẽ nghi bạn. Đừng khai chuyện tráo ly quá sớm kẻo bị gán tội cố tình hại Bảo. Hãy chờ triệu chứng xuất hiện, rồi nhanh tay công khai Vết nhơ 1 trước khi hết phong bì để trả phí, và thuật lại trung thực những gì bạn ngửi thấy.",
        ],
        stains: [
          "Trước khi mọi người ngồi vào bàn, ngửi thấy mùi lạ ở ly gắn tên mình nên đã lén tráo ly của mình với ly của người ngồi cạnh là Phạm Quốc Bảo.",
          "Mang theo lọ dung dịch chống sốc thần kinh tự chế trong túi áo.",
        ],
        missionsText: [
          "Vạch mặt chủ mưu: bầu đúng Hung thủ ở Câu 1 (+3).",
          "Lật tẩy đồng phạm: bầu đúng Đồng phạm ở Câu 2 (+2).",
          "Vượt sóng nghi ngờ: không thuộc nhóm nhiều phiếu nhất ở Câu 1 (+2).",
          "Tung át chủ bài đúng lúc: chỉ công khai Vết nhơ 1 sau khi triệu chứng độc tố xuất hiện và trước pha bỏ phiếu (+2).",
          "Lật ngược thế cờ: đã công khai Vết nhơ 1 và có ít nhất 2 người khác bầu đúng Hung thủ (+1).",
        ],
      },
    ],
    // ---------- 5 Phong Bì Đỏ ----------
    envelopes: [
      { id: "E1", no: 1, cost: 1, title: "Hồ sơ Hóa trang & Độc chất trên Xác", cards: ["CLUE_ENV1_01", "CLUE_ENV1_02"] },
      { id: "E2", no: 2, cost: 1, title: "Nhật ký Điện & Loa", cards: ["CLUE_ENV2_01", "CLUE_ENV2_02"] },
      { id: "E3", no: 3, cost: 2, title: "Tin nhắn Dark Web & Công tắc Người chết", cards: ["CLUE_ENV3_01", "CLUE_ENV3_02"] },
      { id: "E4", no: 4, cost: 2, title: "Danh tính thật & Thời điểm Tử vong", cards: ["CLUE_ENV4_01", "CLUE_ENV4_02"] },
      { id: "E5", no: 5, cost: 2, title: "Tầng trần kỹ thuật & Lô thuốc gây mê", cards: ["CLUE_ENV5_01", "CLUE_ENV5_02"] },
    ],
    poisoned: ["KHANG", "YEN", "QUYEN", "BAO"],
    truth: { main: "KHANG", accomplice: "YEN", glass: "DAT" },
    // Giao thức Giải mã Khẩn cấp phong bì #5 (khi đã có >= 6 Vết nhơ công khai mà #5 vẫn khóa lúc đồng hồ 20:00)
    breach: {
      seconds: 45, minPublic: 6, atStory: 1200,
      questions: [
        { id: "q1", label: "Thời điểm tử vong muộn nhất của thi thể trên bàn (theo Phong bì #4)?", options: [["A", "Trong 30 giây tắt đèn lúc 20h00"], ["B", "Khoảng 19h45"], ["C", "Không muộn hơn khoảng 18h30"], ["D", "Sau 20h05"]], answer: "C" },
        { id: "q2", label: "Phạm vi phát tín hiệu Bluetooth ngắt đèn và bật loa (theo Phong bì #2)?", options: [["A", "Từ bên ngoài tòa nhà, qua mạng"], ["B", "Bán kính 1,5m quanh ghế Yến và Bảo"], ["C", "Quanh ghế Khang và Quyên"], ["D", "Từ tầng kỹ thuật trên trần"]], answer: "B" },
        { id: "q3", label: "Chất được tiêm cho nạn nhân trước khi bị siết cổ (theo Phong bì #1)?", options: [["A", "Độc tố thần kinh 90 phút"], ["B", "Thuốc chống sốc thần kinh"], ["C", "Thuốc gây mê tĩnh mạch"], ["D", "Không tiêm gì cả"]], answer: "C" },
      ],
    },
    // ---------- Các pha (giây thật; story = [đồng hồ cốt truyện lúc đầu, lúc cuối] tính bằng giây; storySec: số giây thật để chạy hết đoạn story) ----------
    phases: [
      { key: "intro", name: "Mở màn", scene: "20:00 — Năm chiếc ly chạm đáy", minutes: 4, story: [5400, 5350], storySec: 50, narrate: "intro", ambience: "cellar", help: "Nghe lời dẫn mở màn. Khi đã hiểu luật, bấm Sẵn sàng để mở hồ sơ cá nhân." },
      { key: "briefing", name: "Đọc hồ sơ", scene: "Đồng hồ tạm giữ ở 89:10", minutes: 1, story: [5350, 5350], narrate: "briefing", ambience: "investigate", help: "Đọc kỹ hồ sơ, 2 Vết nhơ và mục tiêu của bạn. Đồng hồ sinh tử tạm dừng cho tới khi vào Vòng 1." },
      { key: "r1", name: "Vòng 1", scene: "89:10 → 65:00 · Phong bì #1, #2", minutes: 5, story: [5350, 3900], narrate: "r1", ambience: "investigate", help: "Thảo luận ba manh mối công khai. Ai sẽ công khai Vết nhơ đầu tiên để mở Phong bì #1 hoặc #2?" },
      { key: "r2", name: "Vòng 2", scene: "65:00 → 40:00 · Độc phát tác ở 55:00", minutes: 5, story: [3900, 2400], narrate: "r2", ambience: "investigate", help: "Phong bì #3 mở nhận Vết nhơ ngay sau mốc 55:00. Không thể qua vòng sớm trước mốc đó." },
      { key: "r3", name: "Vòng 3", scene: "40:00 → 15:00 · Phong bì #4, #5", minutes: 5, story: [2400, 900], narrate: "r3", ambience: "climax", help: "Mở nốt các phong bì còn lại và chốt suy luận. Hết vòng, các phong bì chưa mở sẽ bị khóa vĩnh viễn." },
      { key: "vote", name: "Bỏ phiếu kín", scene: "15:00 → 00:00", minutes: 3, story: [900, 0], vote: true, narrate: "vote", ambience: "voteroom", help: "Chọn Hung thủ chính và Đồng phạm. Phiếu nháp hợp lệ sẽ tự chốt khi hết giờ." },
      { key: "reveal", name: "Chân tướng", scene: "Két thuốc giải", final: true, ambience: "revealroom", help: "" },
    ],
    // ---------- Thẻ manh mối ----------
    cards: {
      private: [],
      scene: [
        { id: "CLUE_PUB_01", img: "IMG_MAP_01", loc: "Công khai", title: "Sơ đồ bàn tiệc & vị trí ngồi cố định",
          text: "Phòng tiệc hình chữ nhật khép kín, bàn gỗ sồi dài chạy dọc tâm phòng (bề ngang 1,4 mét). Phía Bắc là cửa hầm thép khóa sinh trắc học và hộp hồ sơ điều khiển; phía Nam là két sắt thuốc giải.\nDãy trái: Ghế 1 — BS. Trần Minh Khang (Giám đốc Bệnh viện Tư nhân An Tâm); Ghế 2 — Đặng Thục Quyên.\nDãy phải, ba ghế liền sát nhau: Ghế 3 — Lê Hoàng Yến; Ghế 4 — Phạm Quốc Bảo; Ghế 5 — Vũ Thành Đạt.\nĐạt ngồi sát ngay cạnh Bảo (hai mép ghế cách khoảng 0,6 mét, trong tầm với tay). Yến cũng ngồi sát phía trên ghế Bảo ở khoảng cách tương đương.\nNgay trên trung tâm mặt bàn là khung cửa sập trần kỹ thuật bằng kim loại đang hé mở.\nDưới gầm bàn, sát Ghế 3, có một hộp kỹ thuật kim loại nắp gài — nơi gom dây điện từ 5 ô cảm biến trên mặt bàn.\nTrang phục ghi nhận lúc ngồi vào bàn: Khang — vest xám than, đồng hồ cơ dây da tay phải; Quyên — váy đen, khăn choàng len đỏ đô; Yến — áo khoác dài tay màu tối, đồng hồ điện tử màn hình tối viền kim loại đen ở cổ tay trái; Bảo — áo khoác kaki màu be; Đạt — sơ mi xanh nhạt, gile len xám." },
        { id: "CLUE_PUB_02", img: "IMG_GLASS_01", loc: "Công khai", title: "Năm chiếc ly vang đỏ & hệ thống cảm biến",
          text: "Cả 5 ly pha lê trước 5 bảng tên đều nguyên vẹn, nằm gọn trong 5 hốc cảm biến âm mặt bàn nên không đổ khi xác rơi xuống.\nRượu trong cả 5 ly đã uống cạn, chỉ còn một lớp vang mỏng dưới đáy.\nKiểm tra mùi tại miệng cả 5 ly: mùi vang ủ lâu năm nồng và chát át hết mọi mùi lạ; không thể phân biệt các ly bằng khứu giác thông thường.\nMàn hình hộp hồ sơ: \"CẢM BIẾN TRỌNG LƯỢNG: 5/5 LY RỖNG — ĐÃ KHÓA CỬA (20:00:00)\".\nCảm biến chỉ là công tắc áp suất: cửa khóa khi cả 5 ô cùng nhận trọng lượng ly rỗng. Nó không ghi lại việc ai nhấc hay đổi ly trước 20:00." },
        { id: "CLUE_PUB_03", img: "IMG_BODY_01", loc: "Công khai", title: "Hiện trạng sơ bộ thi thể giữa bàn tiệc",
          text: "Nam giới trung niên, vóc dáng hơi gầy, mặc vest nhung đỏ thẫm, đeo mặt nạ nửa mặt — đúng trang phục nhận diện của \"V.\". Phần cằm lộ dưới mặt nạ có một vết sẹo dài chạy xéo.\nVùng cổ: một vết siết hằn sâu, bầm sẫm chạy vòng quanh cổ.\nVùng ngực: một con dao mở nút chai bằng kim loại (dụng cụ khui vang có lưỡi gập) cắm thẳng vào ngực trái.\nDấu máu quanh vết đâm: vải nhung quanh chuôi dao chỉ thấm một vệt máu sẫm rất nhỏ và gọn. Hoàn toàn không có máu phun thành tia, không giọt nào bắn lên mặt nạ, cổ áo hay mặt bàn.\nChân nến đồng giữa bàn bị hất đổ nằm cạnh thi thể; ngoài ra mặt bàn không có dấu hiệu giằng co.\nKhám ban đầu: BS. Trần Minh Khang, bác sĩ duy nhất trong phòng, bắt mạch cổ rồi báo nạn nhân đã ngừng thở, có vẻ vừa bị đâm trong 30 giây tối." },
      ],
      r1: [
        { id: "CLUE_ENV1_01", env: "E1", img: "IMG_SCAR_01", loc: "Phong bì #1", title: "Kiểm tra cận cảnh vết sẹo trên cằm",
          text: "Dưới ánh đèn bàn, mép vết sẹo trên cằm thi thể bong rách nhẹ một góc.\nVết sẹo hoàn toàn là đồ giả: tạo hình bằng sáp hóa trang điện ảnh đắp lên một mảnh mặt nạ da cao su đúc sẵn, mép được pha màu khá khéo.\nLật mép bong lên: mặt trong mảnh cao su lộ đường viền ép khuôn công nghiệp đều tăm tắp và một dãy ký hiệu mã khuôn in nổi kiểu sản xuất hàng loạt; không có vết gọt tỉa hay dấu chỉnh khuôn thủ công theo đường nét gương mặt này.\nKeo dính là loại keo dán da phổ thông giá rẻ, mùi hắc nhẹ — khác keo y tế cao cấp dùng ở phim trường chuyên nghiệp.\nPhần da thật bên dưới lớp keo hoàn toàn nhẵn mịn, không hề có sẹo." },
        { id: "CLUE_ENV1_02", env: "E1", img: "IMG_TOX_01", loc: "Phong bì #1", title: "Dấu kim tiêm & xét nghiệm độc chất nhanh",
          text: "Tại nếp gấp tĩnh mạch khuỷu tay trái nạn nhân có một vết kim tiêm nhỏ còn mới, quầng bầm nhẹ.\nPhiếu xét nghiệm nhanh: dương tính nồng độ cao với thuốc gây mê tĩnh mạch nhóm kiểm soát đặc biệt.\nGhi chú kỹ thuật: hoạt chất đã phân tán đồng đều trong tuần hoàn ngoại vi — nạn nhân bị tiêm khi tim còn đập, trước thời điểm bị siết cổ.\nPhiếu nhanh chưa cho biết mã lô hay nơi cấp phát ống thuốc." },
        { id: "CLUE_ENV2_01", env: "E2", img: "IMG_LOG_01", loc: "Phong bì #2", title: "Nhật ký hệ thống điện, camera & loa hầm rượu",
          text: "Trích xuất tự động từ tủ điều khiển trung tâm, khung 19h30 – 20h05:\n19:45:00 — Camera sảnh ngoài mất nguồn hình (ngắt công tắc thủ công từ bàn điều khiển sảnh ngoài).\n20:00:00 — Cảm biến đạt 5/5 ly rỗng; chốt khóa sinh trắc học cửa hầm đóng hoàn toàn.\n20:00:00 — Loa trần phát tệp ghi âm dựng sẵn AUD_V_01 (20 giây). Nguồn: mã độc cục bộ, kích hoạt bằng Bluetooth tầm ngắn.\n20:00:20 — Ngắt rơ-le đèn phòng và camera nội bộ trong đúng 30 giây; mở chốt cửa sập trần, phát băng âm thanh phụ AUD_TRAP_01 (30 giây). Nguồn: mã độc cục bộ (hẹn giờ trễ 20 giây sau lệnh Bluetooth).\n20:00:46 — Module thu tín hiệu cửa sập mất nguồn đột ngột, ngắt hoàn toàn kết nối Bluetooth với thiết bị phát. Vị trí module: khu vực gầm bàn.\n20:00:50 — Rơ-le tự đóng; đèn phòng bật sáng lại (đồng hồ sinh tử còn 89:10).\nGhi chú: đường truyền mạng ra ngoài hầm bị ngắt từ trước 19h45; không có lệnh điều khiển từ xa nào. Toàn bộ chuỗi được kích hoạt từ một thiết bị phát Bluetooth tầm ngắn đặt ngay trong phòng tiệc." },
        { id: "CLUE_ENV2_02", env: "E2", img: "IMG_BT_01", loc: "Phong bì #2", title: "Định vị vùng phát tín hiệu Bluetooth tầm ngắn",
          text: "Module thu không dây được đấu tại hộp kỹ thuật dưới gầm bàn dãy phải (sát Ghế 3). Phạm vi thu sóng: bán kính 1,5 mét quanh khu vực Ghế 3 và Ghế 4.\nTheo biểu đồ cường độ tín hiệu (RSSI) khung 20:00:00 – 20:00:46, tâm vùng cường độ đỉnh (bán kính 0,6 mét) nằm lệch về khoảng giữa Ghế 3 (Yến) và mép trái Ghế 4 (Bảo).\nKhoảng cách từ tâm đỉnh: Ghế 3 (Yến) ~0,25m — vùng cực đại; Ghế 4 (Bảo) ~0,55m — trong vùng đỉnh; Ghế 5 (Đạt) ~1,15m — còn trong vùng phủ nhưng suy giảm mạnh; Ghế 1 (Khang) và Ghế 2 (Quyên) ở dãy đối diện, 1,7–2,1m — ngoài vùng thu sóng.\nTrên mặt bàn và quanh sàn ghế không thấy thiết bị phát hay phá sóng nào lộ thiên." },
      ],
      twist: [
        { id: "EVENT_MIN35_01", img: "IMG_BIO_01", loc: "Sự kiện phút 35", title: "Kết quả quét sinh học tại phút 35 (55:00)",
          text: "Đúng 20h35, cảm biến nhịp tim trên tay vịn 5 ghế hiển thị lên màn hình chung:\nGhế 1 — BS. Trần Minh Khang: chóng mặt, tê đầu ngón tay, trán rịn mồ hôi lạnh — 118 nhịp/phút — CÓ TRIỆU CHỨNG.\nGhế 2 — Đặng Thục Quyên: choáng váng, tê đầu ngón tay, mặt tái nhợt — 120 nhịp/phút — CÓ TRIỆU CHỨNG.\nGhế 3 — Lê Hoàng Yến: hoa mắt, tê đầu ngón tay, tay bám chặt mép bàn — 122 nhịp/phút — CÓ TRIỆU CHỨNG.\nGhế 4 — Phạm Quốc Bảo: chóng mặt, tê đầu ngón tay, thở gấp — 116 nhịp/phút — CÓ TRIỆU CHỨNG.\nGhế 5 — Vũ Thành Đạt: sắc mặt bình thường, tỉnh táo, tay vững — 72 nhịp/phút — HOÀN TOÀN BÌNH THƯỜNG.\nĐúng 4 người phát triệu chứng trúng độc cùng lúc. Duy nhất Vũ Thành Đạt không có dấu hiệu nào." },
      ],
      r2: [
        { id: "CLUE_ENV3_01", env: "E3", img: "IMG_DARKWEB_01", loc: "Phong bì #3", title: "Bản sao hợp đồng ngầm trên Dark Web",
          text: "[MÁY CHỦ NỘI BỘ HẦM RƯỢU — MÃ PHIÊN: V-09-RED — 3 NGÀY TRƯỚC, 23:14]\n@HOST_SHADOW: Tôi cũng là một nạn nhân bị \"V.\" tống tiền suốt một năm qua. Đêm tiệc tới là cơ hội duy nhất để chúng ta cô lập và hạ bệ hắn.\n@NODE_GUEST: Ông muốn tôi làm gì? Và bằng chứng nào đảm bảo ông giữ lời?\n@HOST_SHADOW: Cài mã độc kích hoạt qua Bluetooth tầm ngắn vào tủ điện hầm rượu. Đúng 20h00, khi ly cạn, ngắt toàn bộ đèn và camera trong đúng 30 giây. Trong bóng tối, nhớ cúi xuống hộp kỹ thuật dưới gầm bàn, tháo bộ thu tín hiệu cửa sập và cất vào túi áo khoác để phi tang. Đổi lại, tôi sẽ xóa vĩnh viễn hồ sơ tống tiền cũ của bạn.\n@NODE_GUEST: Chốt giao dịch. Gửi thông số mạch điện và mã xác nhận phiên.\n@HOST_SHADOW: Đã chuyển tệp. Mã phiên: [V-09-RED]. Đúng 20h00 hành động. Tuyệt đối im lặng.\nChữ ký mã hóa cho thấy tin của @HOST_SHADOW gửi từ chính máy chủ điều khiển loa, khóa cửa và hồ sơ tống tiền của \"V.\". Danh tính @NODE_GUEST bị ẩn." },
        { id: "CLUE_ENV3_02", env: "E3", img: "IMG_SWITCH_01", loc: "Phong bì #3", title: "Giao thức đám mây \"Công tắc Người chết\"",
          text: "Máy chủ của căn hầm đang chạy một chương trình tên \"CÔNG TẮC NGƯỜI CHẾT\".\nTrạng thái: ĐANG BẬT — chạy song song với đồng hồ đếm ngược 90 phút từ 20:00:00.\nCách tắt: chỉ chủ nhân căn hầm mới tắt được, bằng dấu vân tay của mình, trước khi đồng hồ về 00:00.\nNếu hết giờ mà chương trình chưa bị tắt, máy chủ sẽ tự gửi cho Cơ quan Điều tra hai tệp (tên người đã bị che):\nTệp 1 — Hồ sơ tội cũ mà \"V.\" dùng để tống tiền @NODE_GUEST.\nTệp 2 — Video từ một camera hồng ngoại giấu trên trần, vẫn quay trong 30 giây tắt đèn (20:00:20 – 20:00:50), ghi lại cảnh @NODE_GUEST tháo bộ thu tín hiệu cửa sập khỏi hộp kỹ thuật dưới gầm bàn rồi cất vào túi áo khoác." },
        { id: "CLUE_ENV4_01", env: "E4", img: "IMG_ID_K_01", loc: "Phong bì #4", title: "Kiểm chứng sinh trắc học & mảnh thẻ trong lớp lót áo",
          text: "Đặt ngón trỏ và ngón cái phải của thi thể lên đầu đọc vân tay khóa sinh trắc học của \"V.\" tại cửa thép: màn hình báo đỏ \"TỪ CHỐI TRUY CẬP — DẤU VÂN TAY KHÔNG KHỚP HỒ SƠ CHỦ SỞ HỮU V.\".\nRạch đường may sờn ở lớp lót túi ngực áo vest nhung: một mảnh thẻ nhân viên nhựa cứng bị cắt xéo góc giấu sâu bên trong.\nMặt thẻ còn đọc được: Ký hiệu định danh: K. — Bộ phận cũ: Kỹ thuật viên Hệ thống & Bảo trì Mạng nội bộ.\nVóc dáng trung niên hơi gầy và bàn tay chai sần khớp với một kỹ thuật viên — không khớp hồ sơ vân tay của chủ căn hầm." },
        { id: "CLUE_ENV4_02", env: "E4", img: "IMG_FORENSIC_01", loc: "Phong bì #4", title: "Độ cứng cơ & vết tụ máu tử thi",
          text: "Khám ngay sau 20h00 (hầm giữ nhiệt ổn định 16°C):\nCứng cơ: hàm, cổ và vai đã co cứng rõ — người vừa chết vài phút không thể cứng như vậy.\nTụ máu tử thi: mảng tím sẫm dọc lưng, ấn vào gần như không phai — dấu hiệu đã chết khá lâu.\nVết dao ở ngực: không có quầng tụ máu, không có máu phun — bị đâm khi đã chết.\nKết luận: nạn nhân chết ít nhất 1,5 giờ trước 20h00, tức không muộn hơn khoảng 18h30." },
      ],
      env5: [
        { id: "CLUE_ENV5_01", env: "E5", img: "IMG_MED_01", loc: "Phong bì #5", title: "Truy xuất lô thuốc gây mê tĩnh mạch",
          text: "Hệ thống Truy xuất Dược phẩm Kiểm soát Đặc biệt, đối chiếu mẫu hoạt chất trong máu nạn nhân (Phong bì #1):\nHoạt chất: dung dịch gây mê tĩnh mạch liều cao, danh mục kiểm soát đặc biệt.\nMã lô sản xuất: LOT-PV-0412.\nĐơn vị tiếp nhận phân phối độc quyền: Kho Dược — Bệnh viện Tư nhân An Tâm.\nNhật ký kho: báo cáo thất thoát trái phép 01 ống thuộc lô LOT-PV-0412 vào 3 ngày trước đêm tiệc. Tủ dược được mở bằng mã khẩn cấp nội bộ của Ban Giám đốc bệnh viện (mã dùng chung của phòng trực Ban Giám đốc, không lưu vân tay cá nhân)." },
        { id: "CLUE_ENV5_02", env: "E5", img: "IMG_DUST_01", loc: "Phong bì #5", title: "Khám nghiệm hộp kỹ thuật & dấu vết vi lượng",
          text: "Hộp kỹ thuật dưới gầm bàn (trong bán kính 1,5m của vùng phát Bluetooth): bên trong có một khoảng trống mới lau bụi và các vết xước nhựa khớp kích thước bộ thu tín hiệu không dây điều khiển cửa sập. Mép trong nắp hộp lưu một vết quệt bụi than dầu ròng rọc đen mịn còn rất mới.\nẢnh phóng đại từ góc máy toàn cảnh bàn tiệc lúc đèn bật sáng trở lại (20:00:50): một vệt bụi đen mịn dài khoảng 3cm dính ngang cổ tay áo khoác dài tay màu tối (bên trái) của một vị khách ngồi trong vùng bán kính trên — ngay cạnh mặt đồng hồ điện tử màn hình tối viền kim loại đen.\nSo phổ quang: thành phần bụi trên cổ tay áo trùng khớp 100% với lớp bụi trong hộp kỹ thuật." },
      ],
    },
    // ---------- Tin nhắn riêng (hiện thành hộp thoại; lưu lại trong Hồ sơ của tôi) ----------
    alerts: {
      symptom: { title: "CẢNH BÁO CƠ THỂ", tone: "red", text: "Đầu óc bạn đột ngột quay cuồng. Một luồng tê rần lan nhanh dọc mười đầu ngón tay, lồng ngực thắt nhẹ và nhịp tim đập dồn dập ngoài tầm kiểm soát. Các triệu chứng thể chất bất thường bắt đầu xuất hiện rõ rệt ngay lúc đồng hồ chạm mốc 55:00." },
      observe: { title: "QUAN SÁT CƠ THỂ", tone: "calm", text: "Cơ thể bạn vẫn hoàn toàn bình thường, đầu óc tỉnh táo, nhịp tim ổn định. Tuy nhiên, bạn lập tức nhận thấy sắc mặt cả bốn người còn lại quanh bàn đang tái đi rõ rệt — họ đồng loạt ôm trán, tay run nhẹ giữa bầu không khí đột ngột căng cứng." },
      payloadYEN: { title: "GIẢI MÃ ÁM HIỆU V-09-RED — TIN NHẮN TỪ @HOST_SHADOW", tone: "evil", img: "IMG_CAM_HIDDEN_01", text: "Chào đối tác. Nếu cô đang đọc được dòng này, mã phiên V-09-RED đã xác nhận sự thật mà cô không ngờ tới: Tôi chính là BS. Trần Minh Khang — chủ nhân thực sự của danh tính \"V.\".\n\nCô nghĩ mình đang hợp tác với một nạn nhân khác để lật đổ tôi. Tiếc là cô đã nhầm. Hãy nhìn bức ảnh trích xuất từ camera hồng ngoại ẩn trên trần hầm lúc 20:00:46: toàn bộ cảnh cô cúi xuống hộp kỹ thuật dưới gầm bàn, tháo bộ thu tín hiệu cửa sập rồi cất vào túi áo khoác đã được ghi lại rõ nét.\n\nCÔNG TẮC NGƯỜI CHẾT ĐÃ KHÓA SỐ PHẬN CÔ VÀO TÔI: Nếu đêm nay tôi bị vạch mặt, bị khống chế hoặc không tự tay nhập mã gia hạn sinh trắc học trước mốc 00:00, máy chủ đám mây sẽ tự động gửi toàn bộ hồ sơ vụ đánh cắp dữ liệu ngân hàng khiến đồng nghiệp cô tự sát KÈM đoạn video cô đồng lõa thẳng tới Cơ quan Điều tra.\n\nChỉ cần giữ tôi thoát khỏi phiếu bầu Hung thủ và bảo vệ bản thân cô, tôi sẽ nhập mã giải độc cứu cả hai và xóa sạch mọi dấu vết. Đừng phản bội — chúng ta đang ngồi chung một con thuyền.\n\n(Kênh mật với BS. Trần Minh Khang vừa mở trên màn hình của bạn.)" },
      payloadKHANG: { title: "KÍCH HOẠT KỊCH BẢN DỰ PHÒNG V-09-RED", tone: "evil", img: "IMG_CAM_HIDDEN_01", text: "Gói cảnh báo định danh cùng ảnh trích xuất lúc 20:00:46 từ camera hồng ngoại ẩn đã được chuyển thẳng tới thiết bị của Lê Hoàng Yến (Ghế 3) — hacker mà bạn đã chọn và thuê qua dark web.\n\nYến lúc này đã biết chủ tiệc \"V.\" chính là bạn và hiểu rõ Công tắc Người chết đang trói chặt hồ sơ quá khứ cùng đoạn video gầm bàn của cô ta vào sự an toàn của bạn. Cô ta không còn đường lui để phản bội.\n\nHành động ngay: mở tab Kênh mật để trấn an và thống nhất lời khai với Yến (gửi ít nhất 1 tin để đạt nhiệm vụ Liên kết đồng phạm), tiếp tục lái nghi ngờ về phía Quyên, Bảo hoặc Đạt và giữ vỏ bọc trước khi Phong bì #4 và #5 được mở." },
      nudgeDAT: { title: "NHẮC NHIỆM VỤ CÁ NHÂN", tone: "calm", text: "Sự kiện triệu chứng phút 35 đã kích hoạt — nếu muốn hoàn thành mục tiêu cá nhân của mình, hãy cân nhắc thời điểm công khai Vết nhơ 1 trước khi bước vào pha Bỏ phiếu." },
    },
    ballot: {
      main: "Ai là Hung thủ chính — kẻ chủ mưu thực sự mang mật danh \"V.\"?",
      accomplice: "Ai là Đồng phạm đã tiếp tay trong 30 giây bóng tối?",
      none: "Không có đồng phạm",
      glass: { who: "BAO", label: "Câu hỏi riêng của bạn: Trước khi uống cạn ly vang lúc 20h00, chiếc ly tại ghế của bạn có bị ai tác động hay tráo đổi không?", options: ["KHANG", "YEN", "QUYEN", "DAT", "NONE"], noneText: "Không có ai" },
    },
    outcomes: {
      GOOD_FULL_WIN: { title: "PHE THIỆN TOÀN THẮNG — SỰ THẬT PHƠI BÀY", tone: "gold" },
      GOOD_PARTIAL_WIN: { title: "KẾT CỤC BÁN THẮNG — KẺ ĐỒNG LÕA BIẾN MẤT", tone: "blue" },
      EVIL_FULL_WIN: { title: "HẾT 90 PHÚT — PHE ÁC TOÀN THẮNG", tone: "red" },
    },
    solution: {
      summary: "BS. Trần Minh Khang chính là \"V.\": hắn đến hầm từ 18h15, tiêm thuốc gây mê lô LOT-PV-0412 từ bệnh viện của mình rồi siết cổ kỹ thuật viên K. lúc 18h30, dùng xác K. để khai tử danh tính \"V.\". Lê Hoàng Yến là hacker hắn thuê qua dark web để tắt đèn 30 giây và tháo bộ thu tín hiệu cửa sập — bị trói chặt bằng Công tắc Người chết. Đạt tráo ly với Bảo trước 20h00 nên Bảo trúng độc thay Đạt.",
      epilogue: [],
      chain: [
        ["Nạn nhân chết trước khi bị đâm", "Không có máu phun quanh dao (Công khai #3) + bị tiêm gây mê trước khi siết cổ (Phong bì #1)."],
        ["Xác không phải \"V.\"", "Vân tay không mở được khóa của \"V.\", thẻ K. trong lớp lót áo (Phong bì #4)."],
        ["K. chết từ khoảng 18h30", "Độ cứng cơ và tụ máu (Phong bì #4) — khớp Vết nhơ 2 của Khang (có mặt từ 18h15)."],
        ["Thuốc gây mê từ bệnh viện của Khang", "Lô LOT-PV-0412 thất thoát từ Bệnh viện Tư nhân An Tâm, mở tủ bằng mã khẩn cấp của Ban Giám đốc (Phong bì #5)."],
        ["Kẻ thao tác trong bóng tối ngồi Ghế 3", "Tâm sóng Bluetooth 0,25m quanh Ghế 3 (Phong bì #2), hợp đồng tháo bộ thu khỏi hộp kỹ thuật (Phong bì #3), bụi than trên cổ tay áo tối màu cạnh đồng hồ điện tử viền đen (Phong bì #5)."],
        ["Ly sạch thuộc về ghế Bảo", "Đạt ngồi sát Bảo, cảm biến không lưu log nhấc ly, chỉ Đạt bình thường ở phút 35 (Sự kiện) — Đạt đã tráo ly."],
      ],
      debrief: [
        "Ai là người đầu tiên dám hy sinh Vết nhơ? Điều đó thay đổi cục diện thế nào?",
        "Khang tự uống độc để thoát nghi ngờ — bàn mình có bị lừa bởi chi tiết đó không?",
        "Nếu Phong bì #5 không mở, có còn đường nào để chỉ ra Yến?",
      ],
    },
  };

  // ---------- Lời dẫn (giọng quản trò; audio = mã tệp giọng đọc nếu có thu sẵn) ----------
  const N = {
    intro: [
      { say: "Năm chiếc ly pha lê đựng đầy vang đỏ.", mood: "slow", pause: 0.4 },
      { say: "Một lời triệu tập không thể chối từ, từ kẻ ẩn danh mang mật danh V.", mood: "slow" },
      { say: "Và một căn hầm rượu biệt lập dưới lòng đất, nơi cánh cửa thép sắp khóa chặt mọi lối thoát.", mood: "slow" },
      { say: "Từ 19 giờ 45 đến 20 giờ, năm vị khách mời — Trần Minh Khang, Lê Hoàng Yến, Đặng Thục Quyên, Phạm Quốc Bảo và Vũ Thành Đạt — lần lượt bước vào phòng tiệc, tìm đúng chiếc ghế gắn bảng tên của mình. Trước mỗi vị trí đều đặt sẵn một ly vang đỏ trên ô cảm biến trọng lượng." },
      { say: "Đúng 20 giờ, một dòng chữ trắng lạnh lẽo hiện lên: Để bắt đầu buổi gặp mặt cuối cùng, tất cả hãy uống cạn ly rượu chào mừng, và đặt ly rỗng về đúng ô cảm biến." },
      { sfx: "glassSet", pause: 2.6 },
      { sfx: "lockSlam", vfx: "flash", pause: 2.2 },
      { say: "Cánh cửa thép sau lưng các bạn đã bị niêm phong. Đúng vào khoảnh khắc 20 giờ, hệ thống loa âm trần đột ngột rung lên.", mood: "tense" },
      { sfx: "staticBurst", pause: 1.8 },
      { say: "Chào mừng năm vị khách đến với hầm rượu của ta. Hy vọng hương vị của chai vang vừa rồi làm các người hài lòng… Bởi thứ các người vừa nuốt xuống không chỉ là rượu, mà là một loại độc tố tác dụng chậm.", voice: "old", mood: "old" },
      { say: "Đúng 90 phút kể từ lúc các người đặt ly xuống, nó sẽ phá hủy hoàn toàn hệ thần kinh. Thuốc giải nằm trong két sắt phía cuối phòng — và chỉ mở ra khi các người vạch trần được sự thật cuối cùng đêm nay.", voice: "old", mood: "old" },
      { sfx: "relayOff", vfx: "darkOn", pause: 0.8 },
      { say: "Bóng tối đặc quánh ập xuống trong đúng 30 giây. Không một tia sáng. Không một ai kịp rời khỏi chỗ. Ngay phía trên trần hầm, những âm thanh rợn người bất ngờ dội xuống.", mood: "whisper" },
      { sfx: "trapdoor", pause: 9 },
      { sfx: "powerOn", vfx: "darkOff", pause: 1 },
      { say: "Ánh đèn vừa hắt trở lại, cả căn phòng lập tức chết lặng.", mood: "shock" },
      { say: "Nằm vắt ngang giữa bàn tiệc, cạnh chiếc chân nến đồng bị hất đổ, là một thi thể nam giới mặc bộ vest nhung đỏ thẫm. Trên gương mặt là chiếc mặt nạ nửa mặt đặc trưng của V. Giữa ngực, một con dao mở nút chai cắm sâu vào lớp vải." },
      { say: "Với tư cách bác sĩ duy nhất trong phòng, bác sĩ Trần Minh Khang lập tức bắt mạch cổ, rồi thông báo nạn nhân đã ngừng thở — có vẻ vừa bị đâm ngay trong ba mươi giây bóng tối. Chủ nhân của lời triệu tập đêm nay — hay đúng hơn, một thi thể mang trọn dấu ấn của V. — đang nằm bất động ngay giữa bàn tiệc." },
      { say: "Hãy lắng nghe luật sinh tồn của căn hầm này. Mỗi người đang giữ 2 Vết nhơ cá nhân — tổng cộng 10 Vết nhơ trên cả bàn tiệc.", mood: "tense" },
      { say: "Để mở toàn bộ 5 Phong Bì Đỏ, cả nhóm cần trả 8 Vết nhơ: phong bì số 1 và số 2, mỗi phong bì 1 Vết nhơ. Phong bì số 3, số 4 và số 5, mỗi phong bì 2 Vết nhơ." },
      { say: "Không một cá nhân hay nhóm nhỏ nào đủ quỹ để gánh hết cái giá này. Vết nhơ đã công khai sẽ hiển thị vĩnh viễn cho cả năm người và không thể rút lại." },
      { say: "Hãy bấm Sẵn sàng để bước vào thời gian đọc hồ sơ cá nhân." },
    ],
    briefing: [
      { sfx: "dataUnlock", say: "Hồ sơ cá nhân của từng người đã mở. Hãy đọc thật kỹ những gì bạn biết, hai Vết nhơ bạn đang che giấu và mục tiêu của riêng mình." },
      { say: "Đồng hồ sinh tử sẽ tiếp tục chạy ngay khi thời gian đọc hồ sơ khép lại." },
    ],
    r1: [
      { sfx: "dataUnlock", say: "Cánh cửa thép vẫn khóa chặt. Đồng hồ sinh tử đã lùi xuống dưới 89 phút." },
      { say: "Ba hồ sơ quan sát hiện trường ban đầu vừa được mở miễn phí trên Bảng Manh Mối Chung." },
      { say: "Phong Bì Đỏ số 1 và số 2 đang chờ được bóc niêm phong — mỗi phong bì chỉ cần 1 Vết nhơ được công khai. Ai sẽ là người đầu tiên?" },
    ],
    "env-E1": [
      { sfx: "sealTear", say: "Một bí mật cá nhân vừa bị phơi bày để đổi lấy sự thật. Phong Bì Đỏ số 1 — Hồ sơ Hóa trang và Độc chất trên Xác đã mở khóa.", mood: "tense" },
      { say: "Những gì các bạn nhìn thấy trên bàn tiệc… dường như không hề đơn giản như vẻ bề ngoài." },
    ],
    r2: [
      { say: "Hai mươi lăm phút đã trôi qua. Thời gian sống chỉ còn sáu mươi lăm phút.", mood: "tense" },
      { say: "Câu hỏi lớn nhất của đêm nay vẫn lơ lửng trên trần hầm rượu: Ai đã tắt đèn, bật loa và thả cái xác kia xuống bàn trong đúng 30 giây bóng tối?" },
    ],
    "env-E2": [
      { sfx: "sealTear", say: "Thêm một bí mật cá nhân vừa bị đem ra ánh sáng. Phong Bì Đỏ số 2 — Nhật ký Điện và Loa đã mở khóa.", mood: "tense" },
      { say: "Không hề có tín hiệu điều khiển nào truyền từ bên ngoài căn hầm này. Nguồn sóng kích hoạt toàn bộ hệ thống… xuất phát ngay trong phòng tiệc." },
    ],
    min35: [
      { sfx: "tableSlam", pause: 1.6 },
      { say: "Đúng phút thứ 35. Đồng hồ sinh tử vừa chạm mốc 55 phút.", mood: "tense" },
      { say: "Cơn choáng váng đầu tiên bất ngờ ập xuống bàn tiệc. Không phải lời hù dọa. Thứ độc tố trong ly vang đỏ… vừa chính thức phát tác.", mood: "whisper" },
      { sfx: "bioAlarm", pause: 2 },
      { say: "Bốn người đang ngấm độc. Duy nhất một người hoàn toàn vô sự. Đừng vội kết tội theo bản năng — hãy nhìn thật kỹ vào chiếc bàn tiệc trước mặt các bạn." },
      { pause: 8 },
      { say: "Thời gian sống đã trôi qua gần một nửa — nhưng bức màn thật sự của căn hầm này chỉ vừa bắt đầu hé mở. Cái giá của sự thật từ lúc này đã tăng gấp đôi.", mood: "tense" },
      { say: "Phong Bì Đỏ số 3 đã mở nhận Vết nhơ — và phía sau nó là Phong Bì Đỏ số 4. Mỗi phong bì đòi hỏi 2 Vết nhơ." },
    ],
    "env-E3": [
      { sfx: "sealTear", vfx: "flash", say: "Hai bí mật nữa vừa bị đặt lên bàn cân. Phong Bì Đỏ số 3 — Tin nhắn Dark Web và Công tắc Người chết đã mở khóa.", mood: "tense" },
      { say: "Ánh đèn không tự tắt. Và bóng tối ba mươi giây đêm nay… đã được ký giao ước từ ba ngày trước." },
    ],
    "env-E4": [
      { sfx: "scanDeny", vfx: "flash", pause: 1.2 },
      { say: "Màn kịch lớn nhất của căn hầm rượu vừa bị xé toạc. Phong Bì Đỏ số 4 — Danh tính thật và Thời điểm Tử vong đã mở khóa.", mood: "shock" },
      { say: "Kẻ đang nằm bất động trên bàn tiệc… không hề là V. Và gã đàn ông đó đã tắt thở từ rất lâu trước khi chiếc ly vang đầu tiên chạm môi các bạn.", mood: "slow" },
    ],
    r3: [
      { say: "Đồng hồ sinh tử đã lùi qua mốc bốn mươi phút. Đây là vòng điều tra cuối cùng.", mood: "tense" },
      { say: "Phong Bì Đỏ số 5 — Tầng trần kỹ thuật và Lô thuốc gây mê — là niêm phong cuối cùng của căn hầm. Hai Vết nhơ nữa, và mọi mắt xích sẽ lộ diện. Hết vòng này, những phong bì chưa mở sẽ khóa vĩnh viễn." },
    ],
    "env-E5": [
      { sfx: "sealTear", say: "Hai vết nhơ đã được đặt lên bàn cân. Niêm phong cuối cùng của hầm rượu vừa bị phá vỡ.", mood: "tense" },
      { say: "Phong Bì Đỏ số 5 — Tầng trần kỹ thuật và Lô thuốc gây mê đã được công khai. Hãy nhìn thật kỹ những dấu vết còn sót lại… trước khi thời gian suy luận khép lại ở mốc mười lăm phút cuối." },
    ],
    "env-E5-breach": [
      { sfx: "sealTear", say: "Giải mã khẩn cấp thành công. Niêm phong cuối cùng đã phá.", mood: "tense" },
      { say: "Nguồn gốc ống thuốc gây mê và vết bụi than dưới gầm bàn đều đã nằm trước mắt các bạn. Hãy chốt lại toàn bộ suy luận trước khi cánh cửa phán quyết mở ra." },
    ],
    breach: [
      { sfx: "bioAlarm", say: "Sáu Vết nhơ đã bị phơi bày, nhưng những kẻ còn giữ bí mật vẫn im lặng.", mood: "tense" },
      { say: "Hệ thống kích hoạt Giao thức Giải mã Khẩn cấp. Hãy ghép đúng chuỗi dữ kiện hiện trường trong bốn mươi lăm giây để cưỡng chế mở khóa Phong Bì Đỏ số 5!" },
    ],
    vote: [
      { sfx: "voteLock", say: "Thời gian thảo luận đã kết thúc. Độc tố trong máu đang bước vào giai đoạn cuối.", mood: "tense" },
      { say: "Nạn nhân thực sự là ai, và đã chết từ lúc nào? Vì sao chỉ một người không phát triệu chứng ở phút 35? Ai đã thao tác trong 30 giây bóng tối? Và ai mới là V. thực sự?" },
      { say: "Câu một: Ai là Hung thủ chính? Câu hai: Ai là Đồng phạm — hoặc chọn Không có đồng phạm nếu bạn tin hung thủ hành động một mình. Các bạn có đúng 3 phút để định đoạt sự sống của chính mình." },
    ],
    tie: [
      { sfx: "bioAlarm", say: "Phiếu bầu đang hòa! Két sắt từ chối mở khóa.", mood: "shock" },
      { say: "Các bạn có đúng bốn mươi lăm giây để bầu lại giữa những cái tên đồng hạng. Nếu tiếp tục hòa, cánh cửa sẽ mãi mãi đóng chặt." },
    ],
    hintA: [
      { sfx: "dataUnlock", say: "Hệ thống nhắc rà soát lại Thẻ hiện trạng thi thể. Con dao mở nút chai cắm sâu giữa ngực, nhưng quanh chuôi dao, trên áo và mặt bàn lại hoàn toàn không có máu phun hay bắn vương vãi. Sự trái ngược ấy đang chỉ ra điểm bất thường nào về trình tự vụ án? Và đừng quên: các Phong Bì Đỏ vẫn đang chờ Vết nhơ đầu tiên." },
    ],
    hintB: [
      { sfx: "dataUnlock", say: "Đừng chỉ nhìn kết quả quét sinh học ở phút 35 một cách tách biệt. Hãy đặt nó cạnh ba hồ sơ hiện trường ban đầu: sơ đồ chỗ ngồi, trạng thái năm chiếc ly rót sẵn trước khi mọi người an tọa, và cơ chế của cảm biến dưới đế ly. Liệu mọi tác động lên những chiếc ly ấy… có thực sự chỉ bắt đầu từ đúng 20 giờ?" },
    ],
    pressure1: [
      { sfx: "clockKnock", say: "Thời gian không chờ bất kỳ ai giữ gìn thể diện. Một chiếc phong bì vẫn đang đóng kín, trong khi độc tố trong máu các bạn chẳng hề dừng lại. Bí mật cá nhân… có đáng giá hơn mạng sống của chính mình không?", mood: "slow" },
    ],
    pressure2: [
      { sfx: "bioAlarm", say: "Chỉ còn ít giây nữa trước khi chặng điều tra này khép lại! Nếu không ai chịu hy sinh Vết nhơ lúc này, các bạn sẽ bước vào phòng bỏ phiếu trong mù lòa. Kẻ có tội chỉ mong các bạn tiếp tục im lặng.", mood: "tense" },
    ],
    // ---------- Chân tướng ----------
    "reveal-open": [
      { sfx: "voteLock", pause: 1.5 },
      { say: "Cánh cửa phán quyết đã khép lại. Chín mươi phút chạy đua với tử thần cuối cùng cũng chạm vạch đích.", mood: "slow" },
      { sfx: "shutter", say: "Kẻ đang nằm bất động trên bàn tiệc kia không hề là chủ nhân của hầm rượu. Chủ tiệc thực sự mang mật danh V. — kẻ đã thiết kế vụ án mạng, pha bốn ly vang độc và thản nhiên ngồi ngay giữa các bạn suốt đêm nay — chính là Bác sĩ Trần Minh Khang.", mood: "tense" },
      { say: "Và cánh tay đã kéo sập ánh đèn trong ba mươi giây bóng tối, tiếp tay thả thi thể xuống bàn tiệc… chính là Lê Hoàng Yến." },
    ],
    "reveal-timeline": [
      { say: "Suốt một năm qua, Khang ẩn mình sau mật danh V. để khống chế bốn vị khách. Nhưng K. — cựu kỹ thuật viên hệ thống — phát hiện ra thân phận thật của hắn và quay ngược lại tống tiền, thậm chí hai tuần trước còn lén hẹn gặp Đặng Thục Quyên để bán danh tính thật của V." },
      { say: "Ba ngày trước đêm tiệc, Khang dùng mã khẩn cấp của Ban Giám đốc tuồn ra một ống thuốc gây mê lô LOT-PV-0412 từ chính bệnh viện của mình. Dưới tài khoản HOST_SHADOW, hắn đóng giả một nạn nhân khác, thuê Lê Hoàng Yến cài mã độc tắt đèn 30 giây. Hắn còn gắn sẵn một camera ẩn nối với Công tắc Người chết — chiếc thòng lọng chờ khoảnh khắc Yến ra tay." },
      { sfx: "rewind", say: "18 giờ 15, nhờ log an ninh tòa nhà đã bị Yến xóa sạch, Khang đi thẳng lên tầng kỹ thuật. Hắn tiêm thuốc gây mê vào khuỷu tay K., rồi siết cổ cho đến khi K. ngừng thở vào khoảng 18 giờ 30." },
      { say: "Hắn mặc cho K. bộ vest nhung đỏ, đeo mặt nạ V., đắp vết sẹo giả bằng mảnh cao su đúc sẵn để đổ tội cho Quyên, cắm dao vào ngực xác — nên không hề có máu phun — rồi treo xác lên cửa sập ròng rọc. Trước 19 giờ, hắn pha độc vào bốn ly: Khang, Yến, Quyên và Đạt, cố tình để ly của Bảo sạch để gài Bảo." },
      { sfx: "glassClink", say: "Nhưng có hai biến cố. 19 giờ 45, Bảo ép quản lý tắt camera sảnh để giấu con dao bấm — vô tình cho Khang vỏ bọc bước vào đúng giờ. Và 19 giờ 50, Đạt ngửi thấy mùi lạ ở ly mình, lén tráo với ly của Bảo. Kết quả: Bảo trúng độc, còn Đạt vô sự." },
      { sfx: "relayOff", say: "20 giờ đúng, Yến kích hoạt thiết bị Bluetooth trong túi áo. 20 giờ 00 phút 46 giây, cô cúi xuống hộp kỹ thuật dưới gầm bàn, tháo bộ thu tín hiệu cửa sập nhét vào túi áo khoác — để lại vệt bụi than trên cổ tay áo trái cạnh chiếc đồng hồ điện tử, và toàn bộ khoảnh khắc ấy bị camera ẩn ghi lại." },
    ],
    "reveal-2A": [
      { say: "Khi Phong Bì Đỏ số 3 mở giữa ván, ám hiệu V-09-RED kéo sập mọi ảo tưởng của Yến: đối tác HOST_SHADOW chính là Khang. Và Công tắc Người chết khiến phản bội Khang đồng nghĩa với tự ký án tù cho chính mình — Yến bị trói chặt vào số phận của kẻ đã gài bẫy cô.", mood: "slow" },
    ],
    "reveal-2B": [
      { say: "Dù Phong Bì Đỏ số 3 chưa từng được mở, sự thật vẫn là một chiếc bẫy không lối thoát: đối tác thuê Yến tắt đèn chính là Khang, và Công tắc Người chết đã trói chặt Yến vào số phận của hắn từ giây phút đèn tắt lúc 20 giờ.", mood: "slow" },
    ],
    "reveal-innocent": [
      { say: "Ba vị khách còn lại đều có góc khuất, nhưng hoàn toàn vô tội. Quyên luôn đúc khuôn thủ công và dùng keo y tế, không dùng mảnh cao su công nghiệp với keo phổ thông như trên cằm K. Con dao bấm của Bảo khác hẳn con dao mở nút chai, và anh không hề quay lại hầm lúc 18 giờ 30. Còn Đạt vô sự không phải vì anh pha độc — mà vì cú tráo ly bản năng đã đẩy phần độc dành cho anh sang ly của Bảo." },
    ],
    "ending-GOOD_FULL_WIN": [
      { sfx: "safeOpen", say: "Màn hình bảng điều khiển bật sáng màu xanh lục! Từng chốt thép bên trong két sắt đồng loạt bật mở. Bốn ống thuốc giải trượt ra trên khay kim loại.", mood: "shock" },
      { say: "Một chiếc ly bị lén tráo đổi ngay trước giờ tiệc… và một mảnh thẻ nhựa giấu trong lớp lót áo. Tôi đã tính toán từng giây, thậm chí tự uống độc của chính mình… vậy mà vẫn thua bởi hai biến số nhỏ nhặt nhất.", voice: "old", mood: "old" },
      { say: "Đủ rồi, bác sĩ Khang. Cả tôi và ông… từ giây phút đèn tắt lúc tám giờ, đã chẳng còn đường quay đầu nữa.", mood: "whisper" },
      { sfx: "sirens", say: "Bốn ống thuốc giải kịp thời ngăn chặn độc tố. Cánh cửa thép trượt mở, cảnh sát ập vào khống chế cả Trần Minh Khang lẫn Lê Hoàng Yến. Những nạn nhân từng bị bóng tối tống tiền cuối cùng cũng bước ra khỏi căn hầm — tự do, tỉnh táo và sống sót trở về." },
    ],
    "ending-GOOD_PARTIAL_WIN": [
      { sfx: "safeOpen", say: "Đèn báo két sắt chuyển xanh! Các bạn đã vạch trần chính xác kẻ chủ mưu mang mật danh V. — Bác sĩ Trần Minh Khang. Két thuốc giải lập tức mở khóa.", mood: "tense" },
      { say: "Các người bắt được tôi… nhưng các người thực sự nghĩ một mình tôi đã tắt được ánh đèn lúc tám giờ sao? Nhìn sang chiếc ghế bên cạnh đi.", voice: "old", mood: "old" },
      { sfx: "typingEscape", say: "Mọi ánh mắt vội quay lại — nhưng chỗ ngồi của Lê Hoàng Yến đã trống trơn. Cô đã kịp tiêm thuốc giải cho mình, xóa sạch dấu vết đồng lõa và lặng lẽ hòa vào bóng tối hành lang đêm." },
      { say: "Khang bị áp giải khỏi hầm rượu, mạng sống của cả bốn người trúng độc đều được cứu. Nhưng đồng phạm thực sự trong ba mươi giây bóng tối đã trốn thoát — mang theo một bí mật chưa bao giờ khép lại hoàn toàn.", mood: "slow" },
    ],
    "ending-EVIL_FULL_WIN": [
      { sfx: "failAlarm", vfx: "flash", say: "Đồng hồ sinh tử điểm 00:00. Màn hình nhấp nháy đỏ máu: PHÁN QUYẾT KHÔNG CHÍNH XÁC.", mood: "shock" },
      { say: "Độc tố bước vào giai đoạn tê liệt cuối cùng. Quyên và Bảo khuỵu xuống mặt bàn gỗ sồi; Đạt sững sờ lao tới đỡ họ. Giữa hỗn loạn, Bác sĩ Trần Minh Khang kéo Lê Hoàng Yến gượng lao tới trước két sắt.", mood: "slow" },
      { sfx: "override", say: "Khang nhập dãy mã ghi đè, rút hai ống thuốc giải tiêm cho bản thân và Yến." },
      { sfx: "shoes", say: "Tiếc thật. Các người đã tiến gần đến sự thật hơn tôi tưởng… nhưng lại chọn sai kẻ phải trả giá. Cảm ơn vì đã giúp tôi chứng kiến lễ tang hoàn hảo nhất của V.", voice: "old", mood: "old" },
      { say: "Giao thức Công tắc Người chết đã tự hủy. Video và toàn bộ hồ sơ cũ của tôi đã xóa trắng. Chúng ta sòng phẳng, bác sĩ Khang.", mood: "whisper" },
      { sfx: "doorClose", say: "Trước ánh nhìn bất lực của Vũ Thành Đạt, hai bóng người lặng lẽ bước ra khỏi căn hầm. Cánh cửa thép khép chặt sau lưng họ, chôn vùi vĩnh viễn bản di chúc nằm lại dưới đáy những chiếc ly rỗng.", mood: "slow" },
    ],
  };
  Object.keys(N).forEach((k) => N[k].forEach((l, i) => { if (l.say) l.audio = k + "-" + i; }));
  C.narration = N;
  (window.KBS_CASES = window.KBS_CASES || {})[C.id] = C;
})();
