import React from "react";
import { Star, Edit3, Trash2, User, MessageSquare, CheckCircle, Clock, Layers, Sparkles } from "lucide-react";
import { formatDate } from "../../util/orderFlowUtils";

function parseReviewComment(rawComment = "") {
  let text = rawComment || "";
  let tags = [];
  let serviceReviews = [];
  let generalFeedback = "";

  // 1. Tách [Điểm nổi bật]
  if (text.includes("[Điểm nổi bật]:")) {
    const parts = text.split("[Điểm nổi bật]:");
    text = parts[0].trim();
    const tagStr = parts[1] || "";
    tags = tagStr
      .split("•")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  // 2. Tách [Đánh giá chi tiết từng đội thợ & dịch vụ]
  if (
    text.includes("[Đánh giá chi tiết từng đội thợ & dịch vụ]:") ||
    text.includes("[Đánh giá từng dịch vụ & đội thợ]:")
  ) {
    const separator = text.includes("[Đánh giá chi tiết từng đội thợ & dịch vụ]:")
      ? "[Đánh giá chi tiết từng đội thợ & dịch vụ]:"
      : "[Đánh giá từng dịch vụ & đội thợ]:";
    const parts = text.split(separator);
    const afterHeader = parts[1] || "";

    let serviceBlock = afterHeader;
    if (afterHeader.includes("[Góp ý chung]:")) {
      const subParts = afterHeader.split("[Góp ý chung]:");
      serviceBlock = subParts[0].trim();
      generalFeedback = subParts[1]?.trim() || "";
    }

    const lines = serviceBlock
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("•"));

    serviceReviews = lines.map((line) => {
      // Dạng: "• Tên dịch vụ (@thoten): 5/5 ⭐ - Nhận xét..."
      const cleanLine = line.replace(/^•\s*/, "");
      const match = cleanLine.match(/^(.*?)\s*\((\@.*?)\):\s*(\d)\s*\/\s*5\s*⭐(?:\s*-\s*(.*))?$/);
      if (match) {
        return {
          serviceName: match[1].trim(),
          technician: match[2].trim(),
          rating: parseInt(match[3], 10),
          comment: match[4]?.trim() || "",
        };
      }
      return { raw: cleanLine };
    });
  } else {
    generalFeedback = text.trim();
  }

  return { serviceReviews, generalFeedback, tags };
}

export default function ReviewCard({ review, onEdit, onDelete }) {
  if (!review) return null;

  const { serviceReviews, generalFeedback, tags } = parseReviewComment(review.comment);

  return (
    <div className="bg-gradient-to-br from-emerald-50/70 via-white to-slate-50 rounded-3xl border border-emerald-200/90 p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header: Title & Actions */}
      <div className="flex items-center justify-between border-b border-emerald-100/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-black text-sm">
            <Star className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Đánh Giá &amp; Góp Ý Của Bạn</h3>
            <span className="text-[10.5px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Đã đánh giá vào {formatDate(review.createdAt)}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 transition flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Chỉnh sửa đánh giá"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-600" />
              <span>Sửa</span>
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs border border-rose-200/80 transition flex items-center gap-1 cursor-pointer"
              title="Xóa đánh giá"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Xóa</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Review Content */}
      <div className="space-y-3">
        {/* Star Rating Display */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-5 h-5 ${
                  star <= review.rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-200 fill-slate-100"
                }`}
              />
            ))}
          </div>
          <span className="font-black text-slate-900 text-base">
            {review.rating}/5 sao
          </span>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
            {review.rating === 5
              ? "Rất tuyệt vời"
              : review.rating === 4
              ? "Hài lòng"
              : review.rating === 3
              ? "Bình thường"
              : review.rating === 2
              ? "Chưa hài lòng"
              : "Rất không hài lòng"}
          </span>
        </div>

        {/* Technician info tag if available */}
        {review.technicianUsername && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs">
            <User className="w-3.5 h-3.5 text-emerald-600" />
            <span>Thợ thi công: <strong className="text-slate-900">@{review.technicianUsername}</strong></span>
          </div>
        )}

        {/* 1. Đánh giá riêng từng dịch vụ & đội thợ (nếu có) */}
        {serviceReviews.length > 0 && (
          <div className="space-y-2 pt-1">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>Đánh giá từng hạng mục dịch vụ:</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {serviceReviews.map((sr, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white/90 rounded-2xl border border-emerald-100 text-xs space-y-1 shadow-2xs"
                >
                  {sr.raw ? (
                    <p className="text-slate-700">{sr.raw}</p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-1.5">
                        <strong className="text-slate-900 font-bold truncate">
                          {sr.serviceName}
                        </strong>
                        <span className="text-amber-500 font-bold flex items-center gap-0.5 shrink-0 text-xs">
                          {sr.rating} <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <User className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Đội thợ: <strong className="text-slate-800 font-medium">{sr.technician}</strong></span>
                      </div>
                      {sr.comment && (
                        <p className="text-[11px] text-slate-600 italic bg-slate-50 p-1.5 rounded-lg border border-slate-100 mt-1">
                          &ldquo;{sr.comment}&rdquo;
                        </p>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Nhận xét & Góp ý chung */}
        {generalFeedback ? (
          <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 text-xs text-slate-700 leading-relaxed space-y-1">
            {serviceReviews.length > 0 && (
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Góp ý chung:
              </span>
            )}
            <p className="whitespace-pre-wrap font-medium">{generalFeedback}</p>
          </div>
        ) : !serviceReviews.length ? (
          <p className="text-xs text-slate-400 italic">Khách hàng không để lại bình luận chữ.</p>
        ) : null}

        {/* 3. Điểm ấn tượng nổi bật (Quick tags) */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {tags.map((tag, tIdx) => (
              <span
                key={tIdx}
                className="text-[10.5px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-lg flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>{tag}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-[11px] text-emerald-700 bg-emerald-100/60 px-3 py-2 rounded-xl">
        <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
        <span>Đánh giá của bạn đã được ghi nhận và cập nhật vào hồ sơ chất lượng của đội thợ!</span>
      </div>
    </div>
  );
}
