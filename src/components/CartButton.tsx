"use client";

import React from "react";
import { ShoppingCart } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function CartButton() {
  const { user } = useAuth();
  const { cartCount, openLoginModal, openCartDrawer } = useCart();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      // 비로그인 상태일 때는 페이지 이동 없이 기존 로그인 팝업 호출
      openLoginModal();
    } else {
      // 로그인 상태일 때는 페이지 이동 없이 오른쪽 슬라이드 Drawer 오픈
      openCartDrawer();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold border border-zinc-200/90 shadow-xs hover:border-zinc-300 transition-all cursor-pointer shrink-0 group select-none"
      title="내 장바구니 열기"
    >
      <ShoppingCart className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-900 transition-colors" />
      <span>장바구니</span>

      {/* 0개면 숨기고, 1개 이상일 때 오른쪽 위에 오렌지/앰버 포인트 숫자 배지 표시 */}
      {cartCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-sm ring-2 ring-white animate-in zoom-in-75 duration-150">
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      )}
    </button>
  );
}
