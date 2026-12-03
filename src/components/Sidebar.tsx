"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Menu,
  GraduationCap,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import { COURSE_MENU_DATA } from "@/constants/courseCategories";
import AdminPasswordModal from "@/components/AdminPasswordModal";

interface SidebarProps {
  selectedCategory?: string;
  selectedArea?: string;
  onSelect?: (category: string, area: string) => void;
}

export default function Sidebar({
  selectedCategory,
  selectedArea,
  onSelect,
}: SidebarProps) {
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    basic: true,
    core: true,
    advanced: true,
  });
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  const toggleCategory = (id: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <aside className="w-64 min-w-[256px] min-h-screen flex flex-col bg-[#141416] text-[#eaeaea] border-r border-[#242428] select-none p-3 font-sans">
      {/* 상단 헤더 */}
      <Link
        href="/"
        className="flex items-center justify-between px-3 py-3 mb-2 rounded-xl bg-[#1c1c20] border border-[#2a2a30] hover:bg-[#232328] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <GraduationCap className="w-5 h-5 text-zinc-100" />
          <span className="font-semibold text-sm tracking-tight text-white">INU 수강신청</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="p-1.5 text-zinc-400 hover:text-white rounded-lg">
            <Menu className="w-4 h-4" />
          </span>
        </div>
      </Link>

      {/* 서브 타이틀 */}
      <div className="px-3 py-2 flex items-center justify-between text-xs text-zinc-400">
        <span className="font-medium text-zinc-300">교과과정 분류</span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#222228] text-zinc-400 border border-[#2e2e36]">
          2026학년도
        </span>
      </div>

      {/* 메뉴 리스트 영역 */}
      <div className="space-y-2 py-1 flex-1 overflow-y-auto">
        {COURSE_MENU_DATA.map((item) => {
          const isOpen = !!openCategories[item.id];
          const hasSelectedChild =
            selectedCategory === item.category &&
            (item.areas.some((a) => a === selectedArea) || !selectedArea);

          return (
            <div
              key={item.id}
              className="rounded-xl bg-[#1a1a1e] border border-[#26262c] overflow-hidden transition-all duration-200"
            >
              {/* 상위 메뉴 헤더 (이수구분) */}
              <div
                className={`w-full flex items-center justify-between px-3.5 py-3 transition-colors ${
                  hasSelectedChild
                    ? "bg-[#23232a] text-white"
                    : "hover:bg-[#222228] text-zinc-200"
                }`}
              >
                <Link
                  href={`/courses?category=${encodeURIComponent(item.category)}`}
                  className="flex items-center gap-2.5 flex-1 min-w-0 group/cat"
                  title={`${item.category} 전체 보기`}
                >
                  <BookOpen className={`w-4 h-4 shrink-0 ${hasSelectedChild ? "text-white" : "text-zinc-400"}`} />
                  <span className="text-sm font-medium tracking-tight truncate group-hover/cat:underline underline-offset-2">
                    {item.category}
                  </span>
                  <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#2c2c34] text-zinc-400 shrink-0">
                    {item.areas.length}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => toggleCategory(item.id)}
                  className="p-1 text-zinc-400 hover:text-white rounded transition-colors"
                  title={isOpen ? "접기" : "펼치기"}
                >
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 transition-transform duration-200" />
                  ) : (
                    <ChevronRight className="w-4 h-4 transition-transform duration-200" />
                  )}
                </button>
              </div>

              {/* 하위 메뉴 리스트 (이수영역) */}
              {isOpen && (
                <div className="px-2 pb-2.5 pt-1 space-y-1 bg-[#16161a]/60 border-t border-[#232328]">
                  {item.areas.map((area) => {
                    const isSelected =
                      selectedCategory === item.category &&
                      selectedArea === area;

                    return (
                      <Link
                        key={area}
                        href={`/courses?category=${encodeURIComponent(item.category)}&area=${encodeURIComponent(area)}`}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-all text-left ${
                          isSelected
                            ? "bg-white text-black font-semibold shadow-sm"
                            : "text-zinc-300 hover:text-white hover:bg-[#25252c]"
                        }`}
                      >
                        <span className="truncate">{area}</span>
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-black shrink-0 ml-1.5" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 맨 하단 관리자 메뉴 버튼 (작고 흐릿하게 배치) */}
      <div className="pt-2 mt-auto border-t border-[#202026]">
        <button
          type="button"
          onClick={() => setIsAdminModalOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium text-zinc-500 opacity-40 hover:opacity-100 hover:text-zinc-300 hover:bg-[#1c1c22] rounded-lg transition-all cursor-pointer"
        >
          <ShieldCheck className="w-3 h-3" />
          <span>관리자</span>
        </button>
      </div>

      {/* 관리자 비밀번호 입력 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </aside>
  );
}
