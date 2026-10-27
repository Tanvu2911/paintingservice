import React from "react";
import { formatMoney } from "../../util/formatters";
import { parseImageUrls } from "../../util/orderFlowUtils";
import { FileText, AlertTriangle, Camera, Eye } from "lucide-react";

/**
 * DailyReportCard - Thẻ hiển thị một báo cáo tiến độ/nhật ký thi công thống nhất
 */
export default function DailyReportCard({
  report,
  index = 0,
  totalReports = 0,
  onPreviewImage,
  className = "",
}) {
  if (!report) return null;

  const reportImages = Array.isArray(report.imageUrls) && report.imageUrls.length > 0
    ? report.imageUrls
    : parseImageUrls(report.progressImages);

  const itemCost = Number(report.materialCost) || 0;
  const reportNumber = totalReports > 0 ? totalReports - index : index + 1;

  return (
    <div
      className={`p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs ${className}`}
    >
      {/* Header: Số báo cáo, Người lập, Ngày giờ, % tiến độ */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-lg flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
            <span>Báo cáo #{reportNumber}</span>
          </span>
          <span className="text-slate-500 font-medium">
            Lập bởi: <strong className="text-slate-900">@{report.reporterName || "Nhân sự thi công"}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {report.progressPercentage != null && (
            <span className="font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              {report.progressPercentage}% hoàn thành
            </span>
          )}
          {itemCost > 0 && (
            <span className="text-[11px] text-amber-700 font-bold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
              +{formatMoney(itemCost)}
            </span>
          )}
          {report.createdAt && (
            <span className="text-[11px] text-slate-400">
              {new Date(report.createdAt).toLocaleString("vi-VN")}
            </span>
          )}
        </div>
      </div>

      {/* Thanh tiến độ % nếu có */}
      {report.progressPercentage != null && (
        <div className="w-full bg-slate-200/70 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-blue-600 h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, report.progressPercentage))}%` }}
          />
        </div>
      )}

      {/* Nội dung báo cáo */}
      <div className="text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">
        {report.content}
      </div>

      {/* Vật tư phát sinh / thiếu hụt */}
      {report.materialShortage && (
        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 font-medium space-y-0.5">
          <span className="font-bold block text-amber-950 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" strokeWidth={1.75} />
            <span>Vật tư phát sinh / thiếu hụt:</span>
          </span>
          <span>{report.materialShortage}</span>
        </div>
      )}

      {/* Lưới hình ảnh thi công thực tế */}
      {reportImages.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="font-semibold text-slate-700 block text-[11px] flex items-center gap-1">
            <Camera className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
            <span>Hình ảnh thi công thực tế ({reportImages.length} ảnh):</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {reportImages.map((imgUrl, imgIdx) => (
              <div
                key={imgIdx}
                onClick={() => onPreviewImage?.(imgUrl)}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-200 bg-white hover:opacity-90 transition cursor-pointer shadow-2xs relative group shrink-0"
              >
                <img
                  src={imgUrl}
                  alt={`Tiến độ ${imgIdx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "https://placehold.co/150x150?text=Anh+TD";
                  }}
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-bold gap-1">
                  <Eye className="w-3.5 h-3.5 text-white" strokeWidth={1.75} />
                  <span>Xem</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
