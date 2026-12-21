import { DifficultyConfig, DifficultyId, QuizQuestion } from '../types/game';

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Tập sự',
    shortDesc: '35s mỗi bom · 2 kìm dò dây · 1 đóng băng',
    secondsPerBomb: 35,
    probes: 2,
    freezes: 1,
    scoreMultiplier: 1,
  },
  normal: {
    id: 'normal',
    label: 'Tiêu chuẩn',
    shortDesc: '22s mỗi bom · 1 kìm dò dây · 1 đóng băng',
    secondsPerBomb: 22,
    probes: 1,
    freezes: 1,
    scoreMultiplier: 1.5,
  },
  hard: {
    id: 'hard',
    label: 'Áp lực cao',
    shortDesc: '14s mỗi bom · 1 kìm dò dây · 1 đóng băng',
    secondsPerBomb: 14,
    probes: 1,
    freezes: 1,
    scoreMultiplier: 2,
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'normal', 'hard'];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    serialCode: 'DM-01',
    topic: 'Digital Markets',
    question: 'What is a key advantage of digital markets over traditional markets?',
    options: [
      { originalKey: 'A', text: 'Fixed operating hours' },
      { originalKey: 'B', text: 'Lower transaction costs and easy scalability' },
      { originalKey: 'C', text: 'Mandatory face-to-face meetings' },
      { originalKey: 'D', text: 'High physical display-space requirements' },
    ],
    correctKey: 'B',
    allowShuffle: true,
    hintVi: 'Chợ số không cần mặt bằng vật lý đắt đỏ hay giờ mở cửa cố định.',
    explanationVi:
      'Thị trường số giúp giảm mạnh chi phí giao dịch và dễ dàng mở rộng quy mô (scalability) vượt khỏi giới hạn không gian, thời gian.',
  },
  {
    id: 2,
    serialCode: 'EC-02',
    topic: 'E-Commerce Definition',
    question: 'Is using Facebook for free messaging considered e-commerce?',
    options: [
      { originalKey: 'A', text: 'Yes' },
      { originalKey: 'B', text: 'No (because there is no financial transaction)' },
    ],
    correctKey: 'B',
    allowShuffle: false,
    hintVi: 'Yếu tố cốt lõi của thương mại điện tử là giao dịch có yếu tố tài chính.',
    explanationVi:
      'Nhắn tin miễn phí trên Facebook không có giao dịch tài chính nên không được xem là thương mại điện tử (e-commerce).',
  },
  {
    id: 3,
    serialCode: 'BM-03',
    topic: 'Business Models',
    question: 'An individual selling self-taken photos to a company belongs to which model?',
    options: [
      { originalKey: 'A', text: 'B2C' },
      { originalKey: 'B', text: 'C2B' },
      { originalKey: 'C', text: 'C2C' },
      { originalKey: 'D', text: 'G2C' },
    ],
    correctKey: 'B',
    allowShuffle: true,
    hintVi: 'Chú ý chiều giao dịch: Cá nhân (Consumer) bán cho Doanh nghiệp (Business).',
    explanationVi:
      'C2B (Consumer-to-Business) là mô hình cá nhân cung cấp sản phẩm, dịch vụ hoặc nội dung (như ảnh tự chụp) cho doanh nghiệp.',
  },
  {
    id: 4,
    serialCode: 'NW-04',
    topic: 'Network Effects',
    question: 'On Shopee, more buyers attracting more sellers is called what?',
    options: [
      { originalKey: 'A', text: 'Cross-side network effects' },
      { originalKey: 'B', text: 'Direct selling' },
      { originalKey: 'C', text: 'Franchising' },
      { originalKey: 'D', text: 'Oligopoly' },
    ],
    correctKey: 'A',
    allowShuffle: true,
    hintVi: 'Hiệu ứng mạng diễn ra giữa hai nhóm người dùng khác nhau trên sàn.',
    explanationVi:
      'Hiệu ứng mạng chéo (Cross-side network effects) xảy ra khi số lượng người mua tăng thu hút thêm người bán và ngược lại.',
  },
  {
    id: 5,
    serialCode: 'CH-05',
    topic: 'Channels',
    question: 'Which of the following is an Owned Channel of Shopee?',
    options: [
      { originalKey: 'A', text: 'Facebook / TikTok' },
      { originalKey: 'B', text: 'External delivery partners' },
      { originalKey: 'C', text: 'The Shopee app and website' },
      { originalKey: 'D', text: 'Third-party payment gateways' },
    ],
    correctKey: 'C',
    allowShuffle: true,
    hintVi: 'Kênh sở hữu (Owned Channel) là nền tảng do chính Shopee kiểm soát hoàn toàn.',
    explanationVi:
      'Ứng dụng và website Shopee là Owned Channel trực tiếp do công ty sở hữu, khác với mạng xã hội hay đối tác bên thứ ba.',
  },
  {
    id: 6,
    serialCode: 'CR-06',
    topic: 'Customer Relationships',
    question: 'Inviting customers to share ideas to improve products belongs to which Customer Relationship type?',
    options: [
      { originalKey: 'A', text: 'Self-Service' },
      { originalKey: 'B', text: 'Co-Creation' },
      { originalKey: 'C', text: 'Personal Assistance' },
      { originalKey: 'D', text: 'Automated Services' },
    ],
    correctKey: 'B',
    allowShuffle: true,
    hintVi: 'Từ khóa là khách hàng cùng đóng góp ý tưởng để tạo ra/cải tiến sản phẩm.',
    explanationVi:
      'Co-Creation (Đồng sáng tạo) là hình thức gắn kết khách hàng trực tiếp tham gia đề xuất, góp ý cải thiện sản phẩm và dịch vụ.',
  },
  {
    id: 7,
    serialCode: 'RV-07',
    topic: 'Revenue Streams',
    question: 'Collecting a percentage fee on each order on a platform is called what kind of revenue?',
    options: [
      { originalKey: 'A', text: 'Transaction fee' },
      { originalKey: 'B', text: 'Royalty fee' },
      { originalKey: 'C', text: 'Hardware leasing' },
      { originalKey: 'D', text: 'Donation' },
    ],
    correctKey: 'A',
    allowShuffle: true,
    hintVi: 'Khoản phí được thu tự động trên từng đơn hàng phát sinh.',
    explanationVi:
      'Transaction fee (Phí giao dịch) là khoản phần trăm hoa hồng nền tảng thu trên mỗi đơn hàng được thực hiện thành công.',
  },
  {
    id: 8,
    serialCode: 'KR-08',
    topic: 'Key Resources',
    question: 'Algorithms, software, and brand reputation belong to which Key Resource category?',
    options: [
      { originalKey: 'A', text: 'Physical' },
      { originalKey: 'B', text: 'Financial' },
      { originalKey: 'C', text: 'Intellectual' },
      { originalKey: 'D', text: 'Human' },
    ],
    correctKey: 'C',
    allowShuffle: true,
    hintVi: 'Thuật toán, phần mềm và uy tín thương hiệu là tài sản vô hình.',
    explanationVi:
      'Các tài sản như thuật toán, phần mềm, bản quyền và uy tín thương hiệu thuộc nhóm Nguồn lực trí tuệ (Intellectual Resources).',
  },
  {
    id: 9,
    serialCode: 'EC-09',
    topic: 'Economics',
    question: 'True or False: Using shared resources for multiple different products is Economies of Scale.',
    options: [
      { originalKey: 'A', text: 'True' },
      { originalKey: 'B', text: 'False' },
    ],
    correctKey: 'B',
    allowShuffle: false,
    hintVi: 'Phân biệt giữa quy mô (Scale - 1 sản phẩm số lượng lớn) và phạm vi (Scope - nhiều sản phẩm).',
    explanationVi:
      'False — Dùng chung nguồn lực cho nhiều sản phẩm khác nhau là Economies of Scope (Lợi thế kinh tế nhờ phạm vi), không phải Economies of Scale.',
  },
  {
    id: 10,
    serialCode: 'ST-10',
    topic: 'Retention Strategy',
    question: 'Beyond low prices, what helps Shopee retain customers most sustainably?',
    options: [
      { originalKey: 'A', text: 'Removing buyer reviews' },
      { originalKey: 'B', text: 'Its payment, delivery, and AI ecosystem' },
      { originalKey: 'C', text: 'Selling only one product category' },
      { originalKey: 'D', text: 'Offering subsidies forever' },
    ],
    correctKey: 'B',
    allowShuffle: true,
    hintVi: 'Đốt tiền khuyến mãi mãi mãi không bền vững; điều gì tạo ra trải nghiệm liền mạch?',
    explanationVi:
      'Hệ sinh thái thanh toán, giao vận và AI giúp tối ưu trải nghiệm, cá nhân hóa gợi ý và giữ chân khách hàng bền vững hơn so với trợ giá.',
  },
];
