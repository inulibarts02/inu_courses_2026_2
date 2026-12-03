"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AuthPage() {
  const { signInWithGoogle } = useAuth();

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
  };

  return (
    <div className="min-h-screen bg-[#f4f5f7] flex flex-col justify-center items-center p-4">
      {/* 뒤로가기 링크 */}
      <div className="w-full max-w-sm mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 bg-white border border-zinc-200 px-3 py-1.5 rounded-xl transition-all shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>메인으로 돌아가기</span>
        </Link>
      </div>

      {/* 로그인 카드 */}
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-zinc-200/90 overflow-hidden flex flex-col">
        {/* 상단 Mascot 이미지 영역 */}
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

          <h1 className="text-xl font-bold text-zinc-900 tracking-tight">
            로그인 시작하기
          </h1>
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
