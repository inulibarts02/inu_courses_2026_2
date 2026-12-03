"use client";

import React, { useState, useEffect, useRef } from "react";
import { ShieldCheck, X, ArrowRight, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";

interface AdminPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminPasswordModal({
  isOpen,
  onClose,
}: AdminPasswordModalProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword("");
      setErrorMsg("");
      setIsSubmitting(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg("비밀번호를 입력해주세요.");
      inputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    // 고정 비밀번호 검증: 'rlchrydbrdnjs' (기초교육원 영문타자)
    const REQUIRED_PASSWORD = "rlchrydbrdnjs";

    if (password === REQUIRED_PASSWORD) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("admin_auth", "true");
        // 하위 호환
        sessionStorage.setItem("is_admin_authenticated", "true");
        // 쿠키에도 설정 (1일 유효)
        document.cookie = "admin_auth=true; path=/; max-age=86400; SameSite=Lax";
      }
      onClose();
      router.push("/admin");
    } else {
      setErrorMsg("비밀번호가 일치하지 않습니다.");
      setIsSubmitting(false);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white text-zinc-900 border border-zinc-200/90 p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 헤더 */}
        <div className="flex items-start gap-3.5 mb-5">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div className="pr-6">
            <h3 className="text-base font-bold text-zinc-900 tracking-tight">
              기초교육원 관리자 인증
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
              관리자 전용 페이지입니다. 인증 비밀번호를 입력해주세요.
            </p>
          </div>
        </div>

        {/* 입력 폼 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 block">
              인증 비밀번호
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="비밀번호 입력"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 border text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus:bg-white focus:ring-2 transition-all font-mono tracking-wider ${
                  errorMsg
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-zinc-300 focus:border-zinc-900 focus:ring-zinc-900/10"
                }`}
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-red-600 flex items-center gap-1.5 pt-1 pl-0.5 font-medium animate-in fade-in slide-in-from-top-1 duration-150">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              <span>인증하기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
