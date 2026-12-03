"use client";

import React, { useState } from "react";
import Image from "next/image";
import { LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import LoginModal from "./LoginModal";

export default function LoginButton() {
  const { user, signOut, isLoading } = useAuth();
  const { isLoginModalOpen, openLoginModal, closeLoginModal } = useCart();
  const [localModalOpen, setLocalModalOpen] = useState(false);

  // 전역 또는 로컬 모달 오픈 여부
  const showModal = isLoginModalOpen || localModalOpen;
  const handleClose = () => {
    closeLoginModal();
    setLocalModalOpen(false);
  };

  // 로딩 중일 때는 깔끔한 스켈레톤
  if (isLoading) {
    return (
      <div className="w-20 h-8 rounded-xl bg-zinc-200/60 animate-pulse shrink-0" />
    );
  }

  // 1. 미로그인 상태: 로그인 버튼 -> 클릭 시 구글 로그인 모달 표시
  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setLocalModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold border border-zinc-200/90 shadow-xs hover:border-zinc-300 transition-all cursor-pointer shrink-0"
        >
          <LogIn className="w-3.5 h-3.5 text-zinc-600" />
          <span>로그인</span>
        </button>

        <LoginModal
          isOpen={showModal}
          onClose={handleClose}
        />
      </>
    );
  }

  // 2. 로그인 완료 상태: 사용자 프로필 팝오버 (호버 시 Sign out 노출)
  const avatarUrl =
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    "";
  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "사용자";
  const email = user.email || "";

  return (
    <div className="relative group shrink-0">
      {/* 프로필 트리거 버튼 */}
      <button
        type="button"
        className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-white hover:bg-zinc-50 border border-zinc-200/80 shadow-xs transition-all cursor-pointer select-none"
      >
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={displayName}
            width={28}
            height={28}
            className="rounded-full ring-1 ring-zinc-200 object-cover"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-zinc-900 text-white flex items-center justify-center text-xs font-bold">
            {displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <span className="text-xs font-semibold text-zinc-800 max-w-[100px] truncate">
          {displayName}
        </span>
      </button>

      {/* 팝오버: 호버 시 바로 아래에 부드럽게 노출 (마우스 이탈 방지를 위해 pt-2 포함) */}
      <div className="absolute right-0 top-full pt-2 w-60 hidden group-hover:block z-50 animate-in fade-in slide-in-from-top-1 duration-150">
        <div className="bg-white rounded-2xl shadow-xl border border-zinc-200/90 p-4 divide-y divide-zinc-100">
          {/* 프로필 정보 요약 */}
          <div className="flex items-center gap-3 pb-3">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={displayName}
                width={36}
                height={36}
                className="rounded-full ring-1 ring-zinc-200 object-cover"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-zinc-900 text-white flex items-center justify-center text-sm font-bold">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-zinc-900 truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-zinc-500 truncate" title={email}>
                {email}
              </p>
            </div>
          </div>

          {/* 하단 Sign out 액션 */}
          <div className="pt-2">
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out (로그아웃)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
