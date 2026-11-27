import React, { useState } from "react";
import {
  X,
  User,
  Phone,
  MapPin,
  Calendar,
  ExternalLink,
  Copy,
  CheckCheck,
  Camera,
  FileText,
  Check,
  CheckCircle,
  Award,
  Maximize2,
  Wrench,
  AlertCircle,
  ShieldCheck,
  Layers,
  Clock,
  Wallet,
} from "lucide-react";
import StatusBadge from "../../../../components/common/StatusBadge";
import OrderStepper from "../../../../components/common/OrderStepper";
import { formatMoney } from "../../../../util/formatters";
import { formatDate, calculateFinancials, getItemPriceInfo, calculateStaffWage } from "../../../../util/orderFlowUtils";

/**
 * SurveyJobDetailModal
 * Thiết kế chuẩn 4 Khối theo Requirement 4 cho Giám sát viên:
 * - Khối 1: Thanh Trạng Thái & Tiến Trình (Stepper Tiếng Việt)
 * - Khối 2: Thông tin Khách hàng & Địa điểm (1 Card duy nhất)
 * - Khối 3: Bảng Chi Tiết Các Gói Dịch Vụ & Hạng Mục Công Việc (gạch gói hủy, tính đúng giá sau thương lượng)
 * - Khối 4: Khu vực Tác nghiệp: Biên bản khảo sát & Tiến độ thi công / Nghiệm thu đội thợ
 */
