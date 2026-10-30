import React, { useState } from "react";
import {
  X,
  Copy,
  Check,
  CheckCheck,
  Palette,
  Sun,
  Flame,
  Sparkles,
  Maximize2,
  Info,
} from "lucide-react";
import { formatMoney } from "../../util/formatters";

/**
 * Utility tính độ sáng tương đối (Luminance) của mã màu HEX
 * để tự động chọn màu chữ Trắng hoặc Đen phù hợp trên nền màu
 */
function getContrastColor(hex) {
  if (!hex || typeof hex !== "string") return "#FFFFFF";
  let cleanHex = hex.replace("#", "");
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  // Perceived luminance formula (YIQ)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? "#0F172A" : "#FFFFFF";
}

export default function ColorDetailZoomModal({
  isOpen,
  onClose,
  color,
  onSelect = null,
}) {
  const [copied, setCopied] = useState(false);
  const [lightMode, setLightMode] = useState("natural"); // 'natural' | 'warm' | 'cool'

  if (!isOpen || !color) return null;

  const hex = color.hexCode || "#F1F5F9";
  const contrastTextColor = getContrastColor(hex);
  const isLightBackground = contrastTextColor === "#0F172A";

  const handleCopy = (text) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Áp dụng lớp phủ ánh sáng giả lập trên tường
  let lightingOverlay = "";
  if (lightMode === "warm") {
    // Ánh sáng vàng ấm (3000K)
    lightingOverlay = "bg-amber-500/15 mix-blend-color";
  } else if (lightMode === "cool") {
    // Ánh sáng trắng mát (5500K)
    lightingOverlay = "bg-sky-400/10 mix-blend-color";
  }

  return (
    <div
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 relative animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center">
              <Palette className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
                Chi Tiết Phóng To Mã Màu Sơn
              </h3>
              <p className="text-[11px] text-slate-500">
                Hiển thị chuẩn màu tham khảo &amp; góc nhìn ánh sáng thực tế
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nội dung chi tiết */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* KHỐI MÀU PHÓNG TO KÍCH THƯỚC LỚN */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm">
            <div
              className="w-full h-44 sm:h-52 transition-colors duration-300 relative flex flex-col justify-between p-4"
              style={{ backgroundColor: hex }}
            >
              {/* Lớp phủ giả lập ánh sáng phòng */}
              {lightingOverlay && (
                <div className={`absolute inset-0 pointer-events-none transition-all duration-300 ${lightingOverlay}`} />
              )}

              {/* Góc trên: Badge Hãng & Hex */}
              <div className="relative z-10 flex items-center justify-between">
                <span
                  className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider backdrop-blur-md shadow-2xs border"
                  style={{
                    backgroundColor: isLightBackground ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.4)",
                    color: contrastTextColor,
                    borderColor: isLightBackground ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.2)",
                  }}
                >
                  {color.brandName || "Chính hãng"}
                </span>

                <button
                  type="button"
                  onClick={() => handleCopy(color.colorCode || hex)}
                  className="px-2.5 py-1 rounded-full text-xs font-mono font-bold backdrop-blur-md border flex items-center gap-1.5 transition cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: isLightBackground ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.5)",
                    color: contrastTextColor,
                    borderColor: isLightBackground ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.25)",
                  }}
                  title="Sao chép mã màu"
                >
                  {copied ? (
                    <>
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 opacity-80" />
                      <span>{hex}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Góc dưới: MÃ MÀU IN TO RÕ NÉT */}
              <div className="relative z-10 space-y-0.5">
                <div
                  className="text-2xl sm:text-3xl font-mono font-black tracking-wide drop-shadow-sm select-all"
                  style={{ color: contrastTextColor }}
                >
                  {color.colorCode || "N/A"}
                </div>
                <div
                  className="text-sm sm:text-base font-bold drop-shadow-sm opacity-95"
                  style={{ color: contrastTextColor }}
                >
                  {color.colorName || "Màu sơn tiêu chuẩn"}
                </div>
              </div>
            </div>

            {/* Thanh chuyển đổi ánh sáng giả lập */}
            <div className="bg-slate-50 border-t border-slate-200 px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Giả lập ánh sáng:</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLightMode("natural")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    lightMode === "natural"
                      ? "bg-white text-slate-900 shadow-2xs border border-slate-200"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Tự nhiên
                </button>
                <button
                  type="button"
                  onClick={() => setLightMode("warm")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                    lightMode === "warm"
                      ? "bg-amber-100 text-amber-900 shadow-2xs border border-amber-300"
                      : "text-slate-500 hover:text-amber-700"
                  }`}
                >
                  <Flame className="w-3 h-3 text-amber-500" />
                  <span>Vàng ấm (3000K)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightMode("cool")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                    lightMode === "cool"
                      ? "bg-sky-100 text-sky-900 shadow-2xs border border-sky-300"
                      : "text-slate-500 hover:text-sky-700"
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-sky-500" />
                  <span>Trắng mát (5500K)</span>
                </button>
              </div>
            </div>
          </div>

          {/* BẢNG THÔNG SỐ KỸ THUẬT & ĐƠN GIÁ */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-500">Tên dòng sản phẩm:</span>
              <span className="font-bold text-slate-900 text-right">
                {color.productName || "Sơn nội thất cao cấp"}
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-500">Hãng sản xuất:</span>
              <span className="font-bold text-[#1E3A8A]">
                {color.brandName || "Chính hãng"}
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-500">Quy cách đóng gói:</span>
              <span className="font-semibold text-slate-800">
                {color.unit || "Thùng 18L"}
              </span>
            </div>

            {color.coveragePerUnit && (
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-500">Định mức phủ lý thuyết:</span>
                <span className="font-semibold text-slate-800">
                  ~{color.coveragePerUnit} m² / {color.unit || "thùng"}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="font-bold text-slate-500">Đơn giá tham khảo chính hãng:</span>
              <span className="font-mono font-black text-sm text-[#D97706]">
                {formatMoney(color.unitPrice)}
              </span>
            </div>
          </div>

          {/* Lưu ý tư vấn */}
          <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl flex items-start gap-2 text-[11px] text-blue-900">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              Màu hiển thị trên màn hình có thể chênh lệch 5-10% so với bề mặt tường thực tế tùy vào độ phẳng và độ ẩm tường. Nhân viên Giám sát sẽ mang bảng màu cây thực tế tới tận nhà để chốt mã màu cùng bạn.
            </span>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/80">
          <button
            type="button"
            onClick={() => handleCopy(`${color.brandName || ""} ${color.productName || ""} - Mã màu: ${color.colorCode || ""} (${color.colorName || ""})`)}
            className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs border border-slate-300 transition flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
            <span>{copied ? "Đã sao chép thông tin" : "Sao chép mã màu"}</span>
          </button>

          <div className="flex items-center gap-2">
            {onSelect && (
              <button
                type="button"
                onClick={() => {
                  onSelect(color);
                  onClose();
                }}
                className="px-4 py-2 bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold rounded-xl text-xs transition shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Chọn màu này</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
