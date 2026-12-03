import { createAdminClient } from "@/lib/supabase/server";
import { Course } from "@/types/course";

// 배열을 무작위로 섞는 유틸리티
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 메인 대시보드용: 카테고리별 랜덤 8개 추출
 */
export async function getRandomCoursesByCategories() {
  const supabase = createAdminClient();

  const { data, error } = await supabase.from("courses").select("*");

  if (error || !data) {
    console.error("Failed to fetch courses:", error);
    return {
      basicCourses: [] as Course[],
      coreCourses: [] as Course[],
      advancedCourses: [] as Course[],
    };
  }

  const allCourses = data as Course[];

  const basic = allCourses.filter((c) => c.이수구분 === "기초교양");
  const basicCourses = shuffleArray(basic).slice(0, 8);

  const core = allCourses.filter((c) => c.이수구분 === "핵심교양");
  const coreCourses = shuffleArray(core).slice(0, 8);

  const advanced = allCourses.filter((c) => c.이수구분 === "심화교양");
  const advancedCourses = shuffleArray(advanced).slice(0, 8);

  return {
    basicCourses,
    coreCourses,
    advancedCourses,
  };
}

/**
 * 교과목 필터링 및 검색, 페이지네이션 (4개씩 6줄 = 24개)
 * - category: 이수구분 (기초교양, 핵심교양, 심화교양)
 * - area: 이수영역
 * - queryType: 'course' (교과목명) | 'professor' (담당교수)
 * - keyword: 검색어 일부 매칭 (ilike)
 */
export async function getCoursesByCategoryOrArea({
  category,
  area,
  queryType = "course",
  keyword,
  page = 1,
  pageSize = 24,
}: {
  category?: string;
  area?: string;
  queryType?: "course" | "professor";
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  const supabase = createAdminClient();

  let query = supabase.from("courses").select("*", { count: "exact" });

  if (category && category !== "all") {
    query = query.eq("이수구분", category);
  }
  if (area && area !== "all") {
    query = query.eq("이수영역", area);
  }

  // 검색어 부분 일치 필터링
  if (keyword && keyword.trim()) {
    const trimmed = keyword.trim();
    if (queryType === "professor") {
      query = query.ilike("담당교수", `%${trimmed}%`);
    } else {
      query = query.ilike("교과목명", `%${trimmed}%`);
    }
  }

  // 순번 기준 오름차순 정렬
  query = query.order("순번", { ascending: true });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error("Error fetching filtered courses:", error);
    return {
      courses: [] as Course[],
      totalCount: 0,
      totalPages: 0,
      currentPage: page,
    };
  }

  const totalCount = count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  return {
    courses: (data as Course[]) || [],
    totalCount,
    totalPages,
    currentPage: page,
  };
}
