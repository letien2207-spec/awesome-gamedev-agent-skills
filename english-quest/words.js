// Nội dung học theo màn — độ khó (diff) tăng dần từ 1 đến 5.
// words: [tiếng Anh, tiếng Việt]
// grammar: [câu có ___, [đáp án đúng, sai, sai, sai]] — đáp án đúng luôn đứng đầu, game tự xáo trộn
// sentences: [câu đúng, câu sai, câu sai, câu sai]
const LEVELS = [
  {
    name: 'Thị Trấn Khởi Đầu', sub: 'Động vật, đồ ăn & màu sắc', diff: 1,
    tips: [
      'Dùng "a" trước phụ âm (a cat), "an" trước nguyên âm a, e, i, o, u (an apple).',
      'Động từ "to be": I am · He/She/It is · You/We/They are.',
      'Số nhiều thường thêm -s: cat → cats, dog → dogs.',
    ],
    words: [
      ['cat', 'con mèo'], ['dog', 'con chó'], ['bird', 'con chim'], ['fish', 'con cá'],
      ['cow', 'con bò'], ['duck', 'con vịt'], ['apple', 'quả táo'], ['banana', 'quả chuối'],
      ['bread', 'bánh mì'], ['milk', 'sữa'], ['egg', 'quả trứng'], ['rice', 'cơm'],
      ['red', 'màu đỏ'], ['blue', 'màu xanh dương'], ['green', 'màu xanh lá'], ['yellow', 'màu vàng'],
    ],
    grammar: [
      ['I ___ a student.', ['am', 'is', 'are', 'be']],
      ['This is ___ apple.', ['an', 'a', 'two', 'many']],
      ['They ___ my friends.', ['are', 'is', 'am', 'be']],
      ['She ___ a red bag.', ['has', 'have', 'having', 'are']],
      ['Two ___ are in the garden.', ['dogs', 'dog', 'doges', 'a dog']],
      ['It ___ a yellow bird.', ['is', 'are', 'am', 'be']],
    ],
  },
  {
    name: 'Rừng Xanh', sub: 'Thiên nhiên & gia đình', diff: 2,
    tips: [
      'Hiện tại đơn: He/She/It + động từ thêm -s/-es (he goes, she plays).',
      'There is + danh từ số ít · There are + danh từ số nhiều.',
      'Tính từ sở hữu: my, your, his, her, our, their + danh từ (my mother).',
    ],
    words: [
      ['tree', 'cái cây'], ['flower', 'bông hoa'], ['river', 'dòng sông'], ['mountain', 'ngọn núi'],
      ['forest', 'khu rừng'], ['leaf', 'chiếc lá'], ['sun', 'mặt trời'], ['moon', 'mặt trăng'],
      ['star', 'ngôi sao'], ['rain', 'mưa'], ['father', 'bố'], ['mother', 'mẹ'],
      ['brother', 'anh/em trai'], ['sister', 'chị/em gái'], ['grandmother', 'bà'], ['baby', 'em bé'],
    ],
    grammar: [
      ['My father ___ a doctor.', ['is', 'are', 'am', 'be']],
      ['There ___ three trees in the garden.', ['are', 'is', 'am', 'be']],
      ['He ___ to school every day.', ['goes', 'go', 'going', 'gos']],
      ['We ___ in the river on Sundays.', ['swim', 'swims', 'swimming', 'is swim']],
      ['Look! The birds ___.', ['are singing', 'sings', 'is singing', 'singing']],
      ['This is ___ mother.', ['my', 'I', 'me', 'mine']],
    ],
  },
  {
    name: 'Hồ Gương', sub: 'Sinh hoạt hằng ngày & trường học', diff: 3,
    tips: [
      'Quá khứ đơn: thường thêm -ed (watch → watched); có từ bất quy tắc (go → went, do → did).',
      'Hiện tại tiếp diễn: am/is/are + V-ing (They are playing now).',
      'Trạng từ tần suất (always, usually, sometimes, never) đứng trước động từ thường.',
    ],
    words: [
      ['wake up', 'thức dậy'], ['have breakfast', 'ăn sáng'], ['go to school', 'đi học'], ['do homework', 'làm bài tập'],
      ['teacher', 'giáo viên'], ['classroom', 'lớp học'], ['pencil', 'bút chì'], ['notebook', 'quyển vở'],
      ['library', 'thư viện'], ['lesson', 'bài học'], ['exam', 'bài kiểm tra'], ['ruler', 'thước kẻ'],
      ['uniform', 'đồng phục'], ['subject', 'môn học'], ['break time', 'giờ ra chơi'], ['get dressed', 'mặc quần áo'],
    ],
    grammar: [
      ['Yesterday I ___ my homework.', ['did', 'do', 'does', 'doing']],
      ['She usually ___ up at six.', ['gets', 'get', 'getting', 'is get']],
      ['Look! They ___ football now.', ['are playing', 'play', 'plays', 'played']],
      ['We ___ to the library last Monday.', ['went', 'go', 'goes', 'gone']],
      ['He ___ like math.', ["doesn't", "don't", "isn't", 'not']],
      ['___ you have breakfast this morning?', ['Did', 'Do', 'Does', 'Are']],
    ],
    sentences: [
      ['She goes to school by bike.', 'She go to school by bike.', 'She going to school by bike.', 'She goes to school by a bikes.'],
      ['I did my homework last night.', 'I do my homework last night.', 'I doing my homework last night.', 'I done my homework last night.'],
      ['They are reading in the library.', 'They is reading in the library.', 'They reading in the library.', 'They are read in the library.'],
      ["He doesn't like math.", "He don't like math.", 'He not like math.', "He doesn't likes math."],
      ['Did you see the teacher?', 'Did you saw the teacher?', 'Do you saw the teacher?', 'You did saw the teacher?'],
    ],
  },
  {
    name: 'Núi Đá', sub: 'Tính từ, thời tiết & nghề nghiệp', diff: 4,
    tips: [
      'So sánh hơn: tính từ ngắn + -er + than (higher than); tính từ dài: more + adj + than.',
      'So sánh nhất: the + adj-est (the hottest) / the most + adj (the most beautiful).',
      'Hiện tại hoàn thành: have/has + V3 (I have seen). Should + động từ nguyên mẫu.',
    ],
    words: [
      ['dangerous', 'nguy hiểm'], ['beautiful', 'xinh đẹp'], ['difficult', 'khó khăn'], ['expensive', 'đắt tiền'],
      ['comfortable', 'thoải mái'], ['cloudy', 'nhiều mây'], ['windy', 'có gió'], ['foggy', 'có sương mù'],
      ['storm', 'cơn bão'], ['temperature', 'nhiệt độ'], ['engineer', 'kỹ sư'], ['firefighter', 'lính cứu hỏa'],
      ['scientist', 'nhà khoa học'], ['farmer', 'nông dân'], ['pilot', 'phi công'], ['journalist', 'nhà báo'],
    ],
    grammar: [
      ['This mountain is ___ than that hill.', ['higher', 'high', 'highest', 'more high']],
      ['It is the ___ day of the year.', ['hottest', 'hotter', 'hot', 'most hot']],
      ['Look at those clouds! It ___ rain.', ['is going to', 'will to', 'going', 'is go to']],
      ['I ___ never seen snow.', ['have', 'has', 'am', 'did']],
      ['You ___ wear a helmet when you climb.', ['should', 'should to', 'shoulds', 'are should']],
      ['This book is ___ interesting than that one.', ['more', 'most', 'much', 'very']],
    ],
    sentences: [
      ['She has lived here since 2015.', 'She has lived here for 2015.', 'She have lived here since 2015.', 'She has live here since 2015.'],
      ['This road is more dangerous than that one.', 'This road is dangerouser than that one.', 'This road is more dangerous that that one.', 'This road is most dangerous than that one.'],
      ['A pilot flies planes.', 'A pilot fly planes.', 'A pilot flying planes.', 'A pilot is fly planes.'],
      ['It will be windy tomorrow.', 'It will windy tomorrow.', 'It will is windy tomorrow.', 'It be windy tomorrow.'],
      ['You should not climb alone.', 'You should not to climb alone.', 'You not should climb alone.', 'You should not climbing alone.'],
    ],
  },
  {
    name: 'Lâu Đài Bóng Tối', sub: 'Tổng ôn & thử thách', diff: 5,
    tips: [
      'Câu bị động: be + V3 (The castle was built 500 years ago).',
      'Câu điều kiện loại 2: If + quá khứ đơn, would + V (If I were a bird, I would fly).',
      'Sau enjoy, like, be interested in dùng V-ing (I enjoy reading).',
    ],
    words: [
      ['adventure', 'cuộc phiêu lưu'], ['courage', 'lòng dũng cảm'], ['knowledge', 'kiến thức'], ['treasure', 'kho báu'],
      ['castle', 'lâu đài'], ['enemy', 'kẻ thù'], ['victory', 'chiến thắng'], ['escape', 'trốn thoát'],
      ['darkness', 'bóng tối'], ['brave', 'dũng cảm'], ['wisdom', 'trí tuệ'], ['shield', 'cái khiên'],
      ['journey', 'chuyến hành trình'], ['powerful', 'mạnh mẽ'], ['mysterious', 'bí ẩn'], ['defeat', 'đánh bại'],
    ],
    grammar: [
      ['The castle ___ built 500 years ago.', ['was', 'is', 'were', 'has']],
      ['If I ___ a dragon, I would fly.', ['were', 'am', 'will be', 'be']],
      ['He said that he ___ tired.', ['was', 'is', 'will', 'be']],
      ['I enjoy ___ adventure books.', ['reading', 'read', 'to reading', 'reads']],
      ['The treasure ___ by the knight yesterday.', ['was found', 'found', 'was find', 'is finding']],
      ['She is the girl ___ saved the village.', ['who', 'which', 'where', 'what']],
      ['I have lived here ___ ten years.', ['for', 'since', 'from', 'during']],
      ['Unless you hurry, you ___ miss the bus.', ['will', 'would', 'are', 'did']],
    ],
    sentences: [
      ['If I had a sword, I would fight the dragon.', 'If I have a sword, I would fight the dragon.', 'If I had a sword, I will fight the dragon.', 'If I would have a sword, I fight the dragon.'],
      ['The door was opened by the wizard.', 'The door was open by the wizard.', 'The door were opened by the wizard.', 'The door was opening by the wizard.'],
      ['She told me that she was happy.', 'She said me that she was happy.', 'She told that me she was happy.', 'She told me that she is happy yesterday.'],
      ['I am interested in learning English.', 'I am interested in learn English.', 'I am interesting in learning English.', 'I am interested to learning English.'],
      ['The knight who saved us is very brave.', 'The knight which saved us is very brave.', 'The knight who saved us are very brave.', 'The knight who save us is very brave.'],
    ],
  },
];
