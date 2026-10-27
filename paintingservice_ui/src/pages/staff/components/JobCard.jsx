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
      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-slate-400 hover:shadow-sm transition flex flex-col justify-between space-y-4 cursor-pointer"
    >
      <div className="space-y-3.5">
        {/* 1. Header Card: Mã đơn (#ĐH-...) + Ngày giờ hẹn + Badge Trạng Thái Tiếng Việt */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono font-bold text-xs bg-[#1E3A8A] text-white px-2.5 py-1 rounded-md shadow-2xs">
              #ĐH-{job.id}
            </span>
            {appointmentStr && (
              <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md flex items-center gap-1.5 border border-slate-200">
                <Calendar className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>{appointmentStr}</span>
              </span>
            )}
          </div>
          <StatusBadge status={status} />
        </div>

        {/* 2. Body Card: Khách hàng, SĐT, Địa chỉ */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" strokeWidth={1.5} />
            <p className="font-semibold text-slate-900 leading-snug line-clamp-2" title={job.address}>
              {job.address || "Địa chỉ theo công trình"}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 text-slate-600">
            <div className="flex items-center gap-1.5 truncate">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
              <span>Khách hàng: <strong className="text-slate-900">{job.customerName || "Khách hàng"}</strong></span>
            </div>
            {job.customerPhone && (
              <a
                href={`tel:${job.customerPhone}`}
                onClick={(e) => e.stopPropagation()}
                className="font-mono font-semibold text-[11px] text-slate-800 bg-white hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-300 flex items-center gap-1 transition shrink-0"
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
            Hạng mục thi công ({allServices.length > 0 ? allServices.length : 1} gói)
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
                {job.serviceName || "Dịch vụ sơn thi công"}
              </span>
            )}
          </div>
        </div>

        {/* 4. Giá trị đơn / Thù lao dự kiến thợ nhận */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-600 font-medium flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
            <span>Thù lao dự kiến:</span>
          </span>
          <strong className="font-mono text-amber-800 font-bold text-sm">
            {formatMoney(myWage)}
          </strong>
        </div>
      </div>

      {/* 5. Footer Card: Nút thao tác chính bằng Tiếng Việt khớp trạng thái */}
      <div className="pt-2 border-t border-slate-200 space-y-2" onClick={(e) => e.stopPropagation()}>
        {canAccept && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onAccept?.(job.id)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" strokeWidth={1.75} />
              <span>Nhận việc ngay</span>
            </button>
            {canReject && (
              <button
                type="button"
                onClick={() => onReject?.(job.id)}
                className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-600 font-semibold border border-slate-300 transition text-xs flex items-center justify-center gap-1 cursor-pointer"
                title="Từ chối công việc"
              >
                <XCircle className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                <span>Từ chối</span>
              </button>
            )}
          </div>
        )}

        {canStart && (
          <button
            type="button"
            onClick={() => onStart?.(job)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" strokeWidth={1.75} />
            <span>Bắt đầu thi công</span>
          </button>
        )}

        {canComplete && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onViewDetail?.(job)}
              className="flex-1 py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-300 transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
              <span>Cập nhật tiến độ</span>
            </button>
            <button
              type="button"
              onClick={() => onComplete?.(job.id)}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
              <span>Báo hoàn thành</span>
            </button>
          </div>
        )}

        {isWaitingAcceptance && (
          <div className="text-center text-indigo-900 font-semibold text-xs bg-indigo-50 border border-indigo-200 rounded-xl py-2.5 flex items-center justify-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-600" strokeWidth={1.5} />
            <span>Đã báo xong - Chờ nghiệm thu</span>
          </div>
        )}

        {isDone && (
          <div className="text-center text-emerald-800 font-semibold text-xs bg-emerald-50 border border-emerald-200 rounded-xl py-2.5 flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />
            <span>Đã hoàn thành - Quyết toán thù lao</span>
          </div>
        )}

        {isCancelled && (
          <div className="text-center text-rose-800 font-semibold text-xs bg-rose-50 rounded-xl py-2 border border-rose-200 flex items-center justify-center gap-1.5">
            <XCircle className="w-4 h-4 text-rose-600" strokeWidth={1.5} />
            <span>{status === "WORKER_REJECTED" ? "Đã từ chối nhận việc" : "Đã hủy đơn"}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onViewDetail?.(job)}
          className="w-full py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold border border-slate-200 text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
          <span>Xem chi tiết</span>
        </button>
      </div>
    </div>
  );
}