'use strict';
const strings = {
  "title": "Bưu kiện Slime",
  "bear": "Gấu Bưu Tá",
  "skip": "Bỏ qua",
  "dispatch": "Lên đường",
  "next": "Tiếp",
  "book": "Hộp thư",
  "empty": "Chưa có thư nào đến.",
  "home": "Trang chủ",
  "jelly": "Thạch",
  "pause": "Tạm dừng",
  "room": "Phòng đóng gói slime",
  "board": "Thùng hàng, băng chuyền và giỏ đựng",
  "route": "Tuyến",
  "sent": "Đã gửi {n} / {total}",
  "resume": "Chơi tiếp",
  "adReward": "Xem quảng cáo · {reward}",
  "retry": "Chơi lại",
  "map": "Bản đồ tuyến",
  "album": "Tập bưu thiếp",
  "soundOn": "Bật âm thanh",
  "soundOff": "Tắt âm thanh",
  "endless": "Tuyến vô tận",
  "close": "Đóng",
  "seasonOff": "Tắt ánh sáng theo mùa",
  "seasonOn": "Bật ánh sáng theo mùa",
  "result": "Kết quả giao hàng",
  "olli": "Oli",
  "arrival": "Ngoài đảo có bao nhiêu người đang mong một bạn slime! Mình gói quà gửi đi nhé!",
  "regions": [
    {
      "name": "Cô giáo trường làng Rừng",
      "short": "Làng Rừng",
      "lines": [
        "Hôm nay, các bạn nhỏ lần đầu được chọn bạn cùng bàn.",
        "Cậu bé ít nói cuối lớp đã lau sạch cả hai chiếc bàn.",
        "Cậu để dành chỗ bên cạnh cho bạn học mới mềm ơi là mềm."
      ],
      "letter": "Bạn mới vừa nhún một cái trên bàn, cậu bé ít nói đã bật cười đầu tiên."
    },
    {
      "name": "Bà gác hải đăng",
      "short": "Làng Hải Đăng",
      "lines": [
        "Trên đỉnh hải đăng lúc nào cũng có hai tách trà.",
        "Bà mong có bạn cùng ngắm biển đêm.",
        "Mình đi trước khi đèn quay hết một vòng nhé."
      ],
      "letter": "Đêm qua bà và bạn nhỏ đếm được những bảy ngọn đèn thuyền."
    },
    {
      "name": "Tiệm bánh làng Tuyết",
      "short": "Làng Tuyết",
      "lines": [
        "Tuyết ngập tới gối mà ống khói tiệm bánh vẫn ấm.",
        "Tờ mờ sáng, bác thợ bánh đã một mình nhào bột.",
        "Bác ước có người trò chuyện trong lúc đợi bột nở."
      ],
      "letter": "Hôm nay bánh phồng lên như má bạn slime."
    },
    {
      "name": "Đài ngắm sao trên đồi",
      "short": "Đồi Sao",
      "lines": [
        "Trên đỉnh đồi có tấm bản đồ những vì sao chưa tên.",
        "Một mình nối từng ngôi sao sao mà khó thế.",
        "Cạnh kính thiên văn có chiếc đệm vừa xinh cho một bạn nhỏ."
      ],
      "letter": "Bạn nhỏ đưa chân chỉ từng vì sao. Tôi nối lại, thế là hiện ra một khuôn mặt gấu!"
    },
    {
      "name": "Bưu điện trên mây",
      "short": "Bưu điện Mây",
      "lines": [
        "Thư cảm ơn chất thành chồng ở bưu điện Mây.",
        "Thế mà chưa từng có gói hàng nào đề tên bưu điện.",
        "Hôm nay mình ghi tên bưu điện vào ô người nhận nhé."
      ],
      "letter": "Nhìn thấy tên mình trên hộp, ai nấy cứ cười mãi. Đến lượt chúng tôi mang thư hồi âm rồi!"
    }
  ],
  "ports": [
    "Đảo Hải Đăng",
    "Đồi Tím",
    "Ga Bạc Hà",
    "Vườn Quýt",
    "Đồi Sao",
    "Đảo Cát",
    "Ao Súng",
    "Bến Trăng",
    "Hướng Dương",
    "Lâu Đài Hoa",
    "Nhà Trên Cây",
    "Bến Vách Đá",
    "Cổng Vỏ Sò",
    "Đồi Chè",
    "Bến Đèn Lồng",
    "Hang Pha Lê",
    "Đảo Thác",
    "Cổng Hoàng Hôn",
    "Đảo Cọ",
    "Cổng Dây Leo",
    "Vườn Thủy Tinh",
    "Bến Hiệu Sách",
    "Mê Cung Sao",
    "Lâu Đài Mây"
  ],
  "brand": "BƯU KIỆN SLIME",
  "routeNumber": "{route} {n}",
  "albumCount": "{icon} {n}/24"
};
