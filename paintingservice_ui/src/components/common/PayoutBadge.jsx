import React from "react";
import { Check, Clock } from "lucide-react";

/**
 * PayoutBadge - Badge trạng thái thanh toán & chi trả thù lao thống nhất
 * @param {boolean} ok - Đã hoàn thành/Đã chi trả hay chưa
 * @param {string} okLabel - Nhãn khi ok=true (mặc định: "Đã chi")
 * @param {string} failLabel - Nhãn khi ok=false (mặc định: "Chưa chi")
 * @param {string} variant - "status" (Đã chi/Chưa chi) | "deposit" (Cọc/Tất toán)
 */
export default function PayoutBadge({
  ok,
  okLabel = "Đã chi",
  failLabel = "Chưa chi",
  variant = "status",
  className = "",
}) {
  if (ok) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full ${className}`}
      >
        <Check className="w-2.5 h-2.5" />
        <span>{okLabel}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full ${className}`}
    >
      <Clock className="w-2.5 h-2.5" />
      <span>{failLabel}</span>
    </span>
  );
}
