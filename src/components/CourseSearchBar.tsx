"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ChevronDown, User, BookOpen } from "lucide-react";
import { COURSE_MENU_DATA } from "@/constants/courseCategories";

interface CourseSearchBarProps {
  initialCategory?: string;
  initialArea?: string;
  initialQueryType?: "course" | "professor";
  initialKeyword?: string;
}

function CourseSearchBarInner({
  initialCategory = "all",
  initialArea = "all",
  initialQueryType = "course",
  initialKeyword = "",
}: CourseSearchBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory || searchParams?.get("category") || "all"
  );
  const [selectedArea, setSelectedArea] = useState<string>(
    initialArea || searchParams?.get("area") || "all"
  );
  const [queryType, setQueryType] = useState<"course" | "professor">(
    (searchParams?.get("queryType") as "course" | "professor") || initialQueryType || "course"
  );
  const [searchTerm, setSearchTerm] = useState<string>(
    initialKeyword || searchParams?.get("keyword") || ""
  );

  useEffect(() => {
    setSelectedCategory(searchParams?.get("category") || initialCategory || "all");
    setSelectedArea(searchParams?.get("area") || initialArea || "all");
    setQueryType((searchParams?.get("queryType") as "course" | "professor") || initialQueryType || "course");
    setSearchTerm(searchParams?.get("keyword") || initialKeyword || "");
  }, [searchParams, initialCategory, initialArea, initialQueryType, initialKeyword]);

  // 선택된 이수구분에 해당하는 이수영역 옵션 필터링
  const currentCategoryData = COURSE_MENU_DATA.find(
    (item) => item.category === selectedCategory
  );
  const availableAreas = currentCategoryData ? currentCategoryData.areas : [];

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(e.target.value);
    setSelectedArea("all");
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== "all") {
      params.set("category", selectedCategory);
    }
    if (selectedArea && selectedArea !== "all") {
      params.set("area", selectedArea);
    }
    if (queryType) {
      params.set("queryType", queryType);
    }
    if (searchTerm.trim()) {
      params.set("keyword", searchTerm.trim());
    }
    params.set("page", "1");

    router.push(`/courses?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className="w-full bg-white rounded-2xl border border-zinc-200/80 p-4 shadow-sm mb-8"
    >
      <div className="flex flex-col md:flex-row items-center gap-2.5">
        {/* 이수구분 셀렉트 */}
        <div className="relative w-full md:w-40 shrink-0">
          <select
            value={selectedCategory}
            onChange={handleCategoryChange}
            className="w-full appearance-none bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-800 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all cursor-pointer"
          >
            <option value="all">이수구분 전체</option>
            {COURSE_MENU_DATA.map((item) => (
              <option key={item.id} value={item.category}>
                {item.category}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 이수영역 셀렉트 */}
        <div className="relative w-full md:w-48 shrink-0">
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            disabled={selectedCategory === "all"}
            className="w-full appearance-none bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-800 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <option value="all">
              {selectedCategory === "all" ? "이수영역 선택 (구분 필요)" : "이수영역 전체"}
            </option>
            {availableAreas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 검색 대상 구분: 교과목명 vs 교수명 */}
        <div className="relative w-full md:w-32 shrink-0">
          <select
            value={queryType}
            onChange={(e) => setQueryType(e.target.value as "course" | "professor")}
            className="w-full appearance-none bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-800 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all cursor-pointer"
          >
            <option value="course">교과목명</option>
            <option value="professor">담당교수명</option>
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* 검색 입력창 */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              queryType === "professor"
                ? "교수명을 입력하세요 (예: 윤영규, 김...)"
                : "교과목명을 입력하세요 (예: 미학의이해, 코딩...)"
            }
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all"
          />
        </div>

        {/* 검색 실행 버튼 */}
        <button
          type="submit"
          className="w-full md:w-auto px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold tracking-tight transition-colors shrink-0 shadow-sm cursor-pointer"
        >
          검색
        </button>
      </div>
    </form>
  );
}

export default function CourseSearchBar(props: CourseSearchBarProps) {
  return (
    <Suspense
      fallback={
        <div className="mb-6 h-[56px] w-full rounded-2xl bg-white border border-zinc-200/80 animate-pulse" />
      }
    >
      <CourseSearchBarInner {...props} />
    </Suspense>
  );
}
