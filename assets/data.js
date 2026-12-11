/*
 * 가게 데이터 — 이 파일만 고치면 브랜드·상품이 사이트에 반영됩니다.
 * 지금 들어 있는 상품명·가격·설명은 모두 예시입니다. 실제 내용으로 바꿔 주세요.
 */

const SHOP = {
  name: 'SUNFLECK',
  tagline: '흙으로 빚은 빛',
  currency: '원',
  shippingFee: 5000,          // 기본 배송비
  freeShippingOver: 300000,   // 이 금액 이상이면 무료 배송
  contactEmail: 'hello@example.com',   // 주문·입점 문의 메일 (바꿔 주세요)
  instagram: '',                       // 예: 'sunfleck.light'
};

/*
 * type: 'atelier' = 직접 만드는 브랜드, 'partner' = 입점 브랜드
 * 새 입점 브랜드는 아래 배열에 { id, name, nameEn, type: 'partner', ... } 로 추가하세요.
 */
const BRANDS = [
  {
    id: 'sian',
    name: '시안',
    nameEn: 'CYAN',
    type: 'atelier',
    tagline: '손으로 빚은 도자기 조명',
    description:
      '물레와 손으로 하나씩 성형하고 유약을 입혀 구워낸 도자기 조명입니다. ' +
      '빛이 흙의 결을 따라 번지도록 두께와 형태를 다듬었습니다.',
    glaze: '#cfd8d3',
  },
  {
    id: 'kinyomin',
    name: '킨요민',
    nameEn: 'KINYOMIN',
    type: 'atelier',
    tagline: '작업실에서 직접 굽는 도자기 조명',
    description:
      '작업실에서 직접 빚고 굽는 도자기 조명입니다. ' +
      '가마 속 불의 흐름에 따라 같은 디자인도 조금씩 다른 표정을 갖습니다.',
    glaze: '#d9b99b',
  },
];

const CATEGORIES = [
  { id: 'pendant', name: '펜던트' },
  { id: 'table', name: '테이블 조명' },
  { id: 'wall', name: '벽 조명' },
  { id: 'floor', name: '플로어 조명' },
];

/*
 * 상품 필드
 *  id        주소에 쓰이는 고유값 (영문·숫자·하이픈)
 *  brand     BRANDS 의 id
 *  category  CATEGORIES 의 id — 그림 모양도 이걸로 정해집니다
 *  handmade  직접 제작한 도자기 조명이면 true
 *  madeToOrder  주문 후 제작이면 소요 기간 문구, 재고 상품이면 비워 두세요
 *  shape     그림 모양을 따로 정할 때 ('cup' 컵 램프, 'moonjar' 달항아리). 없으면 category 모양
 *  image     사진 경로 (예: 'images/sian-pendant.jpg'). 없으면 그림으로 대신 보여줍니다
 *  glaze     유약 색 메모 (지금 그림에는 쓰지 않음)
 */
const PRODUCTS = [
  {
    id: 'sian-pendant-mul',
    name: '물결 펜던트',
    brand: 'sian',
    category: 'pendant',
    price: 280000,
    handmade: true,
    madeToOrder: '약 3–4주',
    glaze: '#c9d6d1',
    material: '백자토, 청자 유약',
    size: '지름 26cm · 높이 18cm · 코드 150cm',
    socket: 'E26',
    bulb: 'LED 8W 이하 권장 (별도)',
    description: '얇게 빚은 백자 갓 안쪽으로 빛이 은은하게 비칩니다. 식탁 위에 잘 어울립니다.',
    featured: true,
  },
  {
    id: 'sian-table-dal',
    name: '달항아리 램프',
    brand: 'sian',
    category: 'table',
    shape: 'moonjar',
    price: 320000,
    handmade: true,
    madeToOrder: '약 3–4주',
    glaze: '#ece6da',
    material: '백자토, 무광 백유',
    size: '지름 22cm · 높이 38cm',
    socket: 'E26',
    bulb: 'LED 6W 이하 권장 (별도)',
    description: '얇게 빚은 백자 달항아리 안에 불을 넣었습니다. 흙을 통과한 빛이 은은하게 번집니다.',
    featured: true,
  },
  {
    id: 'sian-wall-ip',
    name: '잎 벽등',
    brand: 'sian',
    category: 'wall',
    price: 190000,
    handmade: true,
    madeToOrder: '약 3주',
    glaze: '#b7c4b0',
    material: '분청토, 녹유',
    size: '가로 18cm · 세로 24cm · 깊이 11cm',
    socket: 'E17',
    bulb: 'LED 4W 이하 권장 (별도)',
    description: '벽을 따라 위아래로 빛을 흘려보내는 잎 모양 벽등입니다.',
  },
  {
    id: 'kinyomin-pendant-bul',
    name: '불씨 펜던트',
    brand: 'kinyomin',
    category: 'pendant',
    price: 260000,
    handmade: true,
    madeToOrder: '약 4주',
    glaze: '#c98e62',
    material: '옹기토, 철유',
    size: '지름 22cm · 높이 20cm · 코드 150cm',
    socket: 'E26',
    bulb: 'LED 8W 이하 권장 (별도)',
    description: '철분이 많은 유약이 가마 속에서 갈색과 붉은빛으로 번진 펜던트입니다.',
    featured: true,
  },
  {
    id: 'kinyomin-table-sum',
    name: '숨 테이블 램프',
    brand: 'kinyomin',
    category: 'table',
    price: 240000,
    handmade: true,
    madeToOrder: '약 3–4주',
    glaze: '#a6a08f',
    material: '석기토, 재유',
    size: '지름 18cm · 높이 30cm',
    socket: 'E17',
    bulb: 'LED 5W 이하 권장 (별도)',
    description: '재유 특유의 흐름이 살아 있는 작은 테이블 램프. 책상 한쪽을 밝힙니다.',
    featured: true,
  },
  {
    id: 'kinyomin-floor-namu',
    name: '나무 플로어 램프',
    brand: 'kinyomin',
    category: 'floor',
    price: 590000,
    handmade: true,
    madeToOrder: '약 5–6주',
    glaze: '#d9b99b',
    material: '도자 갓, 원목 스탠드',
    size: '갓 지름 32cm · 전체 높이 150cm',
    socket: 'E26',
    bulb: 'LED 10W 이하 권장 (별도)',
    description: '원목 스탠드 위에 도자 갓을 얹었습니다. 거실 구석을 따뜻하게 채웁니다.',
  },
];
