// Nội dung học: thêm màn / từ mới chỉ cần sửa file này.
const LEVELS = [
  {
    name: 'Rừng Động Vật',
    sub: 'Động vật & đồ ăn',
    monster: 'slime',
    tips: [
      'Dùng "a" trước phụ âm (a cat), "an" trước nguyên âm a, e, i, o, u (an apple).',
      'Động từ "to be": I am · He/She/It is · You/We/They are.',
      'Số nhiều thường thêm -s: cat → cats, dog → dogs.',
    ],
    words: [
      ['cat', 'con mèo'], ['dog', 'con chó'], ['bird', 'con chim'], ['fish', 'con cá'],
      ['apple', 'quả táo'], ['bread', 'bánh mì'], ['milk', 'sữa'], ['water', 'nước'],
      ['rice', 'cơm'], ['egg', 'quả trứng'], ['cow', 'con bò'], ['horse', 'con ngựa'],
      ['duck', 'con vịt'], ['banana', 'quả chuối'],
    ],
    grammar: [
      ['I ___ a student.', ['am', 'is', 'are', 'be'], 0],
      ['She ___ a cat.', ['has', 'have', 'having', 'haves'], 0],
      ['This is ___ apple.', ['an', 'a', 'the', 'some'], 0],
      ['They ___ happy.', ['are', 'is', 'am', 'be'], 0],
    ],
  },
  {
    name: 'Làng Thường Ngày',
    sub: 'Động từ hằng ngày',
    monster: 'bat',
    tips: [
      'Hiện tại đơn: He/She/It + động từ thêm -s/-es (he goes, she plays).',
      'Quá khứ đơn: thường thêm -ed (watch → watched); có từ bất quy tắc (eat → ate).',
      'Hiện tại tiếp diễn: am/is/are + V-ing (She is reading now).',
    ],
    words: [
      ['wake up', 'thức dậy'], ['eat', 'ăn'], ['drink', 'uống'], ['sleep', 'ngủ'],
      ['study', 'học'], ['play', 'chơi'], ['run', 'chạy'], ['read', 'đọc'],
      ['write', 'viết'], ['open', 'mở'], ['close', 'đóng'], ['cook', 'nấu ăn'],
      ['buy', 'mua'], ['sell', 'bán'],
    ],
    grammar: [
      ['He ___ to school every day.', ['goes', 'go', 'going', 'gone'], 0],
      ['I ___ TV yesterday.', ['watched', 'watch', 'watching', 'watches'], 0],
      ['She is ___ a book now.', ['reading', 'read', 'reads', 'to read'], 0],
      ['We ___ football on Sundays.', ['play', 'plays', 'playing', 'played'], 0],
    ],
  },
  {
    name: 'Hang Tính Từ',
    sub: 'Tính từ & du lịch',
    monster: 'ghost',
    tips: [
      'So sánh hơn: tính từ ngắn + -er + than (heavier than); dài thì more + tính từ.',
      'So sánh nhất: the + tính từ -est (the smartest) hoặc the most + tính từ dài.',
      'Câu điều kiện loại 1: If + hiện tại đơn, will + động từ (If it rains, we will stay home).',
    ],
    words: [
      ['big', 'to, lớn'], ['small', 'nhỏ'], ['hot', 'nóng'], ['cold', 'lạnh'],
      ['happy', 'vui vẻ'], ['sad', 'buồn'], ['fast', 'nhanh'], ['slow', 'chậm'],
      ['beautiful', 'xinh đẹp'], ['dangerous', 'nguy hiểm'], ['airport', 'sân bay'],
      ['ticket', 'vé'], ['hotel', 'khách sạn'], ['journey', 'chuyến đi'],
    ],
    grammar: [
      ['This bag is ___ than that one.', ['heavier', 'heavy', 'heavyer', 'more heavy'], 0],
      ['I have ___ been to Japan.', ['never', 'ago', 'yesterday', 'tomorrow'], 0],
      ['If it rains, we ___ stay home.', ['will', 'would', 'did', 'are'], 0],
      ['She is the ___ student in class.', ['smartest', 'smarter', 'smart', 'most smart'], 0],
    ],
  },
];
