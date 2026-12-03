"use client";

import React, { useState } from "react";
import { Course } from "@/types/course";
import { ShoppingCart, ExternalLink, Clock, Check } from "lucide-react";
import CourseDetailModal from "./CourseDetailModal";
import { useCart } from "@/context/CartContext";

interface CourseCardProps {
  course: Course;
}

export default function CourseCard({ course }: CourseCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isInCart, isOrdered, addToCart, removeFromCart } = useCart();

  const inCart = isInCart(course.순번);
  const alreadyOrdered = isOrdered(course.순번);

  const handleCartClick = () => {
    if (alreadyOrdered) return;
    if (inCart) {
      removeFromCart(course.순번, course.교과목명);
    } else {
      addToCart(course);
    }
  };

  // 시간표 표기 정리
  const schedule =
    course["시간표(교시)"] ||
    course["시간표(시간)"] ||
    "시간표 정보 없음";

  const priceText =
    course.수강가격 != null
      ? `${course.수강가격.toLocaleString()}원`
      : "0원";

  return (
    <>
      <div className="bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
        <div>
          {/* 상단 라벨 및 '자세히' 버튼 */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-zinc-500 tracking-wide truncate">
              {course.이수영역 || course.이수구분}
            </span>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1 text-[11px] font-medium text-zinc-600 hover:text-zinc-900 px-2 py-1 rounded-md hover:bg-zinc-100 transition-colors shrink-0 cursor-pointer"
            >
              <span>자세히</span>
              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-800" />
            </button>
          </div>

          {/* 볼드 교과목명 */}
          <h3
            className="text-lg font-bold text-zinc-900 tracking-tight leading-snug line-clamp-1 mb-2"
            title={course.교과목명}
          >
            {course.교과목명}
          </h3>

          {/* 상태/구분 뱃지 & 담당교수 */}
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-50 border border-zinc-200 text-[11px] font-medium text-zinc-700">
              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
              <span>{course.담당교수 || "담당교수 미정"} 교수</span>
            </span>

            {/* 수강가격 태그 */}
            <span className="text-xs font-bold text-zinc-900 bg-zinc-100 px-2.5 py-1 rounded-md border border-zinc-200/70">
              {priceText}
            </span>
          </div>

          {/* 테이블 메타 카드 (design_ref2 인셋 박스) */}
          <div className="bg-zinc-50/80 rounded-xl p-3 border border-zinc-100 text-xs text-zinc-600 space-y-2 mb-4">
            <div className="flex justify-between items-center">
              <span className="text-zinc-600 font-medium">학점 / 정원</span>
              <span className="font-semibold text-zinc-800">
                {course.학점}학점 / {course.정원}명
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-zinc-600 font-medium">성적평가</span>
              <span className="font-medium text-zinc-800">
                {course.성적평가 || "상대평가"}
              </span>
            </div>

            <div className="pt-2 border-t border-zinc-200/70 flex justify-between items-center text-[11px]">
              <span className="text-zinc-600 font-medium flex items-center gap-1">
                <Clock className="w-3 h-3 text-zinc-500" />
                시간표
              </span>
              <span className="font-medium text-zinc-800 truncate max-w-[140px]" title={schedule}>
                {schedule}
              </span>
            </div>
          </div>
        </div>

        {/* 카드 하단 '장바구니 담기' / '담기 완료 ✓' / 비활성 '신청 완료' 버튼 */}
        <button
          type="button"
          onClick={handleCartClick}
          disabled={alreadyOrdered}
          className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold tracking-tight transition-all shadow-sm ${
            alreadyOrdered
              ? "bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed opacity-80"
              : inCart
              ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-300 active:scale-[0.99] cursor-pointer"
              : "bg-zinc-900 hover:bg-zinc-800 text-white active:scale-[0.99] cursor-pointer"
          }`}
        >
          {alreadyOrdered ? (
            <>
              <Check className="w-3.5 h-3.5 text-zinc-400" />
              <span>신청 완료</span>
            </>
          ) : inCart ? (
            <>
              <Check className="w-3.5 h-3.5 text-zinc-600" />
              <span>담기 완료 ✓</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5 text-zinc-300" />
              <span>장바구니 담기</span>
            </>
          )}
        </button>
      </div>

      {/* '자세히' 클릭 시 나타나는 상세 팝업 모달 */}
      <CourseDetailModal
        course={course}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
