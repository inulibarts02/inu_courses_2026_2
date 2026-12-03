export interface CourseCategoryMenu {
  id: string;
  category: string;
  areas: string[];
}

/**
 * courses 테이블의 '이수구분' (상위메뉴) 및 '이수영역' (하위메뉴) 고정 데이터
 * 매번 DB를 조회하지 않고 정적 상수로 유지하여 성능을 최적화합니다.
 */
export const COURSE_MENU_DATA: CourseCategoryMenu[] = [
  {
    id: "basic",
    category: "기초교양",
    areas: [
      "학문의기초"
    ]
  },
  {
    id: "core",
    category: "핵심교양",
    areas: [
      "(핵심)INU세미나",
      "(핵심)과학기술",
      "(핵심)사회",
      "(핵심)예술체육",
      "(핵심)외국어",
      "(핵심)인문"
    ]
  },
  {
    id: "advanced",
    category: "심화교양",
    areas: [
      "과학기술",
      "사회",
      "예술체육",
      "외국어",
      "인문"
    ]
  }
];
