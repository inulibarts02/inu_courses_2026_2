import React from "react";
import { GraduationCap, Sparkles } from "lucide-react";

export default function UniversityHeaderBanner() {
  return (
    <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-white/90 backdrop-blur-md border border-zinc-200/80 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:border-amber-400/50 hover:shadow-md transition-all duration-200 select-none group">
      {/* 엠블럼 / 아이콘 뱃지 */}
      <div className="w-6 h-6 rounded-xl bg-zinc-950 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-200 shrink-0">
        <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
      </div>

      {/* 텍스트 정보 */}
      <div className="flex items-center gap-1.5 text-xs">
        <span className="font-bold text-zinc-900 tracking-tight">
          인천대학교
        </span>
        <span className="w-1 h-1 rounded-full bg-zinc-300" />
        <span className="font-semibold text-amber-600 font-mono bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200/60 text-[11px]">
          2026학년도
        </span>
        <span className="text-zinc-600 font-medium hidden xs:inline">
          교과과정 수강신청
        </span>
        <span className="text-zinc-600 font-medium xs:hidden">
          수강신청
        </span>
      </div>

      {/* 활성 라이브 표시 펄스 점 */}
      <span className="relative flex h-2 w-2 ml-0.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
      </span>
    </div>
  );
}
