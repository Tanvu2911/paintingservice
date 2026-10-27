import React from "react";
import { Check } from "lucide-react";
import { ORDER_STAGES, getActiveStageIndex } from "../../util/orderFlowUtils";

export default function OrderStepper({
  status,
  booking = null,
  compact = false,
  title = "Tiến trình thực hiện công trình",
  className = "",
}) {
  const activeStage = getActiveStageIndex(status, booking);
  const isCompletedAll =
    status === "COMPLETED" ||
    status === "PAID_TO_STAFF" ||
    Boolean(booking?.finalPaid || booking?.paymentStatus === "FULLY_PAID");
  const isCancelled = status === "CANCELLED" || status === "REJECTED";

  const currentStageObj = ORDER_STAGES[activeStage] || ORDER_STAGES[0];

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-2xs transition-all ${
        compact ? "p-3 sm:p-3.5 space-y-2.5" : "p-4 sm:p-5 space-y-3.5"
      } ${className}`}
    >
      {/* Header bar: Tiêu đề & Nhãn giai đoạn hiện tại */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              isCancelled
                ? "bg-rose-500"
                : isCompletedAll
                ? "bg-emerald-500"
                : "bg-amber-500 animate-pulse"
            }`}
          ></span>
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
            {title}
          </h3>
        </div>
        <span
          className={`text-[11px] font-bold px-3 py-0.5 rounded-full border ${
            isCancelled
              ? "bg-rose-50 text-rose-700 border-rose-200"
              : isCompletedAll
              ? "bg-emerald-50 text-emerald-800 border-emerald-200 font-black"
              : "bg-amber-50 text-amber-800 border-amber-300 font-black"
          }`}
        >
          {isCancelled
            ? "Đơn đã kết thúc"
            : isCompletedAll
            ? "Hoàn tất 6/6 giai đoạn"
            : `Bước ${activeStage + 1}/6: ${currentStageObj.title.replace(/^\d+\.\s*/, "")}`}
        </span>
      </div>

      {/* Linear Stepper Track: Tuyến tính, thanh thoát, màu cam nổi bật cho bước đang đến */}
      <div className="overflow-x-auto no-scrollbar pt-1 pb-1">
        <div className="min-w-[520px] sm:min-w-0">
          <div className="flex items-center justify-between relative px-2">
            {ORDER_STAGES.map((stg, idx) => {
              const isPassed = isCompletedAll ? true : idx < activeStage;
              const isCurrent = !isCompletedAll && idx === activeStage;
              const isFirst = idx === 0;

              return (
                <React.Fragment key={stg.id}>
                  {/* Connecting Line trước node (nếu không phải node đầu) */}
                  {!isFirst && (
                    <div className="flex-1 h-1 relative mx-1.5 self-center -translate-y-3">
                      <div className="absolute inset-0 bg-slate-200 rounded-full" />
                      <div
                        className={`absolute inset-0 rounded-full transition-all duration-300 ${
                          isPassed
                            ? "bg-[#1E3A8A]"
                            : isCurrent
                            ? "bg-gradient-to-r from-[#1E3A8A] to-amber-500"
                            : "bg-transparent"
                        }`}
                        style={{
                          width: isPassed || isCurrent ? "100%" : "0%",
                        }}
                      />
                    </div>
                  )}

                  {/* Step Node */}
                  <div className="flex flex-col items-center relative shrink-0">
                    {/* Circle Node: Đã qua = Xanh Navy (#1E3A8A), Bước đang đến = Cam (#F59E0B / amber-500), Chưa đến = Xám */}
                    <div
                      className={`rounded-full flex items-center justify-center font-bold transition-all duration-200 z-10 ${
                        compact ? "w-7 h-7 text-[11px]" : "w-8 h-8 text-xs"
                      } ${
                        isPassed
                          ? "bg-[#1E3A8A] text-white shadow-xs"
                          : isCurrent
                          ? "bg-amber-500 text-white shadow-md shadow-amber-500/30 ring-4 ring-amber-100 border-2 border-amber-400"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      {isPassed ? (
                        <Check className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} strokeWidth={2.5} />
                      ) : isCurrent ? (
                        <span className="font-black text-white">{idx + 1}</span>
                      ) : (
                        <span className="text-[11px] font-semibold">{idx + 1}</span>
                      )}
                    </div>

                    {/* Step Title & Badge */}
                    <div className="mt-1.5 text-center max-w-[80px] sm:max-w-[95px]">
                      <span
                        className={`text-[11px] block leading-tight truncate ${
                          isCurrent
                            ? "font-black text-amber-700"
                            : isPassed
                            ? "font-bold text-slate-800"
                            : "font-medium text-slate-400"
                        }`}
                        title={stg.title.replace(/^\d+\.\s*/, "")}
                      >
                        {stg.title.replace(/^\d+\.\s*/, "")}
                      </span>

                      {isCurrent && (
                        <span className="inline-block mt-0.5 text-[9px] font-black text-amber-800 bg-amber-100/90 border border-amber-300 px-1.5 py-0.2 rounded-full whitespace-nowrap shadow-2xs">
                          Đang xử lý
                        </span>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
