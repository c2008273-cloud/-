import type { LevelMeta } from '../types/sudoku';

export const LEVELS_META: LevelMeta[] = [
  {
    level: 1,
    title: '새싹 입문',
    subtitle: '가볍게 두뇌 깨우기',
    targetClues: 48,
    description: '기본 힌트 숫자가 풍부해 스도쿠 규칙을 익히고 워밍업하기 좋은 단계입니다.',
  },
  {
    level: 2,
    title: '산들 기초',
    subtitle: '부드러운 관찰 연습',
    targetClues: 45,
    description: '한 줄과 한 칸을 천천히 살펴보며 패턴 찾는 감각을 기르는 단계입니다.',
  },
  {
    level: 3,
    title: '초급 산책',
    subtitle: '차분한 규칙 찾기',
    targetClues: 42,
    description: '숨겨진 단일 숫자를 찾으며 집중력을 자연스럽게 높이는 단계입니다.',
  },
  {
    level: 4,
    title: '초중급 도약',
    subtitle: '또렷한 논리 연결',
    targetClues: 39,
    description: '가로·세로와 3×3 박스를 함께 교차 검증하는 재미가 커지는 단계입니다.',
  },
  {
    level: 5,
    title: '중급 균형',
    subtitle: '메모 활용 시작',
    targetClues: 36,
    description: '후보 숫자 메모 기능을 적절히 사용하면 훨씬 매끄럽게 풀리는 단계입니다.',
  },
  {
    level: 6,
    title: '중상급 몰입',
    subtitle: '깊어지는 추리력',
    targetClues: 33,
    description: '후보 쌍과 배제법을 활용해 빈칸을 좁혀 나가는 본격적인 두뇌 트레이닝 단계입니다.',
  },
  {
    level: 7,
    title: '고급 탐색',
    subtitle: '정교한 후보 정리',
    targetClues: 30,
    description: '초기 숫자가 적어 다각도의 추론과 메모 정리가 필요한 도전적인 단계입니다.',
  },
  {
    level: 8,
    title: '심화 전략',
    subtitle: '명석한 패턴 분석',
    targetClues: 28,
    description: '여러 영역의 단서를 연결해 다음 한 수를 찾아내는 고난도 퍼즐입니다.',
  },
  {
    level: 9,
    title: '전문가 도전',
    subtitle: '치밀한 논리 완성',
    targetClues: 26,
    description: '끈기 있는 관찰과 체계적인 후보 숫자 소거가 빛을 발하는 상위 단계입니다.',
  },
  {
    level: 10,
    title: '최고수 마스터',
    subtitle: '두뇌 챔피언 코스',
    targetClues: 24,
    description: '최소한의 단서만으로 전체 판을 완성하는 궁극의 두뇌 활동 스테이지입니다.',
  },
];

export function getLevelMeta(level: number): LevelMeta {
  return LEVELS_META.find((l) => l.level === level) ?? LEVELS_META[0];
}
