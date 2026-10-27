import React from "react";
import {
  Calendar,
  FileText,
  User,
  Phone,
  MapPin,
  Wallet,
  Check,
  X,
  Award,
  Eye,
  Clock,
  Layers,
} from "lucide-react";
import StatusBadge from "../../../../components/common/StatusBadge";
import { formatMoney } from "../../../../util/formatters";
import { formatDate, getItemPriceInfo, calculateFinancials, calculateStaffWage } from "../../../../util/orderFlowUtils";
import { parseHanoiAddress } from "../../../../data/hanoiLocations";

/**
 * Grid View các công việc Khảo sát & Giám sát thi công
 * - Chuẩn hóa theo Requirement 3: Header (#ĐH-...), Body (khách, sđt, địa chỉ, tags phẳng), Footer (nút thao tác)
 * - 100% Monochrome Icons (strokeWidth=1.5 / 1.75, neutral colors)
 */
export default function SurveyJobsGrid({
  paginatedJobs,
  detailsMap,
  openModal,
  handleAcceptJob,
  handleRejectJob,
  handleSupervisorAccept,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {paginatedJobs.map((job) => {
        const detail = detailsMap[job.id] || null;
        const status = job.status || "PENDING";
        const canAccept = ["PENDING", "SURVEY_ASSIGNED"].includes(status);
        const canReport = ["ACCEPTED", "SURVEYING"].includes(status);
        const canDailyReport = ["CONTRACT_APPROVED", "ASSIGNED", "PROCESSING"].includes(status);

        // Danh sách dịch vụ
        const allServices = job.bookingServices || [];
        const activeServices = allServices.filter((s) => !s.cancelled);
        const completedCount = activeServices.filter((s) => s.technicianCompleted).length;
        const acceptedCount = activeServices.filter((s) => s.supervisorAccepted).length;
        const allCompleted =
          activeServices.length > 0
            ? completedCount === activeServices.length
            : status === "WORKER_COMPLETED";
        const allAccepted =
          activeServices.length > 0
            ? acceptedCount === activeServices.length
            : Boolean(detail?.supervisorAccepted);
        const canSupervisorAccept =
          (status === "WORKER_COMPLETED" || (activeServices.length > 0 && allCompleted)) && !allAccepted;

        const parsed = parseHanoiAddress(job.address);
        const wageInfo = calculateStaffWage(job, null, "ROLE_SURVEYOR");
        const supervisorFee = wageInfo.amount;
        const isWageDraft = wageInfo.isDraft;
        const totalContract = wageInfo.totalContract;

        // Format ngày giờ hẹn dd/MM/yyyy - HH:mm
        const appointmentStr = (() => {
          if (!job.appointmentDate) return null;
          const dateFormatted = formatDate(job.appointmentDate);
          const timeFormatted = job.appointmentTime ? ` - ${job.appointmentTime.slice(0, 5)}` : "";
          return `${dateFormatted}${timeFormatted}`;
        })();

        return (
          <div
            key={job.id}
            onClick={() => openModal(job, "view")}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-slate-400 hover:shadow-sm transition flex flex-col justify-between cursor-pointer space-y-4"
          >
            <div className="space-y-3.5">
              {/* 1. Header Card: Mã đơn (#ĐH-...) + Ngày giờ hẹn + Badge Trạng Thái */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-xs bg-[#1E3A8A] text-white px-2.5 py-1 rounded-md">
                    #ĐH-{job.id}
                  </span>

                  {appointmentStr && (
                    <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md flex items-center gap-1.5 border border-slate-200">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                      <span>{appointmentStr}</span>
                    </span>
                  )}

                  {parsed.district && (
                    <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      {parsed.district}
                    </span>
                  )}
                </div>

                <StatusBadge status={status} />
              </div>

              {/* 2. Body Card: Tên khách hàng, SĐT, Địa chỉ công trình */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <p className="font-semibold text-slate-900 leading-snug line-clamp-2" title={job.address}>
                    {job.address || "Địa chỉ công trình"}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 text-slate-600">
                  <div className="flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                    <span>Khách: <strong className="text-slate-900">{job.customerName || "Khách hàng"}</strong></span>
                  </div>
                  {job.customerPhone && (
                    <a
                      href={`tel:${job.customerPhone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono font-semibold text-[11px] text-slate-800 bg-white hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-300 shrink-0 flex items-center gap-1 transition"
                      title="Gọi khách hàng"
                    >
                      <Phone className="w-3 h-3 text-slate-500" strokeWidth={1.5} />
                      <span>{job.customerPhone}</span>
                    </a>
                  )}
                </div>
              </div>

              {/* 3. Danh sách gói dịch vụ khách đặt (Thẻ Tag/Badge phẳng, đơn sắc) */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Hạng mục công việc ({allServices.length > 0 ? allServices.length : 1} gói)
                </span>

                <div className="flex flex-wrap gap-1.5">
                  {allServices.length > 0 ? (
                    allServices.map((bs, idx) => {
                      const area = bs.actualArea || bs.estimatedArea;
                      const isCancelled = Boolean(bs.cancelled);

                      return (
                        <span
                          key={bs.id || idx}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border ${
                            isCancelled
                              ? "bg-slate-100 text-slate-400 border-slate-200 line-through"
                              : "bg-white text-slate-800 border-slate-300 font-medium"
                          }`}
                        >
                          <span>{bs.serviceName || `Gói #${idx + 1}`}</span>
                          {area && <span>({area}m²)</span>}
                          {isCancelled && <span className="text-[10px] no-underline font-normal">(Đã hủy)</span>}
                        </span>
                      );
                    })
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs bg-white text-slate-800 border border-slate-300 font-medium">
                      {job.serviceName || "Dịch vụ sơn chính"}
                    </span>
                  )}
                </div>
              </div>

              {/* 4. Thù lao Giám sát (10% Quỹ nhân công thuần) & Tổng giá trị sau thương lượng */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs flex-wrap gap-2">
                <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                  <Wallet className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                  <span>Thù lao giám sát (10%):</span>
                  {isWageDraft ? (
                    <span className="font-semibold text-slate-500 italic bg-white px-2 py-0.5 rounded border border-slate-200">
                      Chưa chốt báo giá
                    </span>
                  ) : (
                    <strong className="font-mono text-[#F59E0B] font-bold">
                      {formatMoney(supervisorFee)}
                    </strong>
                  )}
                </div>
                {totalContract > 0 && (
                  <span className="text-slate-500 font-mono text-xs">
                    Tổng đơn: {formatMoney(totalContract)}
                  </span>
                )}
              </div>
            </div>

            {/* 5. Footer Card: Nút thao tác chính Tiếng Việt ăn khớp trạng thái */}
            <div
              className="pt-3 border-t border-slate-200 flex items-center gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              {canAccept && (
                <>
                  <button
                    type="button"
                    onClick={() => handleAcceptJob(job.id)}
                    className="flex-1 py-2 px-3 bg-[#F59E0B] hover:bg-[#D97706] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Nhận khảo sát</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectJob(job.id)}
                    className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer"
                    title="Từ chối lịch khảo sát"
                  >
                    <X className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                  </button>
                </>
              )}

              {canReport && (
                <button
                  type="button"
                  onClick={() => openModal(job, "report")}
                  className="flex-1 py-2 px-3 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Lập biên bản khảo sát</span>
                </button>
              )}

              {canDailyReport && (
                <button
                  type="button"
                  onClick={() => openModal(job, "daily")}
                  className="flex-1 py-2 px-3 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Cập nhật tiến độ</span>
                </button>
              )}

              {canSupervisorAccept && (
                <button
                  type="button"
                  onClick={() => handleSupervisorAccept(job.id)}
                  className="flex-1 py-2 px-3 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Award className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Nghiệm thu công trình</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openModal(job, "view")}
                className="py-2 px-3 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1 border border-slate-200"
              >
                <Eye className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>Xem chi tiết</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
