import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import CourseSearchBar from "@/components/CourseSearchBar";
import CourseCard from "@/components/CourseCard";
import LoginButton from "@/components/LoginButton";
import CartButton from "@/components/CartButton";
import OrderHistoryButton from "@/components/OrderHistoryButton";
import AdminHeaderButton from "@/components/AdminHeaderButton";
import UniversityHeaderBanner from "@/components/UniversityHeaderBanner";
import { getRandomCoursesByCategories } from "@/lib/courses";
import { Sparkles, BookOpen, Bookmark, Plus } from "lucide-react";

export default async function Home() {
  const { basicCourses, coreCourses, advancedCourses } =
    await getRandomCoursesByCategories();

  return (
    <div className="flex min-h-screen bg-[#f4f5f7] text-zinc-900">
      {/* 좌측 사이드바 메뉴 */}
      <Sidebar />

      {/* 우측 메인 대시보드 영역 */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        {/* 상단 검색 영역 및 우측 상단 주문내역 / 장바구니 / 로그인 영역 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <UniversityHeaderBanner />
          <div className="flex items-center justify-end gap-2">
            <AdminHeaderButton />
            <OrderHistoryButton />
            <CartButton />
            <LoginButton />
          </div>
        </div>

        <CourseSearchBar />

        <div className="space-y-12">
          {/* 섹션 1: 기초교양 (4개씩 2줄 = 8개) */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center shadow-sm">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-zinc-900">
                      기초교양
                    </h2>
                    <Link
                      href="/courses?category=기초교양"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-zinc-200/80 hover:bg-zinc-900 hover:text-white text-zinc-700 transition-all text-sm font-semibold shadow-xs"
                      title="기초교양 과목 모두 보기 (4×6 배치)"
                    >
                      <Plus className="w-4 h-4" />
                    </Link>
                  </div>
                  <p className="text-xs text-zinc-500">
                    학문의 기초를 다지는 필수 기본 소양 교과목
                  </p>
                </div>
              </div>
              <Link
                href="/courses?category=기초교양"
                className="text-xs font-semibold px-3 py-1 rounded-full bg-zinc-200/70 hover:bg-zinc-300 text-zinc-700 transition-colors flex items-center gap-1"
              >
                <span>전체 보기</span>
                <span className="text-zinc-500 font-mono text-[11px]">→</span>
              </Link>
            </div>

            {basicCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {basicCourses.map((course) => (
                  <CourseCard key={course.순번} course={course} />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-zinc-400 bg-white rounded-xl border border-zinc-200">
                등록된 기초교양 과목이 없습니다.
              </div>
            )}
          </section>

          {/* 섹션 2: 핵심교양 (4개씩 2줄 = 8개) */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-zinc-900">
                      핵심교양
                    </h2>
                    <Link
                      href="/courses?category=핵심교양"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-zinc-200/80 hover:bg-zinc-900 hover:text-white text-zinc-700 transition-all text-sm font-semibold shadow-xs"
                      title="핵심교양 과목 모두 보기 (4×6 배치)"
                    >
                      <Plus className="w-4 h-4" />
                    </Link>
                  </div>
                  <p className="text-xs text-zinc-500">
                    인문, 사회, 과학기술, 예술체육 등 융합 역량 강화 교과목
                  </p>
                </div>
              </div>
              <Link
                href="/courses?category=핵심교양"
                className="text-xs font-semibold px-3 py-1 rounded-full bg-zinc-200/70 hover:bg-zinc-300 text-zinc-700 transition-colors flex items-center gap-1"
              >
                <span>전체 보기</span>
                <span className="text-zinc-500 font-mono text-[11px]">→</span>
              </Link>
            </div>

            {coreCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {coreCourses.map((course) => (
                  <CourseCard key={course.순번} course={course} />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-zinc-400 bg-white rounded-xl border border-zinc-200">
                등록된 핵심교양 과목이 없습니다.
              </div>
            )}
          </section>

          {/* 섹션 3: 심화교양 (4개씩 2줄 = 8개) */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center shadow-sm">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-zinc-900">
                      심화교양
                    </h2>
                    <Link
                      href="/courses?category=심화교양"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-zinc-200/80 hover:bg-zinc-900 hover:text-white text-zinc-700 transition-all text-sm font-semibold shadow-xs"
                      title="심화교양 과목 모두 보기 (4×6 배치)"
                    >
                      <Plus className="w-4 h-4" />
                    </Link>
                  </div>
                  <p className="text-xs text-zinc-500">
                    분야별 전공 기초 및 심도 있는 탐구를 위한 심화 교양 교과목
                  </p>
                </div>
              </div>
              <Link
                href="/courses?category=심화교양"
                className="text-xs font-semibold px-3 py-1 rounded-full bg-zinc-200/70 hover:bg-zinc-300 text-zinc-700 transition-colors flex items-center gap-1"
              >
                <span>전체 보기</span>
                <span className="text-zinc-500 font-mono text-[11px]">→</span>
              </Link>
            </div>

            {advancedCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {advancedCourses.map((course) => (
                  <CourseCard key={course.순번} course={course} />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-zinc-400 bg-white rounded-xl border border-zinc-200">
                등록된 심화교양 과목이 없습니다.
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
