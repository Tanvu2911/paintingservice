import React from "react";
import StatusBadge from "../../../components/common/StatusBadge";
import {
  MapPin,
  User,
  Calendar,
  Clock,
  Phone,
  Wallet,
  Eye,
  Check,
  XCircle,
  Play,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { formatMoney } from "../../../util/formatters";
import { formatDate, getItemPriceInfo, calculateFinancials, calculateStaffWage } from "../../../util/orderFlowUtils";
import { getTechWorkflowState } from "../../../util/technicianWorkflow";

/**
 * JobCard chuẩn hóa cho Đội thợ Kỹ thuật
 * - Header: Mã đơn (#ĐH-...), Ngày giờ hẹn, Badge Trạng Thái Tiếng Việt
 * - Body: Khách hàng, SĐT, Địa chỉ, Thẻ gói dịch vụ đơn sắc phẳng, Thù lao dự kiến
 * - Footer: Nút thao tác chính Tiếng Việt ăn khớp theo trạng thái
 * - 100% Monochrome Icons (strokeWidth=1.5 / 1.75, currentColor/neutral)
 */
export default function JobCard({
  job,
  onAccept,
  onReject,
  onStart,
  onComplete,
  onViewDetail,
  currentUser,
}) {
  const user = currentUser || JSON.parse(localStorage.getItem("user") || "{}");
  const {
    myStatus,
    canAccept,
    canReject,
    canStart,
    canComplete,
    isWaitingAcceptance,
    isDone,
    isCancelled,
  } = getTechWorkflowState(job, user);
  const status = myStatus || job.status || "";

  // Danh sách các gói dịch vụ
  const allServices = job.bookingServices || [];
  const activeServices = allServices.filter((s) => !s.cancelled);

  // Xác định các gói được giao cho thợ này
  const myAssignedServices = activeServices.filter(
    (s) =>
      (user?.id && s.technicianId && String(s.technicianId) === String(user.id)) ||
      (user?.username && s.technicianName?.toLowerCase() === user.username.toLowerCase())
  );

  const relevantServices = myAssignedServices.length > 0 ? myAssignedServices : activeServices;

  // Tính thù lao thực nhận của riêng thợ đó theo quỹ nhân công thuần 60%
  const wageInfo = calculateStaffWage(job, user, "ROLE_TECHNICIAN");
  const myWage = wageInfo.amount;

  // Format ngày giờ hẹn dd/MM/yyyy - HH:mm
  const appointmentStr = (() => {
    const d = job.expectedStartDate || job.appointmentDate;
    if (!d) return null;
    const dateFormatted = formatDate(d);
    const timeFormatted = job.appointmentTime ? ` - ${job.appointmentTime.slice(0, 5)}` : "";
    return `${dateFormatted}${timeFormatted}`;
  })();

  return (
    <div
      onClick={() => onViewDetail?.(job)}
      className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs hover:border-slate-400 hover:shadow-xs transition flex flex-col justify-between space-y-3 cursor-pointer"
    >
      <div className="space-y-2.5">
        {/* Dòng 1: Mã đơn (#ĐH-...) + Badge Trạng Thái Tiếng Việt + Ngày giờ hẹn */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-xs bg-[#1E3A8A] text-white px-2 py-0.5 rounded shadow-2xs">
              #ĐH-{job.id}
            </span>
            {appointmentStr && (
              <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1 border border-slate-200">
                <Calendar className="w-3 h-3 text-slate-500" strokeWidth={1.5} />
                <span>{appointmentStr}</span>
              </span>
            )}
          </div>
          <StatusBadge status={status} />
        </div>

        {/* Dòng 2: Tên khách hàng + SĐT + Địa chỉ rút gọn */}
        <div className="flex items-start justify-between gap-2 text-xs">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-medium text-slate-900 truncate">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
              <span className="truncate">{job.customerName || "Khách hàng"}</span>
              {job.customerPhone && (
                <a
                  href={`tel:${job.customerPhone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-[11px] text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200 ml-1 inline-flex items-center gap-0.5"
                >
                  <Phone className="w-2.5 h-2.5 text-slate-400" strokeWidth={1.5} />
                  <span>{job.customerPhone}</span>
                </a>
              )}
            </div>
            <div className="flex items-center gap-1 text-slate-500 mt-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
              <span className="truncate" title={job.address}>
                {job.address || "Địa chỉ công trình"}
              </span>
            </div>
          </div>
        </div>

        {/* Dòng 3: Pills tổng hợp gói dịch vụ + Thù lao dự kiến */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[11px]">
              {relevantServices.length} gói thi công
            </span>
            {relevantServices.slice(0, 2).map((bs, idx) => (
              <span
                key={bs.id || idx}
                className="text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] truncate max-w-[140px]"
                title={bs.serviceName}
              >
                {bs.serviceName || `Gói #${idx + 1}`}
              </span>
            ))}
            {relevantServices.length > 2 && (
              <span className="text-slate-400 text-[11px]">+{relevantServices.length - 2}</span>
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] text-slate-400 block leading-tight">Thù lao:</span>
            <strong className="font-mono text-amber-700 font-bold text-xs">
              {formatMoney(myWage)}
            </strong>
          </div>
        </div>
      </div>

      {/* Dòng 4: Nút thao tác chính gọn gàng */}
      <div className="pt-2 border-t border-slate-100 space-y-1.5" onClick={(e) => e.stopPropagation()}>
        {canAccept && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onAccept?.(job.id)}
              className="flex-1 py-1.5 px-3 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold text-xs shadow-2xs transition flex items-center justify-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Nhận việc ngay</span>
            </button>
            {canReject && (
              <button
                type="button"
                onClick={() => onReject?.(job.id)}
                className="py-1.5 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 font-semibold border border-slate-200 transition text-xs flex items-center justify-center gap-1 cursor-pointer"
                title="Từ chối công việc"
              >
                <XCircle className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                <span>Từ chối</span>
              </button>
            )}
          </div>
        )}

        {canStart && (
          <button
            type="button"
            onClick={() => onStart?.(job)}
            className="w-full py-1.5 px-3 rounded-lg bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Bắt đầu thi công</span>
          </button>
        )}

        {canComplete && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onViewDetail?.(job)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition flex items-center justify-center gap-1 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
              <span>Tiến độ</span>
            </button>
            <button
              type="button"
              onClick={() => onComplete?.(job.id)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-2xs transition flex items-center justify-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Báo hoàn thành</span>
            </button>
          </div>
        )}

        {isWaitingAcceptance && (
          <div className="text-center text-indigo-900 font-medium text-xs bg-indigo-50 border border-indigo-200 rounded-lg py-1.5 flex items-center justify-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-600" strokeWidth={1.5} />
            <span>Đã báo xong - Chờ nghiệm thu</span>
          </div>
        )}

        {isDone && (
          <div className="text-center text-emerald-800 font-medium text-xs bg-emerald-50 border border-emerald-200 rounded-lg py-1.5 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.5} />
            <span>Đã hoàn thành</span>
          </div>
        )}

        {isCancelled && (
          <div className="text-center text-rose-800 font-medium text-xs bg-rose-50 rounded-lg py-1.5 border border-rose-200 flex items-center justify-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-600" strokeWidth={1.5} />
            <span>{status === "WORKER_REJECTED" ? "Đã từ chối việc" : "Đã hủy đơn"}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onViewDetail?.(job)}
          className="w-full py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 font-semibold border border-slate-200 text-xs flex items-center justify-center gap-1 transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
          <span>Chi tiết đơn</span>
        </button>
      </div>
    </div>
  );
}