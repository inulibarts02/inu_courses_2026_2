"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  LogOut,
  Layers,
  CreditCard,
  GraduationCap,
  Users,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  Calendar,
  ExternalLink,
  ChevronDown,
  BarChart3,
  ReceiptText,
  AlertTriangle,
  RotateCcw,
  Ban,
  X,
} from "lucide-react";
import { toast } from "sonner";
import OrderDetailModal, { OrderWithItems } from "@/components/OrderDetailModal";

interface AdminKPI {
  totalOrdersCount: number;
  totalRevenue: number;
  totalCredits: number;
  uniqueStudents: number;
}

interface CourseStatItem {
  courseId?: number;
  courseName: string;
  professor: string;
  category: string;
  area: string;
  credits: number;
  price: number;
  capacity: number;
  completedCount: number;
  totalCount: number;
  revenue: number;
  rate: number;
}

interface AdminOrder extends OrderWithItems {
  user_email?: string;
  user_name?: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();

  // 1. 접근 제어 가드 (sessionStorage admin_auth 검증)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // 데이터 상태
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [kpi, setKpi] = useState<AdminKPI>({
    totalOrdersCount: 0,
    totalRevenue: 0,
    totalCredits: 0,
    uniqueStudents: 0,
  });
  const [courseStats, setCourseStats] = useState<CourseStatItem[]>([]);

  // 탭 상태: 1: 전체 주문/수강신청 관리, 2: 교과목별 신청 현황 통계
  const [activeTab, setActiveTab] = useState<"orders" | "courses">("orders");

  // 검색 및 필터 상태
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  // 교과목 통계 정렬 상태: rate(정원 마감률순), count(신청자 많은순), name(가나다순)
  const [courseSort, setCourseSort] = useState<"rate" | "count" | "name">("rate");

  // 주문 상세 모달
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // 수강 취소/환불 확인 모달
  const [cancellingOrder, setCancellingOrder] = useState<AdminOrder | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // 1. 세션 검증
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isAuth =
        sessionStorage.getItem("admin_auth") === "true" ||
        sessionStorage.getItem("is_admin_authenticated") === "true" ||
        document.cookie.includes("admin_auth=true");

