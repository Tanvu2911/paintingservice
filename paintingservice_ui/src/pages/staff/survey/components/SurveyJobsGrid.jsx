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
        const hasSurveyReport = Boolean(
          detail?.surveyNote || detail?.materialNote || detail?.materialShortage || job.latestDetail?.surveyNote
        );
        const hasTech = Boolean(
          job.technicianName ||
          job.preferredTechnicianName ||
          (job.bookingServices || []).some((s) => s.technicianAccepted || s.technicianId)
        );
        const isConstructionPhase =
          ["DEPOSIT_CONFIRMED", "CONTRACT_APPROVED", "ASSIGNED", "PROCESSING"].includes(status) ||
          (status === "ACCEPTED" && (hasSurveyReport || Boolean(job.depositPaid || job.depositConfirmed) || hasTech));

        const canDailyReport = isConstructionPhase && !["COMPLETED", "PAID_TO_STAFF", "CANCELLED"].includes(status);
        const canReport = !isConstructionPhase && ["ACCEPTED", "SURVEYOR_ACCEPTED", "SURVEYING", "WAITING_ADMIN_QUOTE"].includes(status);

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
            className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#1E3A8A]/50 hover:shadow-xs transition flex flex-col justify-between cursor-pointer space-y-3"
          >
            <div className="space-y-2.5">
              {/* Dòng 1: Mã đơn + Badge trạng thái Tiếng Việt + Thời gian hẹn */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-xs bg-[#1E3A8A] text-white px-2 py-0.5 rounded">
                    #ĐH-{job.id}
                  </span>
                  <StatusBadge status={status} />
                </div>

                {appointmentStr && (
                  <span className="text-[11px] font-medium text-slate-600 bg-slate-50 px-2 py-0.5 rounded-md flex items-center gap-1 border border-slate-200">
                    <Calendar className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                    <span>{appointmentStr}</span>
                  </span>
                )}
              </div>

              {/* Dòng 2: Tên khách hàng + Quận/Huyện địa chỉ */}
              <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                <div className="flex items-center gap-1.5 min-w-0">
                  <User className="w-3.5 h-3.5 text-blue-600 shrink-0" strokeWidth={1.5} />
                  <span className="text-slate-400 shrink-0">Khách:</span>
                  <strong className="text-slate-900 font-bold truncate max-w-[120px]">
                    {job.customerName || "Khách hàng"}
                  </strong>
                  {job.customerPhone && (
                    <a
                      href={`tel:${job.customerPhone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono font-semibold text-[11px] text-blue-700 hover:underline flex items-center gap-0.5 bg-blue-50 px-1.5 py-0.2 rounded"
                      title="Gọi khách hàng"
                    >
                      <Phone className="w-2.5 h-2.5" />
                      <span>{job.customerPhone}</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1 text-slate-600 truncate max-w-[200px]" title={job.address}>
                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{parsed.district ? `${parsed.district} • ${job.address}` : (job.address || "Hà Nội")}</span>
                </div>
              </div>

              {/* Dòng 3: Pills/Badges tổng hợp ([2 gói dịch vụ], [Sơn nội thất...]) kèm thù lao dự kiến */}
              <div className="flex items-center justify-between gap-2 text-xs flex-wrap pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <span className="text-[10.5px] font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                    {activeServices.length || 1} gói dịch vụ
                  </span>
                  <span className="text-[10.5px] text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md truncate max-w-[180px]">
                    {activeServices.length > 0
                      ? activeServices.map((s) => s.serviceName).slice(0, 2).join(", ") + (activeServices.length > 2 ? "..." : "")
                      : (job.serviceName || "Sơn nhà")}
                  </span>
                </div>

                <div className="flex items-center gap-1 font-mono text-xs shrink-0">
                  <Wallet className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={1.5} />
                  {isWageDraft ? (
                    <span className="text-[10.5px] text-slate-400 italic">Chờ dự toán</span>
                  ) : (
                    <strong className="text-[#D97706] font-bold">
                      {formatMoney(supervisorFee)}
                    </strong>
                  )}
                </div>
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
                  <span>{hasSurveyReport ? "Sửa biên bản" : "Lập biên bản khảo sát"}</span>
                </button>
              )}

              {canDailyReport && (
                <button
                  type="button"
                  onClick={() => openModal(job, "daily")}
                  className="flex-1 py-2 px-3 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl text-xs font-semibold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Báo cáo ngày</span>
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