export default function SurveyJobDetailModal({
  selectedJob,
  selectedDetail,
  loadingDetail,
  viewTab = "survey",
  setViewTab,
  dailyReports = [],
  loadingDailyReports = false,
  contractData,
  splitImageUrls,
  setSelectedPreviewImage,
  closeModal,
  onAcceptJob,
  onRejectJob,
  onOpenReport,
  onOpenDaily,
  onOpenDailyReport,
  onOpenAgreement,
  onSupervisorAccept,
  onSupervisorAcceptServiceItem,
}) {
  const [copied, setCopied] = useState("");
  const [activeSubTab, setActiveSubTab] = useState("survey"); // 'survey' | 'progress'
  const [acceptItemModal, setAcceptItemModal] = useState(null);
  const [acceptItemNote, setAcceptItemNote] = useState("");
  const [submittingItemAccept, setSubmittingItemAccept] = useState(false);

  const handleOpenDaily = onOpenDailyReport || onOpenDaily;

  const handleCopy = (text, type) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(""), 2000);
  };

  const handleConfirmAcceptItem = async (e) => {
    e?.preventDefault();
    if (!acceptItemModal || !onSupervisorAcceptServiceItem) return;
    try {
      setSubmittingItemAccept(true);
      await onSupervisorAcceptServiceItem(acceptItemModal.id, acceptItemNote);
      setAcceptItemModal(null);
      setAcceptItemNote("");
    } finally {
      setSubmittingItemAccept(false);
    }
  };

  if (!selectedJob) return null;

  const status = selectedJob.status || "PENDING";
  const fin = calculateFinancials(selectedJob, dailyReports);
  const wageInfo = calculateStaffWage(selectedJob, null, "ROLE_SURVEYOR", dailyReports);
  const totalAmount = fin.total;
  const supervisorPayout = wageInfo.amount;
  const isWageDraft = wageInfo.isDraft;

  const allServiceItems = selectedJob.bookingServices || [];
  const activeServiceItems = allServiceItems.filter((i) => !i.cancelled);
  const displayServiceItems = [...allServiceItems].sort(
    (a, b) => (a.cancelled ? 1 : 0) - (b.cancelled ? 1 : 0)
  );
  const hasMultipleServices = activeServiceItems.length > 0;
  const itemsCompletedCount = activeServiceItems.filter((i) => Boolean(i.technicianCompleted || i.status === "COMPLETED" || i.status === "WORKER_COMPLETED")).length;
  const itemsAcceptedCount = activeServiceItems.filter((i) => Boolean(i.supervisorAccepted)).length;
  const allItemsCompleted = hasMultipleServices ? itemsCompletedCount === activeServiceItems.length : status === "WORKER_COMPLETED";
  const allItemsAccepted = hasMultipleServices ? itemsAcceptedCount === activeServiceItems.length : Boolean(selectedDetail?.supervisorAccepted);

  // Quyền thao tác
  const canAccept = ["PENDING", "SURVEY_ASSIGNED"].includes(status);
  const canReject = ["PENDING", "SURVEY_ASSIGNED", "ACCEPTED"].includes(status);
  const hasSurveyReport = Boolean(
    selectedDetail?.surveyNote || selectedDetail?.materialNote || selectedDetail?.materialShortage || selectedJob.latestDetail?.surveyNote
  );
  const hasTech = Boolean(
    selectedJob.technicianName ||
    selectedJob.preferredTechnicianName ||
    (selectedJob.bookingServices || []).some((s) => s.technicianAccepted || s.technicianId)
  );
  const isConstructionPhase =
    ["DEPOSIT_CONFIRMED", "CONTRACT_APPROVED", "ASSIGNED", "PROCESSING"].includes(status) ||
    (status === "ACCEPTED" && (hasSurveyReport || Boolean(selectedJob.depositPaid || selectedJob.depositConfirmed) || hasTech));

  const canDailyReport = isConstructionPhase && !["COMPLETED", "PAID_TO_STAFF", "CANCELLED"].includes(status);
  const canReport = !isConstructionPhase && ["ACCEPTED", "SURVEYOR_ACCEPTED", "SURVEYING", "WAITING_ADMIN_QUOTE"].includes(status);
  const canAgreement = !isConstructionPhase && ["ACCEPTED", "SURVEYOR_ACCEPTED", "SURVEYING", "WAITING_ADMIN_QUOTE"].includes(status);
  const canSupervisorAccept =
    (status === "WORKER_COMPLETED" || (hasMultipleServices && allItemsAccepted)) &&
    !Boolean(selectedDetail?.supervisorAccepted);

  const surveyImages = splitImageUrls ? splitImageUrls(selectedDetail?.surveyImages) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">

        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono font-bold text-xs bg-[#1E3A8A] text-white px-2.5 py-1 rounded-md shadow-2xs">
              #ĐH-{selectedJob.id}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {selectedJob.serviceName || "Hồ sơ khảo sát & giám sát công trình"}
            </h3>
            <StatusBadge status={status} />
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Nội dung Modal cuộn mượt */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">
          {loadingDetail && (
            <div className="text-center py-2 text-slate-400 italic">Đang tải chi tiết hồ sơ...</div>
          )}

          {/* ========================================================= */}
          {/* KHỐI 1 - THANH TRẠNG THÁI & TIẾN TRÌNH (STEPPER TIẾNG VIỆT) */}
          {/* ========================================================= */}
          <div>
            <OrderStepper status={status} booking={selectedJob} compact={true} />
          </div>

          {(Boolean(selectedDetail?.supervisorAccepted) || (hasMultipleServices && allItemsAccepted)) && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between gap-3 text-xs text-emerald-900 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <Check className="w-4 h-4 stroke-[3]" />
                </div>
                <div>
                  <h4 className="font-bold text-emerald-950 text-xs">
                    Giám sát viên đã nghiệm thu đạt chuẩn chất lượng
                  </h4>
                  <p className="text-[11px] text-emerald-700">
                    Đã kiểm tra hiện trường hoàn tất. Hệ thống đang đợi Khách hàng xác nhận nghiệm thu và thanh toán 70% còn lại.
                  </p>
                </div>
              </div>
              <span className="font-bold text-[11px] bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full border border-emerald-300 shrink-0">
                ✓ Đã nghiệm thu
              </span>
            </div>
          )}

          {/* ========================================================= */}
          {/* KHỐI 2 - THÔNG TIN KHÁCH HÀNG & ĐỊA ĐIỂM (1 CARD DUY NHẤT) */}
          {/* ========================================================= */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                <span>Khách hàng: <strong>{selectedJob.customerName || "Khách hàng"}</strong></span>
              </span>
              {selectedJob.customerPhone && (
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${selectedJob.customerPhone}`}
                    className="font-mono font-semibold text-slate-800 hover:text-slate-900 flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                    <span>{selectedJob.customerPhone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedJob.customerPhone, "phone")}
                    className="p-1.5 text-slate-400 hover:text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer transition"
                    title="Sao chép SĐT"
                  >
                    {copied === "phone" ? <CheckCheck className="w-3.5 h-3.5 text-slate-700" strokeWidth={1.5} /> : <Copy className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs">
              <div className="space-y-1">
                <span className="text-slate-500 font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                  <span>Địa chỉ công trình:</span>
                </span>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-slate-800 break-words leading-relaxed">{selectedJob.address || "Chưa có địa chỉ"}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedJob.address, "addr")}
                      className="text-[11px] text-slate-600 hover:text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 cursor-pointer"
                    >
                      {copied === "addr" ? "Đã chép" : "Chép"}
                    </button>
                    {selectedJob.address && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedJob.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-slate-700 hover:underline bg-white px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1 font-medium"
                      >
                        <ExternalLink className="w-3 h-3 text-slate-500" strokeWidth={1.5} />
                        <span>Bản đồ</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 font-medium flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                  <span>Lịch hẹn khảo sát:</span>
                </span>
                <div className="font-semibold text-slate-800">
                  {selectedJob.appointmentDate ? formatDate(selectedJob.appointmentDate) : "Chưa đặt lịch"}
                  {selectedJob.appointmentTime && ` • ${selectedJob.appointmentTime.slice(0, 5)}`}
                </div>
              </div>
            </div>

            {/* Ghi chú từ khách hàng */}
            {selectedJob.description && (
              <div className="pt-2.5 border-t border-slate-200 text-xs">
                <span className="text-slate-500 font-medium block mb-1">Ghi chú ban đầu từ khách hàng:</span>
                <p className="bg-white p-3 rounded-lg border border-slate-200 text-slate-700 italic leading-relaxed whitespace-pre-wrap">
                  "{selectedJob.description}"
                </p>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* KHỐI 3 - BẢNG CHI TIẾT CÁC GÓI DỊCH VỤ & HẠNG MỤC CÔNG VIỆC */}
          {/* ========================================================= */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                <span>Bảng Chi Tiết Các Gói Dịch Vụ Khách Đặt ({activeServiceItems.length} gói hiệu lực)</span>
              </span>
              <span className="text-xs text-slate-500">
                Giá sau thương lượng &amp; khối lượng thực tế
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-3 min-w-[160px]">Tên dịch vụ</th>
                    <th className="py-2.5 px-3 whitespace-nowrap min-w-[90px]">Khối lượng</th>
                    <th className="py-2.5 px-3 whitespace-nowrap min-w-[130px]">Đơn giá &amp; Thành tiền</th>
                    <th className="py-2.5 px-3 whitespace-nowrap min-w-[120px]">Đội thợ phụ trách</th>
                    <th className="py-2.5 px-3 text-center whitespace-nowrap min-w-[200px] w-[200px]">Trạng thái hạng mục</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayServiceItems.map((bs, idx) => {
                    const isCancelled = Boolean(bs.cancelled);
                    const area = bs.actualArea || bs.estimatedArea;
                    const priceInfo = getItemPriceInfo(bs, selectedJob);

                    return (
                      <tr
                        key={bs.id || idx}
                        className={`transition text-xs ${
                          isCancelled
                            ? "bg-slate-50/60 text-slate-400 opacity-60"
                            : "hover:bg-slate-50/50"
                        }`}
                      >
                        {/* 1. Tên dịch vụ */}
                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-semibold ${isCancelled ? "line-through text-slate-400" : "text-slate-900"}`}>
                              {bs.serviceName || `Gói dịch vụ #${idx + 1}`}
                            </span>
                            {isCancelled && (
                              <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 no-underline">
                                Đã hủy
                              </span>
                            )}
                          </div>
                          {bs.note && !isCancelled && (
                            <span className="text-[11px] text-slate-500 italic block mt-0.5">
                              {bs.note}
                            </span>
                          )}
                        </td>

                        {/* 2. Khối lượng */}
                        <td className="py-2.5 px-3 align-middle">
                          {area && !isCancelled ? (
                            <span className="font-semibold text-slate-800">{area} m²</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* 3. Đơn giá & Thành tiền */}
                        <td className="py-2.5 px-3 align-middle">
                          {isCancelled ? (
                            <span className="text-slate-400 line-through">0 VNĐ</span>
                          ) : priceInfo.finalPrice > 0 ? (
                            <div>
                              <span className="font-mono font-bold text-slate-900 block">
                                {formatMoney(priceInfo.finalPrice)}
                              </span>
                              {priceInfo.unitPrice > 0 && (
                                <span className="text-[10.5px] text-slate-400 block font-mono">
                                  {formatMoney(priceInfo.unitPrice)}/m²
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Theo dự toán</span>
                          )}
                        </td>

                        {/* 4. Đội thợ phụ trách */}
                        <td className="py-2.5 px-3 align-middle">
                          {bs.technicianName ? (
                            <span className="font-medium text-slate-700">
                              @{bs.technicianName}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Chưa chỉ định</span>
                          )}
                        </td>

                        {/* 5. Trạng thái & Thao tác nghiệm thu từng hạng mục */}
                        <td className="py-2.5 px-3 align-middle text-center whitespace-nowrap">
                          <div className="flex items-center justify-center">
                            {isCancelled ? (
                              <span className="inline-flex items-center justify-center h-7 px-3 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-300 line-through whitespace-nowrap">
                                Đã hủy
                              </span>
                            ) : bs.supervisorAccepted ? (
                              <span className="inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shadow-2xs">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={2.5} />
                                <span>Đã nghiệm thu đạt chuẩn</span>
                              </span>
                            ) : (bs.technicianCompleted || bs.status === "COMPLETED" || bs.status === "WORKER_COMPLETED") ? (
                              <button
                                type="button"
                                onClick={() => setAcceptItemModal(bs)}
                                className="inline-flex items-center justify-center gap-1.5 h-7 px-3.5 rounded-full text-xs font-bold bg-[#F59E0B] hover:bg-[#D97706] text-white transition shadow-xs cursor-pointer whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
                                title="Bấm để nghiệm thu riêng hạng mục này"
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                                <span>Nghiệm thu hạng mục</span>
                              </button>
                            ) : bs.technicianStarted ? (
                              <span className="inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-bold bg-[#1E3A8A] text-white border border-[#1E3A8A] whitespace-nowrap shadow-2xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-300 animate-pulse shrink-0" />
                                <span>Đang thi công</span>
                              </span>
                            ) : bs.technicianAccepted ? (
                              <span className="inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold bg-blue-50 text-[#1E3A8A] border border-blue-200 whitespace-nowrap">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A8A] shrink-0" />
                                <span>Đã nhận việc</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                <span>Chờ thợ nhận</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Dòng tổng kết tài chính */}
            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs gap-2">
              <span className="text-slate-600">
                Tổng giá trị đơn (loại trừ gói hủy): <strong className="font-mono text-slate-900 font-bold">{formatMoney(totalAmount)}</strong>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-slate-600">
                  Thù lao giám sát (10%):
                </span>
                {isWageDraft ? (
                  <span className="font-semibold text-slate-500 italic bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    Chưa chốt báo giá
                  </span>
                ) : (
                  <strong className="font-mono text-slate-900 font-bold text-sm sm:text-base">
                    {formatMoney(supervisorPayout)}
                  </strong>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* KHỐI 4 - KHU VỰC TÁC NGHIỆP (GIÁM SÁT VIÊN) */}
          {/* ========================================================= */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Header chuyển đổi 2 phân vùng */}
            <div className="flex border-b border-slate-200 bg-white px-5 gap-6 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveSubTab("survey")}
                className={`py-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "survey"
                    ? "border-slate-900 text-slate-900 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>Biên bản khảo sát hiện trường &amp; Ảnh ({surveyImages.length} ảnh)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("progress")}
                className={`py-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "progress"
                    ? "border-slate-900 text-slate-900 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>Nhật ký tiến độ ({dailyReports.length}) &amp; Nghiệm thu đội thợ</span>
              </button>
            </div>

            <div className="p-5">
              {/* PHÂN VÙNG 4.1: BIÊN BẢN KHẢO SÁT & DỰ TOÁN VẬT TƯ */}
              {activeSubTab === "survey" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                      Nội dung biên bản khảo sát hiện trường
                    </span>
                    <div className="flex items-center gap-2">
                      {canReport && (
                        <button
                          type="button"
                          onClick={() => onOpenReport?.(selectedJob)}
                          className="px-3 py-1 bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs rounded-lg transition flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <FileText className="w-3 h-3" strokeWidth={1.5} />
                          <span>{selectedDetail?.surveyNote ? "Sửa biên bản" : "Lập biên bản khảo sát"}</span>
                        </button>
                      )}
                      {canAgreement && (
                        <button
                          type="button"
                          onClick={() => onOpenAgreement?.(selectedJob)}
                          className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition cursor-pointer"
                        >
                          <span>Biên bản thỏa thuận</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                      <span className="font-bold text-slate-900 block uppercase tracking-wide">
                        1. Hiện trạng màng sơn &amp; Đo đạc diện tích
                      </span>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap min-h-[60px]">
                        {selectedDetail?.surveyNote || "Chưa có thông tin đo đạc hiện trường."}
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                      <span className="font-bold text-slate-900 block uppercase tracking-wide">
                        2. Dự toán chủng loại vật tư &amp; Định mức sơn
                      </span>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap min-h-[60px]">
                        {selectedDetail?.materialNote || "Chưa có dự toán chủng loại vật tư."}
                      </p>
                    </div>
                  </div>

                  {selectedDetail?.materialShortage && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                        <span>Vật tư phát sinh / thiếu hụt cần lưu ý:</span>
                      </span>
                      <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {selectedDetail.materialShortage}
                      </p>
                    </div>
                  )}

                  {/* Ảnh hiện trạng công trình */}
                  <div className="pt-2">
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wide block mb-2.5">
                      Hình ảnh đo đạc &amp; hiện trạng công trình ({surveyImages.length} ảnh):
                    </span>

                    {surveyImages.length === 0 ? (
                      <p className="text-xs text-slate-400 italic bg-white p-4 rounded-xl border border-slate-200 text-center">
                        Chưa có hình ảnh đo đạc hiện trường được tải lên.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                        {surveyImages.map((url, idx) => (
                          <div
                            key={idx}
                            onClick={() => setSelectedPreviewImage?.(url)}
                            className="aspect-square w-full max-w-[120px] rounded-xl overflow-hidden border border-slate-200 cursor-pointer hover:border-[#1E3A8A] hover:scale-[1.03] transition group relative shadow-2xs bg-white"
                            title="Bấm để phóng to xem ảnh"
                          >
                            <img src={url} alt={`img-${idx}`} className="w-full h-full object-cover group-hover:scale-105 transition" />
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PHÂN VÙNG 4.2: NHẬT KÝ TIẾN ĐỘ & NGHIỆM THU ĐỘI THỢ */}
              {activeSubTab === "progress" && (
                <div className="space-y-5 text-xs">
                  {/* Bảng nghiệm thu từng đội thợ */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="font-bold text-slate-900 text-sm">
                        Nghiệm Thu Từng Gói Dịch Vụ ({itemsAcceptedCount}/{activeServiceItems.length} gói đã nghiệm thu)
                      </span>
                    </div>

                    <div className="space-y-2">
                      {activeServiceItems.map((bs, idx) => {
                        const canAcceptThisItem = bs.technicianCompleted && !bs.supervisorAccepted;

                        return (
                          <div key={bs.id || idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-slate-900">{bs.serviceName}</span>
                                {bs.technicianName && (
                                  <span className="text-slate-500 text-xs">(@{bs.technicianName})</span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Khối lượng: {bs.actualArea || bs.estimatedArea || 0}m² • Thành tiền: {formatMoney(bs.price || bs.finalPrice)}
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center justify-end min-w-[200px]">
                              {bs.supervisorAccepted ? (
                                <span className="inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shadow-2xs">
                                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={2.5} />
                                  <span>Đã nghiệm thu đạt chuẩn</span>
                                </span>
                              ) : (bs.technicianCompleted || bs.status === "COMPLETED" || bs.status === "WORKER_COMPLETED") ? (
                                <button
                                  type="button"
                                  onClick={() => setAcceptItemModal(bs)}
                                  className="inline-flex items-center justify-center gap-1.5 h-7 px-3.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold shadow-xs transition cursor-pointer text-xs whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
                                >
                                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                                  <span>Nghiệm thu hạng mục</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
                                  <Clock className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={2} />
                                  <span>Thợ đang thi công</span>
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Nhật ký tiến độ ngày Daily Reports */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="font-bold text-slate-900 text-sm">
                        Nhật Ký Tiến Độ Hằng Ngày ({dailyReports.length} báo cáo)
                      </span>
                      {canDailyReport && (
                        <button
                          type="button"
                          onClick={() => handleOpenDaily?.(selectedJob)}
                          className="px-3 py-1 bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs rounded-lg transition flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <span>+ Báo cáo ngày</span>
                        </button>
                      )}
                    </div>

                    {loadingDailyReports ? (
                      <p className="text-slate-400 italic py-2">Đang tải nhật ký tiến độ...</p>
                    ) : dailyReports.length === 0 ? (
                      <p className="text-slate-400 italic py-2 text-center">
                        Chưa có báo cáo tiến độ nào được ghi nhận.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {dailyReports.map((dr, idx) => {
                          const progressImgs = splitImageUrls ? splitImageUrls(dr.progressImages) : [];

                          return (
                            <div key={dr.id || idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-800">
                                  Ngày {formatDate(dr.reportDate || dr.createdAt)}
                                </span>
                                {dr.progressPercentage != null && (
                                  <span className="font-mono font-semibold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                                    Tiến độ: {dr.progressPercentage}%
                                  </span>
                                )}
                              </div>

                              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {dr.content || "Không có nội dung mô tả."}
                              </p>

                              {dr.materialCost > 0 && (
                                <div className="text-[11px] text-slate-600 font-mono">
                                  Vật tư phát sinh: <strong>{formatMoney(dr.materialCost)}</strong>
                                </div>
                              )}

                              {progressImgs.length > 0 && (
                                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                                  {progressImgs.map((pUrl, pIdx) => (
                                    <div
                                      key={pIdx}
                                      onClick={() => setSelectedPreviewImage?.(pUrl)}
                                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-slate-200 cursor-pointer hover:border-slate-400 group relative"
                                    >
                                      <img src={pUrl} alt="progress" className="w-full h-full object-cover group-hover:scale-105 transition" />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Modal: Thao tác chính toàn đơn */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Thù lao giám sát:</span>
            {isWageDraft ? (
              <span className="text-xs font-semibold text-slate-500 italic bg-white px-2 py-1 rounded border border-slate-200">
                Chưa chốt báo giá
              </span>
            ) : (
              <strong className="font-mono text-amber-800 font-bold text-sm sm:text-base">
                {formatMoney(supervisorPayout)}
              </strong>
            )}
            {totalAmount > 0 && (
              <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                (Đơn: {formatMoney(totalAmount)})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canAccept && (
              <>
                <button
                  type="button"
                  onClick={() => onAcceptJob?.(selectedJob.id)}
                  className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Nhận lịch khảo sát</span>
                </button>
                {canReject && (
                  <button
                    type="button"
                    onClick={() => onRejectJob?.(selectedJob.id)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-semibold text-xs transition cursor-pointer"
                  >
                    <span>Từ chối</span>
                  </button>
                )}
              </>
            )}

            {canReport && (
              <button
                type="button"
                onClick={() => onOpenReport?.(selectedJob)}
                className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{selectedDetail?.surveyNote ? "Sửa biên bản khảo sát" : "Lập biên bản khảo sát"}</span>
              </button>
            )}

            {canSupervisorAccept ? (
              <button
                type="button"
                onClick={() => onSupervisorAccept?.(selectedJob.id)}
                className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Nghiệm thu toàn bộ công trình</span>
              </button>
            ) : (Boolean(selectedDetail?.supervisorAccepted) || (hasMultipleServices && allItemsAccepted)) ? (
              <span className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Giám sát đã nghiệm thu</span>
              </span>
            ) : null}

            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-semibold border border-slate-300 text-xs transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      {/* Submodal Nghiệm thu từng gói dịch vụ */}
      {acceptItemModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm">
                Xác nhận Nghiệm thu hạng mục
              </h4>
              <button
                type="button"
                onClick={() => setAcceptItemModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Bạn đang xác nhận nghiệm thu gói:{" "}
              <strong className="text-slate-900">{acceptItemModal.serviceName}</strong>.
              Hạng mục này đạt chuẩn về chất lượng màng sơn, độ bám dính và độ phủ.
            </p>

            <form onSubmit={handleConfirmAcceptItem} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Nhận xét nghiệm thu (tùy chọn):
                </label>
                <textarea
                  rows={3}
                  value={acceptItemNote}
                  onChange={(e) => setAcceptItemNote(e.target.value)}
                  placeholder="Ghi chú đánh giá độ hoàn thiện..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-1 focus:ring-slate-400 focus:border-slate-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAcceptItemModal(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingItemAccept}
                  className="px-4 py-1.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold flex items-center gap-1 shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{submittingItemAccept ? "Đang xử lý..." : "Xác nhận nghiệm thu"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
