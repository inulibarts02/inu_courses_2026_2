import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import CourseSearchBar from "@/components/CourseSearchBar";
import CourseCard from "@/components/CourseCard";
import LoginButton from "@/components/LoginButton";
import CartButton from "@/components/CartButton";
import OrderHistoryButton from "@/components/OrderHistoryButton";
import AdminHeaderButton from "@/components/AdminHeaderButton";
import UniversityHeaderBanner from "@/components/UniversityHeaderBanner";
import { getCoursesByCategoryOrArea } from "@/lib/courses";
import { ChevronLeft, ChevronRight, ArrowLeft, Search, RotateCcw } from "lucide-react";

interface PageProps {
  searchParams: Promise<{
    category?: string;
    area?: string;
    queryType?: "course" | "professor";
    keyword?: string;
    page?: string;
  }>;
}

export default async function CoursesListPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const category = params.category || "";
  const area = params.area || "";
  const queryType = params.queryType || "course";
  const keyword = params.keyword || "";
  const currentPage = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const pageSize = 24; // 4개씩 6줄 = 24개

  const { courses, totalCount, totalPages } = await getCoursesByCategoryOrArea({
    category: category || undefined,
    area: area || undefined,
    queryType,
    keyword: keyword || undefined,
    page: currentPage,
    pageSize,
  });

  // 검색/필터 타이틀 생성
  let displayTitle = "전체 교과목";
  if (keyword) {
    displayTitle = `"${keyword}" 검색 결과 (${queryType === "professor" ? "교수명" : "교과목명"})`;
  } else if (area) {
    displayTitle = `${category ? category + " > " : ""}${area}`;
  } else if (category) {
    displayTitle = category;
  }

  // 페이지 이동 URL 빌더
  const createPageUrl = (pageNumber: number) => {
    const search = new URLSearchParams();
    if (category) search.set("category", category);
    if (area) search.set("area", area);
    if (queryType) search.set("queryType", queryType);
    if (keyword) search.set("keyword", keyword);
    search.set("page", pageNumber.toString());
    return `/courses?${search.toString()}`;
  };

  // 페이지 번호 리스트 계산
  const getPageNumbers = () => {
    const delta = 2;
    const range: number[] = [];
    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }
    if (currentPage - delta > 2) range.unshift(-1);
    if (currentPage + delta < totalPages - 1) range.push(-2);
    range.unshift(1);
    if (totalPages > 1) range.push(totalPages);
    return range;
  };

  return (
    <div className="flex min-h-screen bg-[#f4f5f7] text-zinc-900">
      {/* 좌측 사이드바 */}
      <Sidebar selectedCategory={category} selectedArea={area} />

      {/* 우측 메인 영역 */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        {/* 상단 주문내역 / 장바구니 / 로그인 바 */}
        <div className="flex items-center justify-between mb-4">
          <UniversityHeaderBanner />
          {/* 오른쪽 상단 주문내역 & 장바구니 & 로그인/프로필 */}
          <div className="flex items-center gap-2">
            <AdminHeaderButton />
            <OrderHistoryButton />
            <CartButton />
            <LoginButton />
          </div>
        </div>

        {/* 상단 검색 영역 (이수구분, 이수영역, 검색옵션 연동) */}
        <CourseSearchBar
          initialCategory={category}
          initialArea={area}
          initialQueryType={queryType}
          initialKeyword={keyword}
        />

        {/* 상단 내비게이션 & 타이틀 정보 */}
        <div className="mb-6 pb-4 border-b border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900 bg-white border border-zinc-200 px-2.5 py-1 rounded-lg transition-colors shadow-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>메인으로</span>
              </Link>
              {category && (
                <>
                  <span className="text-xs text-zinc-400">/</span>
                  <span className="text-xs font-medium text-zinc-600">
                    {category}
                  </span>
                </>
              )}
              {area && (
                <>
                  <span className="text-xs text-zinc-400">/</span>
                  <span className="text-xs font-semibold text-zinc-900">
                    {area}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2.5 flex-wrap">
              <span>{displayTitle}</span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-zinc-900 text-white font-mono">
                총 {totalCount.toLocaleString()}개 강좌
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {(keyword || category || area) && (
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
                <span>필터 초기화</span>
              </Link>
            )}
            <div className="text-xs text-zinc-500 font-medium bg-white px-3 py-1.5 rounded-xl border border-zinc-200 shrink-0">
              4열 × 6행 (페이지 당 24개)
            </div>
          </div>
        </div>

        {/* 교과목 카드 그리드: 4개씩 6줄 = 24개 */}
        {courses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {courses.map((course) => (
              <CourseCard key={course.순번} course={course} />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center bg-white rounded-2xl border border-zinc-200 mb-10">
            <Search className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-zinc-700">검색 조건에 맞는 교과목이 없습니다.</p>
            <p className="text-xs text-zinc-400 mt-1">다른 검색어나 카테고리 옵션을 선택해 보세요.</p>
          </div>
        )}

        {/* 하단 페이지네이션 컨트롤 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 py-6">
            {/* 이전 페이지 버튼 */}
            <Link
              href={createPageUrl(Math.max(1, currentPage - 1))}
              className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1 transition-all ${
                currentPage === 1
                  ? "pointer-events-none opacity-40 bg-zinc-100 border-zinc-200 text-zinc-400"
                  : "bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-700 shadow-xs"
              }`}
              aria-disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">이전</span>
            </Link>

            {/* 페이지 번호 목록 */}
            <div className="flex items-center gap-1 mx-2">
              {getPageNumbers().map((num, idx) => {
                if (num < 0) {
                  return (
                    <span
                      key={`dots-${idx}`}
                      className="px-2 text-zinc-400 text-xs select-none"
                    >
                      ...
                    </span>
                  );
                }

                const isActive = num === currentPage;
                return (
                  <Link
                    key={num}
                    href={createPageUrl(num)}
                    className={`min-w-[36px] h-9 flex items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-zinc-900 text-white shadow-sm"
                        : "bg-white text-zinc-700 hover:bg-zinc-100 border border-zinc-200 shadow-xs"
                    }`}
                  >
                    {num}
                  </Link>
                );
              })}
            </div>

            {/* 다음 페이지 버튼 */}
            <Link
              href={createPageUrl(Math.min(totalPages, currentPage + 1))}
              className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1 transition-all ${
                currentPage === totalPages
                  ? "pointer-events-none opacity-40 bg-zinc-100 border-zinc-200 text-zinc-400"
                  : "bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-700 shadow-xs"
              }`}
              aria-disabled={currentPage === totalPages}
            >
              <span className="hidden sm:inline">다음</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
