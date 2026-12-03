"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Calendar,
} from "lucide-react";
import { Course } from "@/types/course";
import CourseDetailModal from "./CourseDetailModal";
import { createClient } from "@/lib/supabase/client";

export interface OrderItemSnapshot {
  id: string;
  order_id: string;
  course_id: number;
  이수구분: string;
  이수영역: string;
  교과목명: string;
  담당교수: string;
  학점: number;
  시간표: string;
  수강가격: number;
}

export interface OrderWithItems {
  id: string;
  order_no: string;
  order_name?: string | null;
  user_id: string;
  total_count: number;
  total_credits: number;
  total_price: number;
  status: "pending" | "completed" | "paid" | "failed" | "cancelled" | string;
  payment_key?: string | null;
  payment_method?: string | null;
  approved_at?: string | null;
  created_at: string;
  cancelled_at?: string | null;
  order_items: OrderItemSnapshot[];
}

interface OrderDetailModalProps {
  order: OrderWithItems | null;
  isOpen: boolean;
  onClose: () => void;
  onCancelOrder?: (orderId: string) => Promise<boolean>;
}

export default function OrderDetailModal({
  order,
  isOpen,
  onClose,
  onCancelOrder,
}: OrderDetailModalProps) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isCourseDetailOpen, setIsCourseDetailOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoadingCourse, setIsLoadingCourse] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isCourseDetailOpen) {
          setIsCourseDetailOpen(false);
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isCourseDetailOpen, onClose]);

  if (!isOpen || !order) return null;

  const isCompleted = order.status === "completed" || order.status === "paid";
  const isCancelled = order.status === "cancelled";
  const isFailed = order.status === "failed";
  const isPending = order.status === "pending";

  const dateFormatted = new Date(order.created_at).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  const approvedDateFormatted = order.approved_at
    ? new Date(order.approved_at).toLocaleString("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const cancelledDateFormatted = order.cancelled_at
    ? new Date(order.cancelled_at).toLocaleString("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  // 과목명 클릭 시 courses 테이블에서 해당 과목 정보를 가져와 CourseDetailModal 열기
  const handleCourseClick = async (courseId: number) => {
    setIsLoadingCourse(true);
    try {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("순번", courseId)
        .single();

      if (data && !error) {
        setSelectedCourse(data as Course);
        setIsCourseDetailOpen(true);
      } else {
        // courses 테이블에서 삭제되었거나 찾지 못할 경우 기본 스냅샷 정보로 대체
        const item = order.order_items.find((i) => i.course_id === courseId);
        if (item) {
          setSelectedCourse({
            순번: item.course_id,
            이수구분: item.이수구분,
            이수영역: item.이수영역,
            교과목명: item.교과목명,
            담당교수: item.담당교수,
            학점: item.학점,
            수강가격: item.수강가격,
            "시간표(교시)": item.시간표,
          } as Course);
          setIsCourseDetailOpen(true);
        }
      }
    } catch (err) {
      console.error("Failed to load course details:", err);
    } finally {
      setIsLoadingCourse(false);
    }
  };

  // 주문 취소 처리
  const handleCancelClick = async () => {
    if (!onCancelOrder || isCancelling) return;
    const confirmed = window.confirm(
      `주문 [${order.order_no}]을(를) 취소하시겠습니까?\n취소 후에는 복구할 수 없습니다.`
    );
    if (!confirmed) return;

    setIsCancelling(true);
    try {
      const ok = await onCancelOrder(order.id);
      if (ok) {
        // 성공 시 상태가 갱신되어 리렌더링됨
      }
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
        <div
          className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 상단 모달 헤더 */}
          <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold text-zinc-500">
                  {order.order_no}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                    isCompleted
                      ? "bg-amber-100 text-amber-800"
                      : isCancelled
                      ? "bg-zinc-200 text-zinc-600"
                      : isFailed
                      ? "bg-red-100 text-red-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-amber-600" />
                      <span>결제완료</span>
                    </>
                  ) : isCancelled ? (
                    <>
                      <XCircle className="w-3 h-3 text-zinc-500" />
                      <span>취소</span>
                    </>
                  ) : isFailed ? (
                    <>
                      <AlertTriangle className="w-3 h-3 text-red-500" />
                      <span>결제실패</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3 text-blue-500" />
                      <span>결제대기</span>
                    </>
                  )}
                </span>
              </div>
              <h2 className="text-lg font-bold text-zinc-900 tracking-tight">
                수강신청 주문 상세내역
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
              title="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 본문 콘텐츠 (스크롤 가능) */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* 기본 주문 메타 정보 박스 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-50 p-4 rounded-2xl border border-zinc-100 text-xs">
              <div>
                <span className="text-zinc-400 block mb-0.5">주문일시</span>
                <span className="font-semibold text-zinc-800">{dateFormatted}</span>
              </div>
              <div>
                <span className="text-zinc-400 block mb-0.5">상태</span>
                <span
                  className={`font-bold ${
                    isCompleted
                      ? "text-amber-600"
                      : isCancelled
                      ? "text-zinc-600"
                      : isFailed
                      ? "text-red-600"
                      : "text-blue-600"
                  }`}
                >
                  {isCompleted
                    ? "결제완료"
                    : isCancelled
                    ? "주문취소"
                    : isFailed
                    ? "결제실패"
                    : "결제대기"}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block mb-0.5">결제수단</span>
                <span className="font-semibold text-zinc-800">
                  {order.payment_method || "신용카드"}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block mb-0.5">
                  {approvedDateFormatted
                    ? "결제일시"
                    : isCancelled && cancelledDateFormatted
                    ? "취소일시"
                    : "총 결제금액"}
                </span>
                <span className="font-bold font-mono text-zinc-800">
                  {approvedDateFormatted
                    ? approvedDateFormatted
                    : isCancelled && cancelledDateFormatted
                    ? cancelledDateFormatted
                    : `${order.total_price.toLocaleString()}원`}
                </span>
              </div>
            </div>

            {/* 과목 표 (Table) 영역 */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                  신청 교과목 목록 ({order.order_items?.length || 0})
                </h3>
                <span className="text-[11px] text-zinc-400">
                  * 과목명을 클릭하면 상세 정보를 확인할 수 있습니다.
                </span>
              </div>

              <div className="border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-zinc-700">
                    <thead className="bg-zinc-50/80 border-b border-zinc-200 text-[11px] font-bold text-zinc-500 uppercase">
                      <tr>
                        <th className="py-3 px-3.5">이수영역</th>
                        <th className="py-3 px-3.5">교과목명</th>
                        <th className="py-3 px-3.5">담당교수</th>
                        <th className="py-3 px-3.5 text-center">학점</th>
                        <th className="py-3 px-3.5">시간표</th>
                        <th className="py-3 px-3.5 text-right">수강가격</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 bg-white">
                      {order.order_items?.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-zinc-50/60 transition-colors"
                        >
                          <td className="py-3 px-3.5 font-medium text-zinc-500 whitespace-nowrap">
                            {item.이수영역 || item.이수구분}
                          </td>
                          <td className="py-3 px-3.5 font-bold text-zinc-900">
                            <button
                              type="button"
                              onClick={() => handleCourseClick(item.course_id)}
                              className="text-left text-zinc-900 hover:text-amber-600 hover:underline transition-colors cursor-pointer tracking-tight"
                              title="과목 상세 정보 보기"
                            >
                              {item.교과목명}
                            </button>
                          </td>
                          <td className="py-3 px-3.5 text-zinc-600 whitespace-nowrap">
                            {item.담당교수 ? `${item.담당교수} 교수` : "미정"}
                          </td>
                          <td className="py-3 px-3.5 text-center font-semibold text-zinc-800 whitespace-nowrap">
                            {item.학점}학점
                          </td>
                          <td className="py-3 px-3.5 text-zinc-500 whitespace-nowrap max-w-[180px] truncate" title={item.시간표}>
                            {item.시간표 || "-"}
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono font-bold text-zinc-900 whitespace-nowrap">
                            {item.수강가격.toLocaleString()}원
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 하단 합계 요약 바 */}
                <div className="bg-zinc-50 p-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-4 text-zinc-600">
                    <div>
                      <span>총 과목 수: </span>
                      <strong className="font-bold text-zinc-900 font-mono">
                        {order.total_count}과목
                      </strong>
                    </div>
                    <span className="text-zinc-300">|</span>
                    <div>
                      <span>총 학점: </span>
                      <strong className="font-bold text-zinc-900 font-mono">
                        {order.total_credits}학점
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-700">총 수강가격:</span>
                    <span className="text-base font-bold text-amber-600 font-mono">
                      {order.total_price.toLocaleString()}원
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 하단 푸터 (취소 버튼 및 닫기 버튼) */}
          <div className="p-4 border-t border-zinc-100 bg-zinc-50/70 flex items-center justify-between">
            <div>
              {/* completed 또는 paid 상태 주문에만 '주문 취소' 버튼 노출 */}
              {isCompleted && onCancelOrder && (
                <button
                  type="button"
                  onClick={handleCancelClick}
                  disabled={isCancelling}
                  className="inline-flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                >
                  {isCancelling ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>취소 처리 중...</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>주문 취소</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-6 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      </div>

      {/* 과목명 클릭 시 기존 교과목 '자세히' 팝업 오픈 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isCourseDetailOpen}
        onClose={() => setIsCourseDetailOpen(false)}
      />
    </>
  );
}
