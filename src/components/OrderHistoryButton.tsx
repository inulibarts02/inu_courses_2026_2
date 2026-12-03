"use client";

import React from "react";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function OrderHistoryButton() {
  const { user } = useAuth();
  const { openLoginModal } = useCart();

  const handleClick = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      openLoginModal();
    }
  };

  return (
    <Link
      href="/orders"
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold border border-zinc-200/90 shadow-xs hover:border-zinc-300 transition-all cursor-pointer shrink-0 select-none group"
      title="수강신청 주문내역"
    >
      <ReceiptText className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-900 transition-colors" />
      <span>주문내역</span>
    </Link>
  );
}
