import React from "react";
import {
  Calendar,
  FileText,
  User,
  Phone,
  Wrench,
  MapPin,
  Wallet,
  Check,
  X,
  Award,
  Eye,
} from "lucide-react";
import StatusBadge from "../../../../components/common/StatusBadge";
import { formatMoney } from "../../../../util/formatters";
import { formatDate, calculateStaffWage } from "../../../../util/orderFlowUtils";
import { parseHanoiAddress } from "../../../../data/hanoiLocations";

/**
 * Table View cho Giám sát viên
 * - Đơn sắc monochrome icons (strokeWidth=1.5 / 1.75)
 * - Không emoji, hiển thị chuẩn Tiếng Việt
 */
export default function SurveyJobsTable({
  paginatedJobs,
  detailsMap,
  openModal,
  handleAcceptJob,
  handleRejectJob,
  handleSupervisorAccept,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/80 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <th className="py-3 px-4">Mã &amp; Dịch vụ</th>
              <th className="py-3 px-4">Khách hàng</th>
              <th className="py-3 px-4">Địa chỉ &amp; Khu vực</th>
              <th className="py-3 px-4">Thù lao giám sát</th>
              <th className="py-3 px-4">Trạng thái</th>
              <th className="py-3 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedJobs.map((job) => {
              const detail = detailsMap[job.id] || null;
              const status = job.status || "PENDING";
              const canAccept = ["PENDING", "SURVEY_ASSIGNED"].includes(status);
              const canReport = ["ACCEPTED", "SURVEYING"].includes(status);
              const hasSurveyReport = Boolean(
                detail?.surveyNote || detail?.materialNote || detail?.materialShortage
              );
              const canDailyReport = ["CONTRACT_APPROVED", "ASSIGNED", "PROCESSING"].includes(status);
              const allServices = job.bookingServices || [];
              const services = allServices.filter((s) => !s.cancelled);
              const hasMulti = services.length > 0;
              const completedCount = services.filter((s) => s.technicianCompleted).length;
              const acceptedCount = services.filter((s) => s.supervisorAccepted).length;
              const pendingAcceptCount = services.filter((s) => s.technicianCompleted && !s.supervisorAccepted).length;
              const allCompleted = hasMulti ? completedCount === services.length : status === "WORKER_COMPLETED";
              const allAccepted = hasMulti ? acceptedCount === services.length : Boolean(detail?.supervisorAccepted);
              const canSupervisorAccept = (status === "WORKER_COMPLETED" || (hasMulti && allCompleted)) && !allAccepted;

              const hasTeam = job.technicianName || job.preferredTechnicianName;
              const parsed = parseHanoiAddress(job.address);
              const wageInfo = calculateStaffWage(job, null, "ROLE_SURVEYOR");
              const supervisorPayout = wageInfo.amount;
              const isWageDraft = wageInfo.isDraft;
              const totalContract = wageInfo.totalContract;

              return (
                <tr
                  key={job.id}
                  className="hover:bg-slate-50/80 transition group cursor-pointer"
                  onClick={() => openModal(job, "view")}
                >
                  {/* 1. Mã đơn & Dịch vụ */}
                  <td className="py-3.5 px-4 align-middle">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="font-mono text-slate-900 group-hover:text-slate-700 transition">
                        #ĐH-{job.id}
                      </span>
                      {hasMulti ? (
                        <span className="text-slate-800 font-semibold bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                          {services.length} hạng mục khảo sát
                        </span>
                      ) : (
                        <span className="text-slate-800 truncate max-w-[150px]" title={job.serviceName || "Khảo sát sơn"}>
                          {job.serviceName || "Khảo sát sơn"}
                        </span>
                      )}
                    </div>
                    {/* Visual Badges cho các gói dịch vụ */}
                    {allServices.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1 max-w-xs">
                        {allServices.map((bs, idx) => {
                          const isC = Boolean(bs.cancelled);
                          const area = bs.actualArea || bs.estimatedArea;
                          return (
                            <span
                              key={bs.id || idx}
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                                isC
                                  ? "bg-slate-100 text-slate-400 border-slate-200 line-through"
                                  : "bg-white text-slate-800 border-slate-200"
                              }`}
                            >
                              <span>{bs.serviceName}</span>
                              {area && !isC && (
                                <span className="font-mono text-[9px] bg-slate-100 text-slate-700 px-1 rounded">
                                  {area}m²
                                </span>
                              )}
                              {isC && <span className="text-[9px] text-slate-400 no-underline">(Đã hủy)</span>}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="text-[10.5px] text-slate-500 mt-1 flex items-center gap-1 flex-wrap">
                      <Calendar className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.5} />
                      <span>
                        {job.appointmentDate ? (
                          <>
                            <span>{formatDate(job.appointmentDate)}</span>
                            {job.appointmentTime && (
                              <span className="text-slate-700 font-mono ml-1 font-semibold bg-slate-100 px-1 py-0.2 rounded text-[10px] border border-slate-200">
                                {job.appointmentTime.slice(0, 5)}
                              </span>
                            )}
                          </>
                        ) : (
                          "Chưa đặt lịch hẹn"
                        )}
                      </span>
                    </div>
                    {hasSurveyReport && (
                      <div className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded mt-1 border border-slate-200">
                        <FileText className="w-2.5 h-2.5 text-slate-500" strokeWidth={1.5} />
                        <span>Đã có biên bản khảo sát</span>
                      </div>
                    )}
                  </td>

                  {/* 2. Khách hàng & Đội thợ */}
                  <td className="py-3.5 px-4 align-middle">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                      <span>{job.customerName || "Khách hàng"}</span>
                    </div>
                    {job.customerPhone && (
                      <div className="text-[10.5px] text-slate-600 mt-1 flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.5} />
                        <a
                          href={`tel:${job.customerPhone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-slate-900 hover:underline font-semibold"
                        >
                          {job.customerPhone}
                        </a>
                      </div>
                    )}

                    {/* Hiển thị tiến độ đội thợ đa dịch vụ */}
                    {hasMulti ? (
                      <div className="mt-1 space-y-0.5">
                        <div className="text-[10px] text-slate-600 flex items-center gap-1">
                          <Wrench className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                          <span>{services.length} hạng mục thi công</span>
                        </div>
                        {pendingAcceptCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-800 bg-slate-100 border border-slate-300 px-1.5 py-0.5 rounded">
                            {pendingAcceptCount} gói chờ nghiệm thu
                          </span>
                        ) : allAccepted && services.length > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-300">
                            Đã nghiệm thu {services.length}/{services.length}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 block">
                            Tiến độ: {completedCount}/{services.length} gói xong
                          </span>
                        )}
                      </div>
                    ) : hasTeam ? (
                      <div className="text-[10px] text-slate-600 mt-1 flex items-center gap-1">
                        <Wrench className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                        <span className="truncate max-w-[130px]" title={job.technicianName || job.preferredTechnicianName}>
                          Thợ: {job.technicianName || job.preferredTechnicianName}
                        </span>
                      </div>
                    ) : null}
                  </td>

                  {/* 3. Địa chỉ & Khu vực */}
                  <td className="py-3.5 px-4 align-middle">
                    <div className="flex items-start gap-1 text-slate-700 max-w-[220px]" title={job.address}>
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span className="line-clamp-2 leading-relaxed text-[11.5px]">
                        {job.address || "—"}
                      </span>
                    </div>
                    {job.description && (
                      <div className="mt-1 text-[10.5px] text-slate-500 italic line-clamp-1 max-w-[220px]" title={job.description}>
                        Ghi chú: "{job.description}"
                      </div>
                    )}
                    {parsed.district && (
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold text-[10px] border border-slate-200">
                        {parsed.district}
                      </span>
                    )}
                  </td>

                  {/* 4. Thù lao giám sát */}
                  <td className="py-3.5 px-4 align-middle">
                    {isWageDraft ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-500 font-semibold text-xs border border-slate-200">
                        Chưa chốt báo giá
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-900 font-bold text-xs font-mono border border-slate-200">
                        <Wallet className="w-3.5 h-3.5 text-slate-500 shrink-0" strokeWidth={1.5} />
                        <span>{formatMoney(supervisorPayout)}</span>
                      </div>
                    )}
                    {totalContract > 0 ? (
                      <div className="text-[10.5px] text-slate-500 mt-1 font-medium flex items-center gap-1">
                        <span>Tổng đơn:</span>
                        <span className="font-mono font-semibold text-slate-700">{formatMoney(totalContract)}</span>
                      </div>
                    ) : (
                      <div className="text-[10.5px] text-slate-400 italic mt-1">Chưa có dự toán</div>
                    )}
                  </td>

                  {/* 5. Trạng thái */}
                  <td className="py-3.5 px-4 align-middle">
                    <StatusBadge status={status} />
                  </td>

                  {/* 6. Thao tác */}
                  <td className="py-3.5 px-4 align-middle text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {canAccept && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAcceptJob(job.id)}
                            className="px-3 py-1.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold transition shadow-xs cursor-pointer flex items-center gap-1 text-xs"
                            title="Nhận việc khảo sát"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Nhận việc</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectJob(job.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-semibold transition cursor-pointer flex items-center gap-1 text-xs"
                            title="Từ chối nhận việc"
                          >
                            <X className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                            <span>Từ chối</span>
                          </button>
                        </>
                      )}

                      {canReport && (
                        <button
                          type="button"
                          onClick={() => openModal(job, "report")}
                          className="px-3 py-1.5 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl font-semibold transition shadow-xs cursor-pointer flex items-center gap-1 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Lập biên bản</span>
                        </button>
                      )}

                      {canDailyReport && (
                        <button
                          type="button"
                          onClick={() => openModal(job, "daily")}
                          className="px-3 py-1.5 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl font-semibold transition shadow-xs cursor-pointer flex items-center gap-1 text-xs"
                        >
                          <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Nhật ký</span>
                        </button>
                      )}

                      {canSupervisorAccept && (
                        <button
                          type="button"
                          onClick={() => handleSupervisorAccept(job.id)}
                          className="px-3 py-1.5 bg-[#1E3A8A] hover:bg-blue-950 text-white rounded-xl font-semibold transition shadow-xs cursor-pointer flex items-center gap-1 text-xs"
                        >
                          <Award className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Nghiệm thu</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openModal(job, "view")}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200 transition cursor-pointer shadow-xs flex items-center gap-1 text-xs"
                        title="Xem chi tiết"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                        <span>Chi tiết</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
