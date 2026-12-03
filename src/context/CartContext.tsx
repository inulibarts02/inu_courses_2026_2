"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "./AuthContext";
import { CartItem, Course } from "@/types/course";
import { findScheduleConflict } from "@/lib/schedule";
import { MAX_CREDITS_ALLOWED } from "@/constants/enrollment";
import { toast } from "sonner";

interface CartContextType {
  cartItems: CartItem[];
  isLoading: boolean;
  addToCart: (course: Course | number) => Promise<boolean>;
  removeFromCart: (courseId: number, courseTitle?: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  isInCart: (courseId: number) => boolean;
  isOrdered: (courseId: number) => boolean;
  cartCount: number;
  totalCredits: number;
  orderedCredits: number;
  totalPrice: number;
  refreshCart: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  conflictingCourseIds: Set<number>;
  orderedCourseIds: Set<number>;
  checkout: () => Promise<{ success: boolean; orderNo?: string; error?: string }>;
  createPendingOrder: () => Promise<{ success: boolean; order?: any; error?: string }>;
}

const CartContext = createContext<CartContextType>({
  cartItems: [],
  isLoading: false,
  addToCart: async () => false,
  removeFromCart: async () => false,
  clearCart: async () => false,
  isInCart: () => false,
  isOrdered: () => false,
  cartCount: 0,
  totalCredits: 0,
  orderedCredits: 0,
  totalPrice: 0,
  refreshCart: async () => {},
  refreshOrders: async () => {},
  isLoginModalOpen: false,
  openLoginModal: () => {},
  closeLoginModal: () => {},
  isCartDrawerOpen: false,
  openCartDrawer: () => {},
  closeCartDrawer: () => {},
  conflictingCourseIds: new Set(),
  orderedCourseIds: new Set(),
  checkout: async () => ({ success: false, error: "Not initialized" }),
  createPendingOrder: async () => ({ success: false, error: "Not initialized" }),
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orderedItems, setOrderedItems] = useState<{ course_id: number; 학점: number; 시간표: string; 교과목명: string }[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);

  const supabase = createClient();

  const openLoginModal = useCallback(() => setIsLoginModalOpen(true), []);
  const closeLoginModal = useCallback(() => setIsLoginModalOpen(false), []);

  const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

  // 1-1. 'paid' 상태의 주문들에 포함된 과목 목록 가져오기
  const fetchOrderedCourses = useCallback(async () => {
    if (!user) {
      setOrderedItems([]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          status,
          order_items (
            course_id,
            학점,
            시간표,
            교과목명
          )
        `)
        .eq("user_id", user.id)
        .in("status", ["paid", "completed"]);

      if (error) {
        console.error("Failed to fetch ordered courses:", error);
        return;
      }

      if (data) {
        const items: { course_id: number; 학점: number; 시간표: string; 교과목명: string }[] = [];
        data.forEach((order: any) => {
          if (order.order_items && Array.isArray(order.order_items)) {
            order.order_items.forEach((oi: any) => {
              items.push({
                course_id: Number(oi.course_id),
                학점: Number(oi.학점 || 0),
                시간표: oi.시간표 || "",
                교과목명: oi.교과목명 || "",
              });
            });
          }
        });
        setOrderedItems(items);
      }
    } catch (err) {
      console.error("Error fetching ordered courses:", err);
    }
  }, [user, supabase]);

  // 1-2. Supabase에서 현재 사용자의 장바구니 목록과 교과목 정보 가져오기
  const fetchCartItems = useCallback(async () => {
    if (!user) {
      setCartItems([]);
      return;
    }

    setIsLoading(true);
    try {
      // (1) cart_items 가져오기
      const { data: cartData, error: cartError } = await supabase
        .from("cart_items")
        .select(`
          id,
          user_id,
          course_id,
          created_at,
          course:courses (
            순번,
            이수구분,
            이수영역,
            학수번호,
            교과목명,
            "교과목명(영문)",
            담당교수,
            강의실,
            "시간표(교시)",
            "시간표(시간)",
            교시유형,
            수강가격,
            단가,
            학점,
            시수,
            이론,
            실습,
            정원,
            수업구분,
            수업유형,
            성적평가,
            원어강의
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cartError) {
        console.error("Failed to load cart items:", cartError);
        return;
      }

      if (cartData) {
        // courses 조인이 null로 오는 경우를 대비해 누락된 과목은 별도 일괄 조회로 보강
        const missingCourseIds = cartData
          .filter((item: any) => !item.course)
          .map((item: any) => item.course_id);

        let coursesMap = new Map<number, Course>();
        if (missingCourseIds.length > 0) {
          const { data: coursesData } = await supabase
            .from("courses")
            .select("*")
            .in("순번", missingCourseIds);

          if (coursesData) {
            coursesData.forEach((c: Course) => coursesMap.set(Number(c.순번), c));
          }
        }

        const formatted: CartItem[] = cartData.map((item: any) => {
          let courseObj = Array.isArray(item.course) ? item.course[0] : item.course;
          if (!courseObj && coursesMap.has(Number(item.course_id))) {
            courseObj = coursesMap.get(Number(item.course_id));
          }

          return {
            id: item.id,
            user_id: item.user_id,
            course_id: item.course_id,
            created_at: item.created_at,
            course: courseObj,
          };
        });

        setCartItems(formatted);
      }
    } catch (err) {
      console.error("Error fetching cart items:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user, supabase]);

  // 로그인 상태 변화에 따른 장바구니 및 신청과목 로드 / 초기화
  useEffect(() => {
    if (user) {
      fetchCartItems();
      fetchOrderedCourses();
    } else {
      setCartItems([]);
      setOrderedItems([]);
      setIsCartDrawerOpen(false);
    }
  }, [user, fetchCartItems, fetchOrderedCourses]);

  // 창 포커스(창 전환 후 복귀 시) 자동 동기화
  useEffect(() => {
    const handleFocus = () => {
      if (user) {
        fetchCartItems();
        fetchOrderedCourses();
      }
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [user, fetchCartItems, fetchOrderedCourses]);

  // 2. 이미 담겨있는지 확인
  const isInCart = useCallback(
    (courseId: number): boolean => {
      return cartItems.some((item) => Number(item.course_id) === Number(courseId));
    },
    [cartItems]
  );

  // 2-1. 이미 신청(주문) 완료된 과목인지 확인
  const orderedCourseIds = useMemo(() => {
    return new Set<number>(orderedItems.map((item) => item.course_id));
  }, [orderedItems]);

  const isOrdered = useCallback(
    (courseId: number): boolean => {
      return orderedCourseIds.has(Number(courseId));
    },
    [orderedCourseIds]
  );

  // 3. 총 학점 계산 (장바구니 학점 & 신청 완료 학점)
  const totalCredits = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const credit = item.course?.학점 || 0;
      return acc + Number(credit);
    }, 0);
  }, [cartItems]);

  const orderedCredits = useMemo(() => {
    return orderedItems.reduce((acc, item) => {
      return acc + (Number(item.학점) || 0);
    }, 0);
  }, [orderedItems]);

  // 4. 장바구니 내부 및 이미 신청 완료된 과목과 시간이 겹치는 과목들 감지
  const conflictingCourseIds = useMemo(() => {
    const conflicts = new Set<number>();
    const n = cartItems.length;

    // 장바구니 과목들 간의 충돌
    for (let i = 0; i < n; i++) {
      const itemA = cartItems[i];
      const schedA =
        itemA.course?.["시간표(교시)"] || itemA.course?.["시간표(시간)"];
      if (!schedA) continue;

      for (let j = i + 1; j < n; j++) {
        const itemB = cartItems[j];
        const schedB =
          itemB.course?.["시간표(교시)"] || itemB.course?.["시간표(시간)"];
        if (!schedB) continue;

        const check = findScheduleConflict(schedA, schedB);
        if (check.hasConflict) {
          conflicts.add(Number(itemA.course_id));
          conflicts.add(Number(itemB.course_id));
        }
      }

      // 장바구니 과목과 이미 신청 완료된 과목 간의 충돌
      for (const ord of orderedItems) {
        if (!ord.시간표) continue;
        const check = findScheduleConflict(schedA, ord.시간표);
        if (check.hasConflict) {
          conflicts.add(Number(itemA.course_id));
        }
      }
    }

    return conflicts;
  }, [cartItems, orderedItems]);

  // 5. 장바구니에 담기 (시간표 충돌 & 18학점 초과 유효성 검사 + Optimistic Update)
  const addToCart = useCallback(
    async (target: Course | number): Promise<boolean> => {
      if (!user) {
        setIsLoginModalOpen(true);
        return false;
      }

      let courseObj: Course | undefined;
      let courseId: number;

      if (typeof target === "number") {
        courseId = target;
        const { data } = await supabase
          .from("courses")
          .select("*")
          .eq("순번", courseId)
          .single();
        courseObj = data || undefined;
      } else {
        courseId = target.순번;
        courseObj = target;
      }

      const courseTitle = courseObj?.교과목명 || "교과목";
      const courseCredits = Number(courseObj?.학점 || 0);

      if (isOrdered(courseId)) {
        toast.info("이미 수강신청(주문)이 완료된 교과목입니다.");
        return false;
      }

      if (isInCart(courseId)) {
        toast.info("이미 장바구니에 담긴 교과목입니다.");
        return false;
      }

      // 최대 학점(18학점) 초과 검사 (이미 신청한 과목 + 장바구니 과목 기준)
      const currentCombinedCredits = totalCredits + orderedCredits;
      if (currentCombinedCredits + courseCredits > MAX_CREDITS_ALLOWED) {
        toast.error(
          `최대 수강 가능 학점(${MAX_CREDITS_ALLOWED}학점)을 초과하여 담을 수 없습니다. (현재: 장바구니 ${totalCredits}학점 + 신청완료 ${orderedCredits}학점, 추가: ${courseCredits}학점)`
        );
        return false;
      }

      // 시간표 겹침 검사 (1. 장바구니 과목들과 검사, 2. 이미 신청 완료된 과목들과 검사)
      const targetSchedule =
        courseObj?.["시간표(교시)"] || courseObj?.["시간표(시간)"];

      if (targetSchedule) {
        // (1) 장바구니 과목들과 비교
        for (const existingItem of cartItems) {
          const existingSched =
            existingItem.course?.["시간표(교시)"] ||
            existingItem.course?.["시간표(시간)"];
          if (!existingSched) continue;

          const conflictCheck = findScheduleConflict(
            targetSchedule,
            existingSched
          );
          if (conflictCheck.hasConflict) {
            const existingTitle =
              existingItem.course?.교과목명 || "장바구니 교과목";
            toast.error(
              `"${existingTitle}" 과목과 시간이 겹칩니다 (${conflictCheck.conflictDescription || "시간 중복"})`
            );
            return false;
          }
        }

        // (2) 이미 수강신청 완료된 과목들과 비교
        for (const ord of orderedItems) {
          if (!ord.시간표) continue;

          const conflictCheck = findScheduleConflict(
            targetSchedule,
            ord.시간표
          );
          if (conflictCheck.hasConflict) {
            toast.error(
              `이미 수강신청한 "${ord.교과목명}" 과목과 시간이 겹칩니다 (${conflictCheck.conflictDescription || "시간 중복"})`
            );
            return false;
          }
        }
      }

      const previousItems = [...cartItems];
      const tempId = `temp-${Date.now()}`;
      const optimisticItem: CartItem = {
        id: tempId,
        user_id: user.id,
        course_id: courseId,
        created_at: new Date().toISOString(),
        course: courseObj,
      };

      setCartItems((prev) => [optimisticItem, ...prev]);
      toast.success(`${courseTitle}을(를) 장바구니에 담았습니다.`);

      try {
        const { data, error } = await supabase
          .from("cart_items")
          .insert({
            user_id: user.id,
            course_id: courseId,
          })
          .select(`
            id,
            user_id,
            course_id,
            created_at,
            course:courses (*)
          `)
          .single();

        if (error) {
          throw error;
        }

        if (data) {
          const confirmedItem: CartItem = {
            id: data.id,
            user_id: data.user_id,
            course_id: data.course_id,
            created_at: data.created_at,
            course: (Array.isArray(data.course)
              ? data.course[0]
              : data.course) || courseObj,
          };

          setCartItems((prev) =>
            prev.map((item) => (item.id === tempId ? confirmedItem : item))
          );
        }
        return true;
      } catch (err: any) {
        console.error("Failed to add to cart:", err);
        setCartItems(previousItems);
        toast.error(`장바구니 담기에 실패했습니다: ${err.message || "오류 발생"}`);
        return false;
      }
    },
    [user, cartItems, isInCart, isOrdered, totalCredits, orderedCredits, orderedItems, supabase]
  );

  // 6. 장바구니에서 삭제
  const removeFromCart = useCallback(
    async (courseId: number, courseTitle?: string): Promise<boolean> => {
      if (!user) return false;

      const previousItems = [...cartItems];
      const targetItem = cartItems.find((item) => Number(item.course_id) === Number(courseId));
      const title = courseTitle || targetItem?.course?.교과목명 || "교과목";

      setCartItems((prev) =>
        prev.filter((item) => Number(item.course_id) !== Number(courseId))
      );
      toast.info(`${title}을(를) 장바구니에서 제외했습니다.`);

      try {
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", user.id)
          .eq("course_id", courseId);

        if (error) {
          throw error;
        }
        return true;
      } catch (err: any) {
        console.error("Failed to remove from cart:", err);
        setCartItems(previousItems);
        toast.error(`장바구니 제외에 실패했습니다: ${err.message || "오류 발생"}`);
        return false;
      }
    },
    [user, cartItems, supabase]
  );

  // 7. 장바구니 전체 비우기
  const clearCart = useCallback(async (): Promise<boolean> => {
    if (!user || cartItems.length === 0) return true;

    const previousItems = [...cartItems];
    setCartItems([]);
    toast.info("장바구니를 모두 비웠습니다.");

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) {
        throw error;
      }
      return true;
    } catch (err: any) {
      console.error("Failed to clear cart:", err);
      setCartItems(previousItems);
      toast.error(`장바구니 비우기에 실패했습니다: ${err.message || "오류 발생"}`);
      return false;
    }
  }, [user, cartItems, supabase]);

  // 8. 수강신청(주문) 확정 처리 (create_order RPC 호출)
  const checkout = useCallback(async (): Promise<{ success: boolean; orderNo?: string; error?: string }> => {
    if (!user) {
      setIsLoginModalOpen(true);
      return { success: false, error: "로그인이 필요합니다." };
    }

    if (cartItems.length === 0) {
      return { success: false, error: "장바구니가 비어 있습니다." };
    }

    try {
      const { data, error } = await supabase.rpc("create_order");

      if (error) {
        throw error;
      }

      // 장바구니 즉시 비우기 및 동기화 (신청 완료 목록도 함께 갱신)
      setCartItems([]);
      await Promise.all([fetchCartItems(), fetchOrderedCourses()]);

      const orderNo = data?.order_no || "";
      return { success: true, orderNo };
    } catch (err: any) {
      console.error("Failed to checkout:", err);
      const errMsg = err?.message || err?.details || "주문 처리 중 오류가 발생했습니다.";
      return { success: false, error: errMsg };
    }
  }, [user, cartItems.length, supabase, fetchCartItems]);

  // 9. 토스페이먼츠 결제창 호출 전 'pending' 상태의 임시 주문 생성
  const createPendingOrder = useCallback(async (): Promise<{ success: boolean; order?: any; error?: string }> => {
    if (!user) {
      setIsLoginModalOpen(true);
      return { success: false, error: "로그인이 필요합니다." };
    }

    if (cartItems.length === 0) {
      return { success: false, error: "장바구니가 비어 있습니다." };
    }

    try {
      const { data, error } = await supabase.rpc("create_pending_order");

      if (error) {
        throw error;
      }

      return { success: true, order: data };
    } catch (err: any) {
      console.error("Failed to create pending order:", err);
      const errMsg = err?.message || err?.details || "임시 주문 생성 중 오류가 발생했습니다.";
      return { success: false, error: errMsg };
    }
  }, [user, cartItems.length, supabase]);

  const cartCount = useMemo(() => cartItems.length, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const price = item.course?.수강가격 || 0;
      return acc + Number(price);
    }, 0);
  }, [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isLoading,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        isOrdered,
        cartCount,
        totalCredits,
        orderedCredits,
        totalPrice,
        refreshCart: fetchCartItems,
        refreshOrders: fetchOrderedCourses,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        isCartDrawerOpen,
        openCartDrawer,
        closeCartDrawer,
        conflictingCourseIds,
        orderedCourseIds,
        checkout,
        createPendingOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
