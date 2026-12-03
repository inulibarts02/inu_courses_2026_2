"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import AdminPasswordModal from "./AdminPasswordModal";

export default function AdminHeaderButton() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold border border-zinc-200/90 shadow-xs hover:border-zinc-300 transition-all cursor-pointer shrink-0 select-none group"
        title="기초교육원 관리자 모드"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-900 transition-colors" />
        <span>관리자</span>
      </button>

      <AdminPasswordModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
