import React from "react";
import { ClipboardCheck, Search, Image as ImageIcon, Layers, AlertTriangle, Eye } from "lucide-react";
import { parseImageUrls } from "../../util/orderFlowUtils";

export default function SurveyReportCard({
  surveyDetail,
  supervisorName,
  onPreviewImage,
  className = "",
}) {
  if (!surveyDetail) return null;

  const surveyImages = parseImageUrls(surveyDetail.surveyImages);

  return (
    <div className={`p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3.5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center">
            <ClipboardCheck className="w-4 h-4 text-[#1E3A8A]" strokeWidth={1.75} />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
              Biên Bản Khảo Sát Hiện Trạng
            </h4>
            <span className="text-[11px] text-slate-500">
              Lập bởi Giám sát: @{supervisorName || "Giám sát viên"}
            </span>
          </div>
        </div>

        {surveyDetail.supervisorAccepted && (
          <span className="text-[10.5px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Đã duyệt hiện trạng
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {/* Ghi chú tường */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
            <span>Hiện trạng tường &amp; đo đạc:</span>
          </span>
          <p className="text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">
            {surveyDetail.surveyNote || "Đã kiểm tra bề mặt tường đạt yêu cầu."}
          </p>
        </div>

        {/* Đề xuất vật tư */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
            <span>Đề xuất vật tư &amp; kỹ thuật:</span>
          </span>
          <p className="text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">
            {surveyDetail.materialNote || "Sơn chính hãng cao cấp chống thấm."}
          </p>
        </div>
      </div>

      {/* Vật tư phát sinh / thiếu hụt */}
      {surveyDetail.materialShortage && (
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
          <span className="font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" strokeWidth={1.75} />
            <span>Ghi chú thiếu hụt / phát sinh vật tư:</span>
          </span>
          <p className="text-amber-800 leading-relaxed font-medium whitespace-pre-wrap">
            {surveyDetail.materialShortage}
          </p>
        </div>
      )}

      {/* Album ảnh khảo sát dạng Thumbnail Grid chuẩn */}
      {surveyImages.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
            <span>Ảnh chụp hiện trường ({surveyImages.length} ảnh):</span>
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {surveyImages.map((imgUrl, idx) => (
              <div
                key={idx}
                onClick={() => onPreviewImage?.(imgUrl)}
                className="aspect-square w-full max-w-[130px] rounded-xl overflow-hidden border border-slate-200 bg-white hover:border-[#1E3A8A] hover:scale-[1.03] hover:shadow-md transition duration-200 cursor-pointer shadow-2xs group relative"
                title="Bấm để phóng to xem ảnh"
              >
                <img
                  src={imgUrl}
                  alt={`Ảnh khảo sát ${idx + 1}`}
                  className="w-full h-full object-cover rounded-xl transition duration-300 group-hover:scale-105"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "https://placehold.co/150x150?text=Anh+KS";
                  }}
                />
                <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-[11px] font-bold gap-1 rounded-xl backdrop-blur-2xs">
                  <Eye className="w-4 h-4 text-white drop-shadow-xs" strokeWidth={2} />
                  <span className="drop-shadow-xs">Phóng to</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
