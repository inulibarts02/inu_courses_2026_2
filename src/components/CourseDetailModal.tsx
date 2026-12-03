"use client";

import React, { useEffect } from "react";
import { Course } from "@/types/course";
import { X, ShoppingCart, Check } from "lucide-react";
import { useCart } from "@/context/CartContext";

interface CourseDetailModalProps {
  course: Course | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function CourseDetailModal({
  course,
  isOpen,
  onClose,
}: CourseDetailModalProps) {
  const { isInCart, isOrdered, addToCart, removeFromCart } = useCart();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !course) return null;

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

  // '이수구분'부터 '원어강의'까지의 필드 리스트 정의
  const fields: { label: string; value: string | number | undefined }[] = [
    { label: "이수구분", value: course.이수구분 },
    { label: "이수영역", value: course.이수영역 || "-" },
    { label: "학수번호", value: course.학수번호 },
    { label: "교과목명", value: course.교과목명 },
    { label: "교과목명(영문)", value: course["교과목명(영문)"] || "-" },
    { label: "담당교수", value: course.담당교수 ? `${course.담당교수} 교수` : "미정" },
    { label: "강의실", value: course.강의실 || "-" },
    { label: "시간표(교시)", value: course["시간표(교시)"] || "-" },
    { label: "시간표(시간)", value: course["시간표(시간)"] || "-" },
    { label: "교시유형", value: course.교시유형 || "-" },
    { 
      label: "수강가격", 
      value: course.수강가격 != null ? `${course.수강가격.toLocaleString()}원` : "0원" 
    },
    { 
      label: "단가", 
      value: course.단가 != null ? `${course.단가.toLocaleString()}원` : "-" 
    },
    { label: "학점", value: `${course.학점}학점` },
    { label: "시수", value: course.시수 != null ? `${course.시수}시간` : "-" },
    { label: "이론", value: course.이론 != null ? `${course.이론}시간` : "-" },
    { label: "실습", value: course.실습 != null ? `${course.실습}시간` : "-" },
    { label: "정원", value: `${course.정원}명` },
    { label: "수업구분", value: course.수업구분 || "-" },
    { label: "수업유형", value: course.수업유형 || "-" },
    { label: "성적평가", value: course.성적평가 || "-" },
    { label: "원어강의", value: course.원어강의 || "N" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 상단 헤더 */}
        <div className="flex items-start justify-between p-6 border-b border-zinc-100 bg-zinc-50/50">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-md bg-zinc-900 text-white text-[11px] font-semibold">
                {course.이수구분}
              </span>
              {course.이수영역 && (
                <span className="px-2.5 py-0.5 rounded-md bg-zinc-200 text-zinc-700 text-[11px] font-medium">
                  {course.이수영역}
                </span>
              )}
              <span className="text-xs font-mono text-zinc-500">
                #{course.학수번호}
              </span>
            </div>
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight">
              {course.교과목명}
            </h2>
            {course["교과목명(영문)"] && (
              <p className="text-xs text-zinc-600 font-mono mt-0.5">
                {course["교과목명(영문)"]}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 (테이블 형식 상세 스펙) */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* 주요 요약 카드 */}
          <div className="grid grid-cols-3 gap-3 p-3.5 bg-zinc-50 rounded-xl border border-zinc-200/80 text-center">
            <div>
              <span className="text-[11px] text-zinc-600 font-medium block">수강가격</span>
              <span className="text-base font-bold text-zinc-900">
                {course.수강가격 != null ? `${course.수강가격.toLocaleString()}원` : "0원"}
              </span>
            </div>
            <div className="border-x border-zinc-200">
              <span className="text-[11px] text-zinc-600 font-medium block">학점 / 정원</span>
              <span className="text-base font-bold text-zinc-900">
                {course.학점}학점 / {course.정원}명
              </span>
            </div>
            <div>
              <span className="text-[11px] text-zinc-600 font-medium block">성적평가</span>
              <span className="text-base font-bold text-zinc-900">
                {course.성적평가 || "상대평가"}
              </span>
            </div>
          </div>

          {/* 전체 상세 필드 그리드 */}
          <div className="border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-100 text-xs">
            {fields.map((field) => (
              <div
                key={field.label}
                className="grid grid-cols-3 hover:bg-zinc-50/70 transition-colors"
              >
                <div className="px-4 py-2.5 bg-zinc-50/80 font-medium text-zinc-700 flex items-center border-r border-zinc-100">
                  {field.label}
                </div>
                <div className="col-span-2 px-4 py-2.5 text-zinc-900 font-normal break-words flex items-center">
                  {field.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 모달 하단 버튼 액션: 장바구니 담기 / 담기 완료 / 비활성 신청 완료 & 닫기 */}
        <div className="p-4 border-t border-zinc-100 bg-zinc-50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCartClick}
            disabled={alreadyOrdered}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all shadow-sm ${
              alreadyOrdered
                ? "bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed opacity-80"
                : inCart
                ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-300 cursor-pointer"
                : "bg-zinc-900 hover:bg-zinc-800 text-white cursor-pointer"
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

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 rounded-xl text-xs font-semibold tracking-tight transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
