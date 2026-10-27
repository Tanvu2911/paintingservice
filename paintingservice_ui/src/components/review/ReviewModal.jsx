import React, { useState, useEffect } from "react";
import { Star, X, Sparkles, User, MessageSquare, Check, Layers } from "lucide-react";
import AxiosConfig from "../../util/AxiosConfig";

const RATING_DESCRIPTIONS = {
  1: { label: "Rất không hài lòng", color: "text-rose-600 bg-rose-50 border-rose-200" },
  2: { label: "Chưa hài lòng", color: "text-orange-600 bg-orange-50 border-orange-200" },
  3: { label: "Tạm ổn, đúng yêu cầu", color: "text-amber-600 bg-amber-50 border-amber-200" },
  4: { label: "Hài lòng, chất lượng tốt", color: "text-blue-600 bg-blue-50 border-blue-200" },
  5: { label: "Rất tuyệt vời, vượt mong đợi!", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
};

const QUICK_TAGS = [
  "Thi công đúng tiến độ",
  "Nước sơn mịn & đều màu",
  "Dọn dẹp sạch sẽ",
  "Thợ lịch sự & nhiệt tình",
  "Che chắn cẩn thận",
];

export default function ReviewModal({
  isOpen,
  onClose,
  booking,
  existingReview = null,
  showToast,
  onSuccess,
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Đánh giá chi tiết cho từng đội thợ / từng gói dịch vụ khác nhau
  const [serviceRatings, setServiceRatings] = useState({});
  const [serviceComments, setServiceComments] = useState({});

  const activeServices = (booking?.bookingServices || []).filter((s) => !s.cancelled);
  const hasMultipleServices = activeServices.length > 1;

  useEffect(() => {
    if (!isOpen) return;

    if (existingReview) {
      let raw = existingReview.comment || "";
      let extractedTags = [];
      let parsedServiceRatings = {};
      let parsedServiceComments = {};
      let mainComment = "";

      // 1. Tách [Điểm nổi bật]
      if (raw.includes("[Điểm nổi bật]:")) {
        const parts = raw.split("[Điểm nổi bật]:");
        raw = parts[0].trim();
        const tagStr = parts[1] || "";
        extractedTags = tagStr
          .split("•")
          .map((t) => t.trim())
          .filter(Boolean);
      }

      // 2. Tách [Đánh giá chi tiết từng đội thợ & dịch vụ]
      const separator = raw.includes("[Đánh giá chi tiết từng đội thợ & dịch vụ]:")
        ? "[Đánh giá chi tiết từng đội thợ & dịch vụ]:"
        : raw.includes("[Đánh giá từng dịch vụ & đội thợ]:")
        ? "[Đánh giá từng dịch vụ & đội thợ]:"
        : null;

      if (separator) {
        const parts = raw.split(separator);
        const afterHeader = parts[1] || "";

        if (afterHeader.includes("[Góp ý chung]:")) {
          const subParts = afterHeader.split("[Góp ý chung]:");
          const serviceLinesText = subParts[0].trim();
          mainComment = subParts[1]?.trim() || "";
          parseServiceLines(serviceLinesText, parsedServiceRatings, parsedServiceComments);
        } else {
          parseServiceLines(afterHeader, parsedServiceRatings, parsedServiceComments);
        }
      } else {
        mainComment = raw.trim();
      }

      setRating(existingReview.rating || 5);
      setComment(mainComment);
      setSelectedTags(extractedTags);
      setServiceRatings(parsedServiceRatings);
      setServiceComments(parsedServiceComments);
    } else {
      setRating(5);
      setComment("");
      setSelectedTags([]);

      const initialRatings = {};
      const initialComments = {};
      activeServices.forEach((s, idx) => {
        const key = s.id || s.serviceId || idx;
        initialRatings[key] = 5;
        initialComments[key] = "";
      });
      setServiceRatings(initialRatings);
      setServiceComments(initialComments);
    }
  }, [existingReview, isOpen, booking]);

  const parseServiceLines = (text, outRatings, outComments) => {
    const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("•"));
    lines.forEach((line) => {
      activeServices.forEach((s, idx) => {
        const key = s.id || s.serviceId || idx;
        const sName = s.serviceName || s.service?.name;
        const tName = s.technicianName;
        if ((sName && line.includes(sName)) || (tName && line.includes(tName))) {
          const starMatch = line.match(/(\d)\s*\/\s*5/);
          if (starMatch && starMatch[1]) {
            outRatings[key] = parseInt(starMatch[1], 10);
          }
          const commentMatch = line.split(" - ");
          if (commentMatch.length > 1) {
            outComments[key] = commentMatch.slice(1).join(" - ").trim();
          }
        }
      });
    });
  };

  if (!isOpen || !booking) return null;

  const activeRating = hoverRating || rating || 5;
  const currentDesc =
    RATING_DESCRIPTIONS[activeRating] ||
    RATING_DESCRIPTIONS[5] || {
      label: "Rất tuyệt vời, vượt mong đợi!",
      color: "text-emerald-700 bg-emerald-50 border-emerald-200",
    };

  const techNames = Array.from(
    new Set(
      (booking.bookingServices || [])
        .map((s) => s.technicianName)
        .filter(Boolean)
    )
  );
  const technicianName =
    techNames.length > 0
      ? techNames.map((t) => `@${t}`).join(", ")
      : booking.preferredTechnicianName
      ? `@${booking.preferredTechnicianName}`
      : "Đội thợ thi công";
  const serviceName = booking.serviceName || booking.service?.name || "Dịch vụ sơn sửa nhà";

  const handleToggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating || rating < 1 || rating > 5) {
      showToast?.("Vui lòng chọn số sao đánh giá (1 - 5 sao)", "warning");
      return;
    }

    setSubmitting(true);
    try {
      let fullComment = "";
      if (hasMultipleServices) {
        const serviceReviewLines = activeServices.map((s, idx) => {
          const key = s.id || s.serviceId || idx;
          const sName = s.serviceName || s.service?.name || `Gói #${idx + 1}`;
          const tName = s.technicianName ? `@${s.technicianName}` : "Đội thợ chỉ định";
          const sRating = serviceRatings[key] || rating;
          const sComment = serviceComments[key]?.trim();
          return `• ${sName} (${tName}): ${sRating}/5 ⭐${sComment ? ` - ${sComment}` : ""}`;
        });

        fullComment = `[Đánh giá chi tiết từng đội thợ & dịch vụ]:\n${serviceReviewLines.join("\n")}`;
      }

      if (comment.trim()) {
        if (fullComment) {
          fullComment += `\n\n[Góp ý chung]:\n${comment.trim()}`;
        } else {
          fullComment = comment.trim();
        }
      }

      if (selectedTags.length > 0) {
        const tagsString = selectedTags.join(" • ");
        if (fullComment) {
          fullComment += `\n\n[Điểm nổi bật]: ${tagsString}`;
        } else {
          fullComment = `[Điểm nổi bật]: ${tagsString}`;
        }
      }

      if (existingReview && existingReview.id) {
        await AxiosConfig.put(`/reviews/${existingReview.id}`, {
          rating,
          comment: fullComment,
        });
        showToast?.("Đã cập nhật đánh giá thành công!", "success");
      } else {
        await AxiosConfig.post("/reviews", {
          bookingId: booking.id,
          rating,
          comment: fullComment,
        });
        showToast?.("Cảm ơn bạn đã gửi đánh giá!", "success");
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Submit review error:", error);
      showToast?.(
        error.response?.data?.message || "Không thể gửi đánh giá, vui lòng thử lại sau!",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header Gọn Gàng */}
        <div className="relative bg-gradient-to-r from-[#1E3A8A] via-blue-900 to-slate-950 text-white px-5 py-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 text-amber-400 text-[10.5px] font-bold uppercase tracking-wider mb-0.5">
            <Sparkles className="w-3 h-3" />
            <span>{existingReview ? "Chỉnh sửa đánh giá" : "Đánh giá chất lượng"}</span>
          </div>

          <h2 className="text-base sm:text-lg font-black text-white">
            {existingReview ? "Cập nhật đánh giá công trình" : "Góp ý & Đánh giá dịch vụ"}
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-blue-100/90 mt-1">
            <span>Đơn hàng #{booking.id}</span>
            <span>•</span>
            <span className="truncate max-w-[200px]">{serviceName}</span>
            <span>•</span>
            <span className="text-amber-300 font-semibold truncate max-w-[150px]">
              Thợ: {technicianName}
            </span>
          </div>
        </div>

        {/* Modal Body Gọn Gàng */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 text-xs">
          {/* 1. Mức độ hài lòng tổng quan (Hàng ngang nhỏ gọn) */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 text-xs">Mức độ hài lòng:</span>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-0.5 hover:scale-120 transition-transform cursor-pointer outline-none"
                    title={`${star} sao`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= activeRating
                          ? "fill-amber-400 text-amber-400 drop-shadow-2xs"
                          : "text-slate-300 fill-slate-100"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold self-start sm:self-center ${currentDesc?.color}`}>
              <span>{currentDesc?.label}</span>
            </div>
          </div>

          {/* 2. Đánh giá riêng từng đội thợ / dịch vụ (nếu có nhiều dịch vụ) */}
          {hasMultipleServices && (
            <div className="space-y-2 pt-0.5">
              <label className="font-bold text-slate-800 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>Đánh giá chi tiết từng dịch vụ ({activeServices.length}):</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Tùy chọn</span>
              </label>

              <div className="space-y-2">
                {activeServices.map((srv, idx) => {
                  const key = srv.id || srv.serviceId || idx;
                  const sRating = serviceRatings[key] || 5;
                  const sComment = serviceComments[key] || "";
                  const sName = srv.serviceName || srv.service?.name || `Gói #${idx + 1}`;
                  const tName = srv.technicianName ? `@${srv.technicianName}` : "Đang giao thợ";

                  return (
                    <div
                      key={key}
                      className="bg-slate-50/90 rounded-xl border border-slate-200/80 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1 flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded bg-[#1E3A8A] text-white flex items-center justify-center text-[9px] font-black shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-900 text-xs truncate">
                            {sName}
                          </span>
                          <span className="text-[10.5px] text-slate-500 truncate">
                            ({tName})
                          </span>
                        </div>

                        {/* 5 sao nhỏ gọn */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() =>
                                setServiceRatings((prev) => ({ ...prev, [key]: star }))
                              }
                              className="p-0.5 cursor-pointer hover:scale-115 transition-transform"
                              title={`${star} sao cho ${sName}`}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  star <= sRating
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-slate-200 fill-slate-100"
                                }`}
                              />
                            </button>
                          ))}
                          <span className="text-[11px] font-bold text-slate-700 ml-1">
                            {sRating}★
                          </span>
                        </div>
                      </div>

                      {/* Input nhận xét ngắn 1 dòng */}
                      <input
                        type="text"
                        value={sComment}
                        onChange={(e) =>
                          setServiceComments((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder={`Góp ý riêng cho thợ ${sName}...`}
                        className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500"
                        maxLength={150}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Quick Tags */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Điểm ấn tượng:</span>
              <span className="text-[10.5px] text-slate-400 font-normal">Chọn nhanh</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition border cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200/80"
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Nhận xét chung */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 block flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>Góp ý &amp; Nhận xét chung:</span>
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ trải nghiệm thực tế về tay nghề thợ, tiến độ, dọn dẹp sau thi công..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition"
              maxLength={1000}
            />
          </div>

          {/* Modal Footer Gọn Gàng */}
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <Star className="w-3.5 h-3.5 fill-white text-white" />
                  <span>{existingReview ? "Cập nhật đánh giá" : "Gửi đánh giá"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