      if (!isAuth) {
        toast.error("관리자 인증이 필요합니다.");
        router.replace("/");
      } else {
        setIsAuthenticated(true);
      }
    }
  }, [router]);

  // 2. 관리자 데이터 로드
  const fetchAdminData = async () => {
    setIsLoadingData(true);
    try {
      const res = await fetch("/api/admin/data");
      if (!res.ok) {
        throw new Error("관리자 데이터를 가져오지 못했습니다.");
      }
      const data = await res.json();
      setOrders(data.orders || []);
      setKpi(
        data.kpi || {
          totalOrdersCount: 0,
          totalRevenue: 0,
          totalCredits: 0,
          uniqueStudents: 0,
        }
      );
      setCourseStats(data.courseStats || []);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "데이터 로드 실패");
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAdminData();
    }
  }, [isAuthenticated]);

  // 로그아웃 처리
  const handleLogout = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("admin_auth");
      sessionStorage.removeItem("is_admin_authenticated");
      document.cookie = "admin_auth=; path=/; max-age=0;";
    }
    toast.success("관리자 세션이 종료되었습니다.");
    router.replace("/");
  };

  // 수강 취소/환불 실행 함수
  const handleConfirmCancelOrder = async () => {
    if (!cancellingOrder || isCancelling) return;
    setIsCancelling(true);

    try {
      const res = await fetch("/api/admin/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: cancellingOrder.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "수강 취소 처리에 실패했습니다.");
      }

      toast.success(
        `주문번호 ${cancellingOrder.order_no} 수강 취소/환불 처리가 완료되었습니다.`
      );
      setCancellingOrder(null);
      // 데이터 재조회
      await fetchAdminData();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "취소 처리 중 오류가 발생했습니다.");
    } finally {
      setIsCancelling(false);
    }
  };

  // 날짜 포맷팅 헬퍼
  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(
        d.getDate()
      ).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes()
      ).padStart(2, "0")}`;
    } catch {
      return dateStr;
    }
  };

  // 필터링된 주문 목록
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // 1. 주문상태 필터
      if (statusFilter === "completed") {
        if (o.status !== "completed" && o.status !== "paid") return false;
      } else if (statusFilter === "pending") {
        if (o.status !== "pending") return false;
      } else if (statusFilter === "cancelled") {
        if (o.status !== "cancelled") return false;
      }

      // 2. 검색어 필터 (주문번호, toss_payment_key, 학생 ID/이메일, 교과목명)
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const orderId = o.id?.toLowerCase() || "";
        const orderNo = o.order_no?.toLowerCase() || "";
        const paymentKey = o.payment_key?.toLowerCase() || "";
        const studentId = o.user_id?.toLowerCase() || "";
        const studentName = o.user_name?.toLowerCase() || "";
        const studentEmail = o.user_email?.toLowerCase() || "";
        const orderName = o.order_name?.toLowerCase() || "";
        const hasItem = (o.order_items || []).some((item: any) =>
          item.교과목명?.toLowerCase().includes(query) ||
          item.담당교수?.toLowerCase().includes(query)
        );

        return (
          orderId.includes(query) ||
          orderNo.includes(query) ||
          paymentKey.includes(query) ||
          studentId.includes(query) ||
          studentName.includes(query) ||
          studentEmail.includes(query) ||
          orderName.includes(query) ||
          hasItem
        );
      }

      return true;
    });
  }, [orders, statusFilter, searchTerm]);

  // 필터링 및 정렬된 교과목 통계 목록
  const filteredCourseStats = useMemo(() => {
    let list = courseStats;
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      list = list.filter(
        (c) =>
          c.courseName.toLowerCase().includes(query) ||
          c.professor.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query) ||
          c.area.toLowerCase().includes(query)
      );
    }

    return [...list].sort((a, b) => {
      if (courseSort === "rate") {
        return b.rate - a.rate || b.completedCount - a.completedCount;
      } else if (courseSort === "count") {
        return b.completedCount - a.completedCount || b.rate - a.rate;
      } else {
        return a.courseName.localeCompare(b.courseName, "ko");
      }
    });
  }, [courseStats, searchTerm, courseSort]);

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-[#f4f5f7] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-zinc-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-zinc-900 flex flex-col font-sans">
      {/* 1. 상단 글로벌 네비게이션 헤더 */}
      <header className="sticky top-0 z-40 bg-zinc-900 text-white border-b border-zinc-800 shadow-md px-6 py-3.5">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors border border-zinc-700 shadow-xs"
              title="학생 서비스 메인으로"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>메인 바로가기</span>
            </Link>
            <div className="h-4 w-px bg-zinc-700 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-xs">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span className="font-bold text-sm tracking-tight text-white">
                INU 기초교육원 수강신청 관리자 대시보드
              </span>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
                2026학년도
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={fetchAdminData}
              disabled={isLoadingData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium border border-zinc-700 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? "animate-spin text-amber-400" : ""}`} />
              <span>새로고침</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 hover:text-white border border-red-800/40 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>관리자 로그아웃</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. 대시보드 본문 영역 */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full space-y-6">
        {/* 상단 핵심 KPI 요약 카드 4종 (주문내역 34단계 요약 카드 스타일 준용) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. 총 수강신청 건수 */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500 mb-1">총 수강신청 건수</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono tracking-tight text-zinc-900">
                  {kpi.totalOrdersCount.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-zinc-500">건</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-800 shadow-2xs">
              <Layers className="w-5 h-5 text-zinc-700" />
            </div>
          </div>

          {/* 2. 결제완료 총액 */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500 mb-1">결제완료 총액</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono tracking-tight text-zinc-900">
                  {kpi.totalRevenue.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-zinc-500">원</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600 shadow-2xs">
              <CreditCard className="w-5 h-5 text-amber-600" />
            </div>
          </div>

          {/* 3. 누적 신청 학점 */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500 mb-1">누적 신청 학점</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono tracking-tight text-zinc-900">
                  {kpi.totalCredits.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-zinc-500">학점</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200/70 flex items-center justify-center text-blue-600 shadow-2xs">
              <GraduationCap className="w-5 h-5 text-blue-600" />
            </div>
          </div>

          {/* 4. 신청 학생 수 */}
          <div className="p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500 mb-1">신청 학생 수</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono tracking-tight text-zinc-900">
                  {kpi.uniqueStudents.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-zinc-500">명</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-200/70 flex items-center justify-center text-purple-600 shadow-2xs">
              <Users className="w-5 h-5 text-purple-600" />
            </div>
          </div>
        </div>

        {/* 3. 메인 컨텐츠 영역 (탭 메뉴 + 컨트롤 바) */}
        <div className="bg-white rounded-2xl border border-zinc-200/90 shadow-xs overflow-hidden">
          {/* 상단 탭 헤더 */}
          <div className="px-6 pt-5 pb-3 border-b border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* 탭 버튼 */}
            <div className="inline-flex p-1 bg-zinc-100 rounded-xl border border-zinc-200/80 shadow-2xs self-start">
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "orders"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <ReceiptText className="w-4 h-4" />
                <span>[1] 전체 주문/수강신청 관리</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-md bg-zinc-200/80 text-[10px] font-mono text-zinc-700">
                  {orders.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("courses")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "courses"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>[2] 교과목별 신청 현황 통계</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-md bg-zinc-200/80 text-[10px] font-mono text-zinc-700">
                  {courseStats.length}
                </span>
              </button>
            </div>

            {/* 검색 및 필터 컨트롤 바 */}
            <div className="flex flex-wrap items-center gap-2.5">
              {activeTab === "orders" ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-500 hidden sm:inline-block">상태:</span>
                  {/* 주문상태 필터 드롭다운: 전체 / 결제완료(completed) / 대기중(pending) / 취소(cancelled) */}
                  <div className="relative">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="text-xs font-semibold pl-3 pr-8 py-1.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-800 hover:border-zinc-300 focus:outline-hidden focus:border-zinc-900 focus:bg-white appearance-none cursor-pointer transition-all shadow-2xs"
                    >
                      <option value="all">전체 상태</option>
                      <option value="completed">결제완료 (completed)</option>
                      <option value="pending">대기중 (pending)</option>
                      <option value="cancelled">취소 (cancelled)</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-500 hidden sm:inline-block">정렬:</span>
                  {/* 교과목 통계 정렬 옵션 드롭다운 */}
                  <div className="relative">
                    <select
                      value={courseSort}
                      onChange={(e) => setCourseSort(e.target.value as any)}
                      className="text-xs font-semibold pl-3 pr-8 py-1.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-800 hover:border-zinc-300 focus:outline-hidden focus:border-zinc-900 focus:bg-white appearance-none cursor-pointer transition-all shadow-2xs"
                    >
                      <option value="rate">정원 마감률 높은순</option>
                      <option value="count">신청자 많은순</option>
                      <option value="name">교과목명 가나다순</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                  </div>
                </div>
              )}

              {/* 검색어 입력창 (주문번호, toss_payment_key, 학생 ID 또는 교과목명 검색 기능) */}
              <div className="relative min-w-[260px] sm:min-w-[300px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    activeTab === "orders"
                      ? "주문번호, 결제키, 학생ID, 과목명 검색..."
                      : "교과목명, 담당교수, 이수영역 검색..."
                  }
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus:border-zinc-900 focus:bg-white transition-all shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* 4. 탭 1: 전체 주문/수강신청 관리 테이블 */}
          {activeTab === "orders" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-zinc-700">
                <thead className="bg-zinc-50/80 border-b border-zinc-200 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">신청일시</th>
                    <th className="px-4 py-3 whitespace-nowrap">주문번호</th>
                    <th className="px-4 py-3 whitespace-nowrap">결제키 (toss_payment_key)</th>
                    <th className="px-4 py-3 whitespace-nowrap">학생 식별자</th>
                    <th className="px-4 py-3">신청 교과목 요약 (order_name)</th>
                    <th className="px-4 py-3 text-center whitespace-nowrap">총 학점</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">결제금액</th>
                    <th className="px-4 py-3 text-center whitespace-nowrap">상태 뱃지</th>
                    <th className="px-4 py-3 text-center whitespace-nowrap">관리 액션</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {isLoadingData ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-zinc-400">
                        <div className="inline-flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
                          <span>주문 데이터를 불러오는 중...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-zinc-400">
                        검색 조건에 해당하는 주문 내역이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => {
                      const isCompleted =
                        order.status === "completed" || order.status === "paid";
                      const isPending = order.status === "pending";
                      const isCancelled = order.status === "cancelled";
                      const isFailed = order.status === "failed";
                      const items = order.order_items || [];
                      const displayTitle =
                        order.order_name ||
                        (items[0]
                          ? items.length > 1
                            ? `${items[0].교과목명} 외 ${items.length - 1}과목`
                            : items[0].교과목명
                          : "교과목 수강신청");

                      return (
                        <tr
                          key={order.id}
                          className="hover:bg-zinc-50/80 transition-colors"
                        >
                          {/* 1. 신청일시 */}
                          <td className="px-4 py-3.5 whitespace-nowrap text-zinc-500 font-mono text-[11px]">
                            {formatDateTime(order.approved_at || order.created_at)}
                          </td>

                          {/* 2. 주문번호 */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="font-mono font-bold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                              {order.order_no}
                            </span>
                          </td>

                          {/* 3. 결제키 (toss_payment_key) */}
                          <td className="px-4 py-3.5 whitespace-nowrap max-w-[140px]">
                            {order.payment_key ? (
                              <span
                                className="font-mono text-[11px] text-zinc-600 truncate block bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-200"
                                title={order.payment_key}
                              >
                                {order.payment_key.slice(0, 16)}...
                              </span>
                            ) : (
                              <span className="text-zinc-400 font-mono text-[11px]">-</span>
                            )}
                          </td>

                          {/* 4. 학생 식별자 */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="font-semibold text-zinc-900">
                              {order.user_name || "학생"}
                            </div>
                            <div
                              className="text-[11px] text-zinc-400 font-mono truncate max-w-[150px]"
                              title={order.user_email || order.user_id}
                            >
                              {order.user_email || order.user_id}
                            </div>
                          </td>

                          {/* 5. 신청 교과목 요약 (order_name) */}
                          <td className="px-4 py-3.5 max-w-[240px]">
                            <div className="font-bold text-zinc-900 truncate" title={displayTitle}>
                              {displayTitle}
                            </div>
                            <div className="text-[11px] text-zinc-400 line-clamp-1">
                              총 {order.total_count}과목 (
                              {items.map((i: any) => i.교과목명).join(", ")})
                            </div>
                          </td>

                          {/* 6. 총 학점 */}
                          <td className="px-4 py-3.5 text-center whitespace-nowrap font-mono font-bold text-zinc-800">
                            {order.total_credits}학점
                          </td>

                          {/* 7. 결제금액 */}
                          <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono font-bold text-zinc-900">
                            {Number(order.total_price).toLocaleString()}원
                          </td>

                          {/* 8. 상태 뱃지 */}
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isCompleted
                                  ? "bg-amber-100 text-amber-800 border border-amber-200/60"
                                  : isPending
                                  ? "bg-blue-100 text-blue-700 border border-blue-200"
                                  : isCancelled
                                  ? "bg-zinc-100 text-zinc-600 border border-zinc-200"
                                  : "bg-red-100 text-red-700 border border-red-200"
                              }`}
                            >
                              {isCompleted ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-amber-600" />
                                  <span>결제완료</span>
                                </>
                              ) : isPending ? (
                                <>
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                                  <span>대기중</span>
                                </>
                              ) : isCancelled ? (
                                <>
                                  <Ban className="w-3 h-3 text-zinc-500" />
                                  <span>취소됨</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3 h-3 text-red-500" />
                                  <span>실패</span>
                                </>
                              )}
                            </span>
                          </td>

                          {/* 9. 관리 버튼 */}
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {/* 상세보기 버튼 */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setIsDetailModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 transition-colors cursor-pointer"
                              >
                                상세보기
                              </button>

                              {/* 수강 취소/환불 처리 버튼 */}
                              {isCompleted && (
                                <button
                                  type="button"
                                  onClick={() => setCancellingOrder(order)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                                  title="관리자 권한 수강 취소 및 환불 처리"
                                >
                                  수강 취소
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. 탭 2: 교과목별 신청 현황 통계 테이블 */}
          {activeTab === "courses" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-zinc-700">
                <thead className="bg-zinc-50/80 border-b border-zinc-200 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">이수구분 및 영역</th>
                    <th className="px-4 py-3">교과목명</th>
                    <th className="px-4 py-3 whitespace-nowrap">담당교수</th>
                    <th className="px-4 py-3 text-center whitespace-nowrap">학점</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">수강단가</th>
                    <th className="px-4 py-3 min-w-[200px]">신청 인원 / 정원 현황 (신청률)</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">유치 수강료 합계</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {isLoadingData ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-zinc-400">
                        <div className="inline-flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
                          <span>교과목 통계 데이터를 집계하는 중...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredCourseStats.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-zinc-400">
                        신청된 교과목 통계 내역이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    filteredCourseStats.map((stat, idx) => {
                      const isFull = stat.completedCount >= stat.capacity;
                      const isNearFull = !isFull && stat.rate >= 80;

                      // 이수구분 뱃지 색상
                      const categoryBg =
                        stat.category.includes("기초")
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : stat.category.includes("핵심")
                          ? "bg-purple-50 text-purple-700 border-purple-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200";

                      // 프로그레스 바 색상
                      const progressColor = isFull
                        ? "bg-red-500"
                        : isNearFull
                        ? "bg-amber-500"
                        : "bg-zinc-900";

                      const percentage = Math.min(stat.rate, 100);

                      return (
                        <tr key={idx} className="hover:bg-zinc-50/80 transition-colors">
                          {/* 1. 이수구분 및 영역 뱃지 */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${categoryBg}`}
                              >
                                {stat.category}
                              </span>
                              <span className="text-[11px] text-zinc-500 font-medium">
                                {stat.area}
                              </span>
                            </div>
                          </td>

                          {/* 2. 교과목명 */}
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-zinc-900 text-sm tracking-tight">
                              {stat.courseName}
                            </div>
                            {stat.courseId ? (
                              <div className="text-[10px] font-mono text-zinc-400">
                                순번: #{stat.courseId}
                              </div>
                            ) : null}
                          </td>

                          {/* 3. 담당교수 */}
                          <td className="px-4 py-3.5 whitespace-nowrap font-semibold text-zinc-800">
                            {stat.professor}
                          </td>

                          {/* 4. 학점 */}
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-zinc-800 whitespace-nowrap">
                            {stat.credits}학점
                          </td>

                          {/* 5. 수강단가 */}
                          <td className="px-4 py-3.5 text-right font-mono text-zinc-700 whitespace-nowrap">
                            {stat.price.toLocaleString()}원
                          </td>

                          {/* 6. 신청 인원 / 정원 현황 (프로그레스 바 + 신청률) */}
                          <td className="px-4 py-3.5 min-w-[200px]">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-mono font-bold text-zinc-900">
                                  {stat.completedCount}명{" "}
                                  <span className="text-zinc-400 font-normal">/ {stat.capacity}명</span>
                                </span>
                                <span
                                  className={`font-mono text-[11px] font-bold px-1.5 py-0.2 rounded ${
                                    isFull
                                      ? "bg-red-100 text-red-700"
                                      : isNearFull
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-zinc-100 text-zinc-700"
                                  }`}
                                >
                                  {stat.rate}% {isFull ? "(마감)" : isNearFull ? "(마감임박)" : ""}
                                </span>
                              </div>

                              {/* 프로그레스 바 */}
                              <div className="w-full h-2 rounded-full bg-zinc-100 overflow-hidden border border-zinc-200/80">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* 7. 해당 과목으로 유치된 총 수강료 합계 */}
                          <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono font-bold text-zinc-900 text-sm">
                            {stat.revenue.toLocaleString()}원
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* 6. 주문 상세 팝업 모달 */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedOrder(null);
        }}
      />

      {/* 7. 수강 취소/환불 확인 모달 */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-zinc-200 p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative text-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 닫기 버튼 */}
            <button
              type="button"
              onClick={() => setCancellingOrder(null)}
              className="absolute top-4 right-4 p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* 헤더 */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shadow-xs shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  수강신청 취소 및 환불 처리
                </h3>
                <p className="text-xs text-zinc-500">
                  해당 주문을 강제로 취소 상태로 변경합니다.
                </p>
              </div>
            </div>

            {/* 대상 주문 요약 */}
            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2 mb-5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">주문번호</span>
                <span className="font-mono font-bold text-zinc-900">
                  {cancellingOrder.order_no}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">학생 정보</span>
                <span className="font-semibold text-zinc-800">
                  {cancellingOrder.user_name} ({cancellingOrder.user_email})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">신청 과목</span>
                <span className="font-bold text-zinc-900 truncate max-w-[200px]">
                  {cancellingOrder.order_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">결제 금액</span>
                <span className="font-mono font-bold text-amber-600">
                  {cancellingOrder.total_price.toLocaleString()}원
                </span>
              </div>
              {cancellingOrder.payment_key && (
                <div className="flex justify-between pt-1 border-t border-zinc-200">
                  <span className="text-zinc-500">Toss 결제키</span>
                  <span className="font-mono text-[11px] text-zinc-600 truncate max-w-[180px]">
                    {cancellingOrder.payment_key}
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-red-600 font-medium mb-5 bg-red-50 p-2.5 rounded-lg border border-red-100 flex items-start gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>
                주의: 확인 시 수강신청 주문 상태가 'cancelled'로 변경되며, 학생의 수강 등록 상태가 취소됩니다.
              </span>
            </p>

            {/* 하단 액션 버튼 */}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                disabled={isCancelling}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelOrder}
                disabled={isCancelling}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isCancelling ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>취소 처리 중...</span>
                  </>
                ) : (
                  <span>취소 확인</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
