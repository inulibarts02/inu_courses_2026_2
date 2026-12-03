"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { X, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { signInWithGoogle } = useAuth();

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

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-zinc-200/90 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 우측 상단 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-full transition-colors z-10 cursor-pointer"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 상단 Mascot 캐릭터 영역 */}
        <div className="pt-8 pb-3 px-6 flex flex-col items-center text-center bg-gradient-to-b from-blue-50/50 to-white">
          <div className="relative w-28 h-28 mb-3 flex items-center justify-center">
            <Image
              src="/Mascot.jpg"
              alt="INU 마스코트"
              width={112}
              height={112}
              className="object-contain drop-shadow-sm select-none"
              priority
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/60 text-blue-700 text-[11px] font-semibold mb-1.5">
            <Sparkles className="w-3 h-3 text-blue-500" />
            <span>INU 수강신청 서비스</span>
          </div>

          <h2 className="text-xl font-bold text-zinc-900 tracking-tight">
            로그인 시작하기
          </h2>
          <p className="text-xs text-zinc-500 mt-1 max-w-[240px]">
            인천대학교 구글 계정으로 간편하게 로그인하고 수강신청 서비스를 이용하세요.
          </p>
        </div>

        {/* 구글 로그인 버튼 */}
        <div className="p-6 pt-3 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-semibold border border-zinc-300 shadow-xs hover:border-zinc-400 transition-all active:scale-[0.99] cursor-pointer group"
          >
            {/* 공식 Google 'G' 아이콘 */}
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span className="tracking-tight text-zinc-800 group-hover:text-black">
              Google 계정으로 계속하기
            </span>
          </button>

          <p className="text-[11px] text-center text-zinc-400 mt-2">
            회원가입 없이 Google 계정으로 즉시 연동됩니다
          </p>
        </div>
      </div>
    </div>
  );
}
