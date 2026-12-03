/**
 * 시간표 파싱 및 시간 중복 검사 유틸리티
 */

export interface ParsedTimeSlot {
  day: string; // 요일 (월, 화, 수, 목, 금, 토, 일)
  period: string; // 교시 원본 (예: '6', '7-8A', '야1-2A')
  normalizedPeriods: string[]; // 충돌 비교를 위한 정규화된 교시 슬롯 키
}

/**
 * 교시 문자열을 단일 비교 단위(슬롯)들로 확장/정규화
 * 예:
 * - '6' -> ['6']
 * - '7-8A' -> ['7', '8A']
 * - '야1-2A' -> ['야1', '야2A']
 * - '8B...' -> ['8B']
 */
export function normalizePeriodSlots(periodStr: string): string[] {
  const clean = periodStr.replace(/[.]/g, "").trim();
  if (!clean) return [];

  // 범위형태인지 확인 (예: '7-8A', '야1-2A', '1-2', '야2B-3')
  const rangeMatch = clean.match(/^([가-힣]*)([0-9]+[A-Za-z]?)-([가-힣]*)([0-9]+[A-Za-z]?)$/);
  if (rangeMatch) {
    const prefix1 = rangeMatch[1];
    const part1 = rangeMatch[2];
    const prefix2 = rangeMatch[3] || prefix1;
    const part2 = rangeMatch[4];

    // 시작 숫자와 끝 숫자 추출
    const num1 = parseInt(part1.replace(/[^0-9]/g, ""), 10);
    const num2 = parseInt(part2.replace(/[^0-9]/g, ""), 10);

    const slots: string[] = [];
    if (!isNaN(num1) && !isNaN(num2) && num1 <= num2) {
      for (let n = num1; n <= num2; n++) {
        // 첫 시작 부분 서브접미사
        if (n === num1 && part1.match(/[A-Za-z]$/)) {
          slots.push(`${prefix1}${n}${part1.slice(-1).toUpperCase()}`);
        } else if (n === num2 && part2.match(/[A-Za-z]$/)) {
          slots.push(`${prefix2}${n}${part2.slice(-1).toUpperCase()}`);
        } else {
          // 중간 교시이거나 일반 교시인 경우 (A, B 모두 포함)
          slots.push(`${prefix1 || prefix2}${n}`);
        }
      }
      return slots;
    }
  }

  return [clean];
}

/**
 * 시간표 문자열에서 요일과 교시 목록을 파싱
 * 강의실 정보는 무시하며 복수 요일, A/B, 야간 교시 등 지원
 *
 * 예시 형식:
 * - "15-215:수(6)(7)"
 * - "12-108:월(4)(5)(6)"
 * - "12-502:수(7-8A)(8B...)"
 * - "12-108:수(야1-2A)"
 * - "월(1)(2)/수(3)(4)"
 */
export function parseSchedule(scheduleStr?: string | null): ParsedTimeSlot[] {
  if (!scheduleStr) return [];

  const results: ParsedTimeSlot[] = [];

  // 대괄호 제거 및 정돈
  const cleaned = scheduleStr.replace(/[\[\]]/g, " ").trim();
  if (!cleaned) return [];

  // 요일 뒤에 괄호로 묶인 교시들이 연속해서 나오는 패턴 매칭
  // 예: 수(6)(7), 월(4)(5)(6), 수(7-8A)(8B...), 수(야1-2A)
  // 요일: 월, 화, 수, 목, 금, 토, 일
  const dayGroupRegex = /([월화수목금토일])((?:\([^\)]+\))+)/g;

  let match: RegExpExecArray | null;
  while ((match = dayGroupRegex.exec(cleaned)) !== null) {
    const day = match[1];
    const periodsBlock = match[2];

    // 각 괄호 안의 교시 추출 (예: (6), (7), (7-8A), (8B...))
    const periodRegex = /\(([^)]+)\)/g;
    let periodMatch: RegExpExecArray | null;

    while ((periodMatch = periodRegex.exec(periodsBlock)) !== null) {
      const rawPeriod = periodMatch[1].trim();
      const normalizedSlots = normalizePeriodSlots(rawPeriod);

      results.push({
        day,
        period: rawPeriod,
        normalizedPeriods: normalizedSlots.map((slot) => `${day}_${slot}`),
      });
    }
  }

  return results;
}

/**
 * 두 시간표 슬롯 간의 겹침 여부 및 겹치는 시간 설명 반환
 */
export function findScheduleConflict(
  scheduleA?: string | null,
  scheduleB?: string | null
): { hasConflict: boolean; conflictDescription?: string } {
  const slotsA = parseSchedule(scheduleA);
  const slotsB = parseSchedule(scheduleB);

  if (slotsA.length === 0 || slotsB.length === 0) {
    return { hasConflict: false };
  }

  for (const a of slotsA) {
    for (const b of slotsB) {
      if (a.day !== b.day) continue;

      // 두 슬롯의 정규화된 키 비교
      for (const keyA of a.normalizedPeriods) {
        for (const keyB of b.normalizedPeriods) {
          // 완전 일치하거나 서브블록(예: 수_8과 수_8A, 또는 동일 교시)이 겹치는 경우
          const baseKeyA = keyA.replace(/[A-Za-z]$/, "");
          const baseKeyB = keyB.replace(/[A-Za-z]$/, "");

          if (keyA === keyB || baseKeyA === baseKeyB) {
            return {
              hasConflict: true,
              conflictDescription: `${a.day} ${a.period}교시`,
            };
          }
        }
      }
    }
  }

  return { hasConflict: false };
}

/**
 * 간단한 단위 테스트 함수 (요청된 예시 문자열 검증)
 */
export function runScheduleTests() {
  const testCases = [
    {
      input: "15-215:수(6)(7)",
      expectedDay: "수",
      expectedCount: 2,
    },
    {
      input: "12-108:월(4)(5)(6)",
      expectedDay: "월",
      expectedCount: 3,
    },
    {
      input: "12-502:수(7-8A)(8B...)",
      expectedDay: "수",
      expectedCount: 2,
    },
    {
      input: "12-108:수(야1-2A)",
      expectedDay: "수",
      expectedCount: 1,
    },
  ];

  const results = testCases.map((tc) => {
    const parsed = parseSchedule(tc.input);
    const pass =
      parsed.length === tc.expectedCount &&
      parsed.every((p) => p.day === tc.expectedDay);
    return {
      input: tc.input,
      parsed,
      pass,
    };
  });

  return results;
}
