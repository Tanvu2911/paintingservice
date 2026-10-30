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
  Check,
  XCircle,
  Play,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Wrench,
  Maximize2,
  Wallet,
  AlertCircle,
  FileText,
} from "lucide-react";
import StatusBadge from "../../../../components/common/StatusBadge";
import OrderStepper from "../../../../components/common/OrderStepper";
import { formatMoney } from "../../../../util/formatters";
import { formatDate, getItemPriceInfo, calculateFinancials, calculateStaffWage } from "../../../../util/orderFlowUtils";
import { getTechWorkflowState } from "../../../../util/technicianWorkflow";

/**
 * TechnicianJobDetailModal
 * Thiết kế chuẩn 4 Khối theo Requirement 4:
 * - Khối 1: Thanh Trạng Thái & Tiến Trình (Stepper Tiếng Việt)
 * - Khối 2: Thông tin Khách hàng & Địa điểm (1 Card duy nhất)
 * - Khối 3: Bảng Chi Tiết Các Gói Dịch Vụ & Hạng Mục Công Việc (Đánh dấu "Hạng mục phụ trách", thao tác trực tiếp, gạch gói hủy)
 * - Khối 4: Khu vực Tác nghiệp: Kỹ thuật + Ảnh khảo sát từ Giám sát & Bảng tính Thù lao (60%)
 */
export default function TechnicianJobDetailModal({
  selectedJob,
  selectedDetail,
  loadingDetail,
  viewTab = "technical",
  setViewTab,
  splitImageUrls,
  setSelectedPreviewImage,
  closeModal,
  onAccept,
  onReject,
  onStart,
  onComplete,
  currentUser,
  onCompleteServiceItem,
}) {
  const [copied, setCopied] = useState("");
  const [activeSubTab, setActiveSubTab] = useState("technical"); // 'technical' | 'payout'
  const [completingItemModal, setCompletingItemModal] = useState(null);
  const [completingItemNote, setCompletingItemNote] = useState("");
  const [submittingItemComplete, setSubmittingItemComplete] = useState(false);

  const handleCopy = (text, type) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(""), 2000);
  };

  const handleConfirmCompleteItem = async (e) => {
    e?.preventDefault();
    if (!completingItemModal || !onCompleteServiceItem) return;
    try {
      setSubmittingItemComplete(true);
      await onCompleteServiceItem(completingItemModal.id, completingItemNote);
      setCompletingItemModal(null);
      setCompletingItemNote("");
    } finally {
      setSubmittingItemComplete(false);
    }
  };

  if (!selectedJob) return null;

  const user = currentUser || JSON.parse(localStorage.getItem("user") || "{}");
  const techState = getTechWorkflowState(selectedJob, user);
  const {
    myStatus,
    canAccept,
    canReject,
    canStart,
    canComplete,
    isWaitingAcceptance,
    isDone,
  } = techState;

  const status = myStatus || selectedJob.status || "";
  const allServices = selectedJob.bookingServices || [];
  const activeServices = allServices.filter((s) => !s.cancelled);
  const displayServices = [...allServices].sort(
    (a, b) => (a.cancelled ? 1 : 0) - (b.cancelled ? 1 : 0)
  );

  // Gói dịch vụ do thợ này phụ trách
  const myServices = activeServices.filter(
    (bs) =>
      (user?.username && bs.technicianName?.toLowerCase() === user.username.toLowerCase()) ||
      (user?.id && bs.technicianId && String(bs.technicianId) === String(user.id)) ||
      (!bs.technicianId && selectedJob.technicianName === user?.username)
  );

  // Tính thù lao thực nhận của riêng thợ đó (Quỹ nhân công thuần * 60% * tỷ lệ gói phụ trách)
  const wageInfo = calculateStaffWage(selectedJob, user, "ROLE_TECHNICIAN");
  const myWage = wageInfo.amount;
  const netLaborPool = wageInfo.netLaborPool;

  const supervisorName = selectedJob.surveyorName || selectedJob.supervisorName;
  const supervisorPhone = selectedJob.surveyorPhone || selectedJob.supervisorPhone;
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
              {selectedJob.serviceName || selectedJob.service?.name || "Hồ sơ công trình thi công"}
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

          {/* ========================================================= */}
          {/* KHỐI 2 - THÔNG TIN KHÁCH HÀNG & ĐỊA ĐIỂM (1 CARD DUY NHẤT) */}
          {/* ========================================================= */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                <span>Chủ nhà: <strong>{selectedJob.customerName || selectedJob.customer?.username || "Khách hàng"}</strong></span>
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
                  <span>Lịch hẹn thi công:</span>
                </span>
                <div className="font-semibold text-slate-800">
                  {formatDate(selectedJob.expectedStartDate || selectedJob.appointmentDate)}
                  {selectedJob.appointmentTime && ` • ${selectedJob.appointmentTime.slice(0, 5)}`}
                </div>
              </div>
            </div>

            {/* Giám sát phụ trách */}
            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>Giám sát phụ trách: <strong className="text-slate-900 font-semibold">{supervisorName || "Giám sát viên hệ thống"}</strong></span>
              </div>
              {supervisorPhone && (
                <a
                  href={`tel:${supervisorPhone}`}
                  className="font-mono text-slate-700 hover:underline flex items-center gap-1"
                >
                  <Phone className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                  <span>{supervisorPhone}</span>
                </a>
              )}
            </div>

            {/* Ghi chú từ khách hàng */}
            {selectedJob.description && (
              <div className="pt-2.5 border-t border-slate-200 text-xs">
                <span className="text-slate-500 font-medium block mb-1">Ghi chú từ khách hàng:</span>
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
                <Wrench className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                <span>Bảng Chi Tiết Các Gói Dịch Vụ Khách Đặt ({activeServices.length} gói hiệu lực)</span>
              </span>
              <span className="text-xs text-slate-500">
                Gói bạn phụ trách được làm nổi bật với nút thao tác
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                    <th className="py-2.5 px-3">Tên dịch vụ</th>
                    <th className="py-2.5 px-3">Khối lượng</th>
                    <th className="py-2.5 px-3">Đơn giá &amp; Thành tiền</th>
                    <th className="py-2.5 px-3">Nhân sự phụ trách</th>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayServices.map((bs, idx) => {
                    const isCancelled = Boolean(bs.cancelled);
                    const isMyJob =
                      !isCancelled &&
                      ((currentUser?.username && bs.technicianName?.toLowerCase() === currentUser.username.toLowerCase()) ||
                        (currentUser?.id && bs.technicianId && String(bs.technicianId) === String(currentUser.id)) ||
                        (!bs.technicianId && selectedJob.technicianName === currentUser?.username));

                    const area = bs.actualArea || bs.estimatedArea;
                    const priceInfo = getItemPriceInfo(bs, selectedJob);

                    return (
                      <tr
                        key={bs.id || idx}
                        className={`transition text-xs ${
                          isCancelled
                            ? "bg-slate-50/60 text-slate-400 opacity-60"
                            : isMyJob
                            ? "bg-slate-50 font-medium"
                            : "hover:bg-slate-50/50"
                        }`}
                      >
                        {/* 1. Tên dịch vụ */}
                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-semibold ${isCancelled ? "line-through text-slate-400" : "text-slate-900"}`}>
                              {bs.serviceName || `Gói dịch vụ #${idx + 1}`}
                            </span>
                            {isMyJob && (
                              <span className="text-[9.5px] font-bold bg-[#F59E0B] text-white px-2 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                                Hạng mục phụ trách
                              </span>
                            )}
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

                        {/* 4. Nhân sự phụ trách */}
                        <td className="py-2.5 px-3 align-middle">
                          {bs.technicianName ? (
                            <span className={`font-medium ${isMyJob ? "text-slate-900 font-bold" : "text-slate-600"}`}>
                              @{bs.technicianName}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Đội thợ chung</span>
                          )}
                        </td>

                        {/* 5. Trạng thái hạng mục */}
                        <td className="py-2.5 px-3 align-middle">
                          {isCancelled ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-300 line-through">
                              Đã hủy
                            </span>
                          ) : bs.supervisorAccepted ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Đã nghiệm thu
                            </span>
                          ) : bs.technicianCompleted ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-900 border border-indigo-200">
                              Chờ nghiệm thu
                            </span>
                          ) : bs.technicianStarted ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#1E3A8A] text-white border border-[#1E3A8A]">
                              Đang thi công
                            </span>
                          ) : bs.technicianAccepted ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#1E3A8A] border border-blue-200">
                              Đã nhận việc
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-300">
                              Chờ thợ nhận
                            </span>
                          )}
                        </td>

                        {/* 6. Nút thao tác trực tiếp */}
                        <td className="py-3 px-3 align-middle text-right">
                          {isMyJob && (
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {canStart && (
                                <button
                                  type="button"
                                  onClick={() => onStart?.(selectedJob)}
                                  className="px-2.5 py-1 rounded-lg bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-[11px] transition cursor-pointer flex items-center gap-1 shadow-xs"
                                >
                                  <Play className="w-3 h-3" strokeWidth={1.75} />
                                  <span>Bắt đầu</span>
                                </button>
                              )}

                              {canComplete && !bs.technicianCompleted && (
                                <button
                                  type="button"
                                  onClick={() => setCompletingItemModal(bs)}
                                  className="px-2.5 py-1 rounded-lg bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-[11px] transition cursor-pointer flex items-center gap-1 shadow-xs"
                                >
                                  <CheckCircle2 className="w-3 h-3" strokeWidth={1.75} />
                                  <span>Báo hoàn thành</span>
                                </button>
                              )}

                              {bs.technicianCompleted && !bs.supervisorAccepted && (
                                <span className="text-[11px] text-slate-500 font-medium italic">
                                  Chờ GS duyệt
                                </span>
                              )}
                            </div>
                          )}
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
                Lưu ý: Các hạng mục bị hủy không được tính vào giá trị nghiệm thu và thù lao thực nhận.
              </span>
              <div className="flex items-center gap-4">
                <span className="text-slate-600">
                  Thù lao dự kiến của bạn (60%):
                </span>
                <strong className="font-mono text-slate-900 font-bold text-sm sm:text-base">
                  {formatMoney(myWage)}
                </strong>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* KHỐI 4 - KHU VỰC TÁC NGHIỆP (THEO VAI TRÒ THỢ KỸ THUẬT) */}
          {/* ========================================================= */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Header chuyển đổi 2 phân vùng */}
            <div className="flex border-b border-slate-200 bg-white px-5 gap-6 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveSubTab("technical")}
                className={`py-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "technical"
                    ? "border-slate-900 text-slate-900 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Camera className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>Ghi chú kỹ thuật &amp; Ảnh khảo sát ({surveyImages.length} ảnh)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("payout")}
                className={`py-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === "payout"
                    ? "border-slate-900 text-slate-900 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Wallet className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                <span>Bảng tính Thù lao &amp; Quyết toán</span>
              </button>
            </div>

            <div className="p-5">
              {/* PHÂN VÙNG 4.1: KỸ THUẬT & ẢNH KHẢO SÁT TỪ GIÁM SÁT */}
              {activeSubTab === "technical" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                      <span className="font-bold text-slate-900 block uppercase tracking-wide">
                        Hiện trạng màng sơn &amp; Đo đạc hiện trường (Giám sát)
                      </span>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap min-h-[60px]">
                        {selectedDetail?.surveyNote || "Chưa có thông tin đo đạc hiện trường từ Giám sát viên."}
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                      <span className="font-bold text-slate-900 block uppercase tracking-wide">
                        Vật tư đề xuất &amp; Định mức thi công (Giám sát)
                      </span>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap min-h-[60px]">
                        {selectedDetail?.materialNote || "Chưa có dự toán chủng loại vật tư đề xuất."}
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

                  {/* Thư viện ảnh khảo sát hiện trường */}
                  <div className="pt-2">
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wide block mb-2.5">
                      Ảnh hiện trạng công trình từ Giám sát viên ({surveyImages.length} ảnh):
                    </span>

                    {surveyImages.length === 0 ? (
                      <p className="text-xs text-slate-400 italic bg-white p-4 rounded-xl border border-slate-200 text-center">
                        Chưa có ảnh khảo sát hiện trạng công trình.
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {surveyImages.map((url, idx) => (
                          <div
                            key={idx}
                            onClick={() => setSelectedPreviewImage?.(url)}
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-slate-200 cursor-pointer hover:border-slate-500 transition group relative shadow-2xs bg-white"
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

              {/* PHÂN VÙNG 4.2: BẢNG TÍNH THÙ LAO & QUYẾT TOÁN */}
              {activeSubTab === "payout" && (
                <div className="space-y-4 text-xs">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 flex-wrap gap-2">
                      <span className="font-bold text-slate-900 text-sm">Bảng Tính Thù Lao Đội Thợ Kỹ Thuật (60%)</span>
                      <span className="font-semibold text-slate-700">Tỷ lệ: 60% Quỹ nhân công thuần (NetLaborPool)</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-slate-700">
                      <span>Quỹ nhân công thuần (Tổng đơn trừ vật tư):</span>
                      <strong className="font-mono text-slate-900">{formatMoney(netLaborPool)}</strong>
                    </div>

                    <div className="space-y-2">
                      {myServices.map((bs, i) => {
                        const priceInfo = getItemPriceInfo(bs, selectedJob);
                        const totalActivePrice = activeServices.reduce((sum, s) => sum + getItemPriceInfo(s, selectedJob).finalPrice, 0) || 1;
                        const itemRatio = priceInfo.finalPrice / totalActivePrice;
                        const itemWage = Math.round(netLaborPool * 0.6 * itemRatio);

                        return (
                          <div key={bs.id || i} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-none">
                            <div>
                              <span className="font-semibold text-slate-800">{bs.serviceName}</span>
                              <span className="text-slate-400 text-[11px] ml-2">
                                (Giá chốt: {formatMoney(priceInfo.finalPrice)})
                              </span>
                            </div>
                            <span className="font-mono font-bold text-slate-900">
                              {formatMoney(itemWage)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
                      <strong className="text-slate-900">Tổng thù lao thực nhận:</strong>
                      <strong className="font-mono text-slate-900 font-bold text-base">
                        {formatMoney(myWage)}
                      </strong>
                    </div>
                  </div>

                  <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 block">Trạng thái quyết toán thù lao:</span>
                      <span className="text-slate-500 text-[11px] mt-0.5 block">
                        Thù lao sẽ được chuyển trực tiếp vào ví sau khi công trình hoàn thành và khách hàng tất toán.
                      </span>
                    </div>
                    <div>
                      {status === "PAID_TO_STAFF" ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Đã thanh toán thù lao
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300">
                          Chờ hoàn thành &amp; quyết toán
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Modal: Thao tác chính toàn đơn */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Thù lao của bạn:</span>
            <strong className="font-mono text-amber-800 font-bold text-sm sm:text-base">
              {formatMoney(myWage)}
            </strong>
          </div>

          <div className="flex items-center gap-2">
            {canAccept && (
              <>
                <button
                  type="button"
                  onClick={() => onAccept?.(selectedJob.id)}
                  className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Nhận việc ngay</span>
                </button>
                {canReject && (
                  <button
                    type="button"
                    onClick={() => onReject?.(selectedJob.id)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-semibold text-xs transition cursor-pointer"
                  >
                    <span>Từ chối</span>
                  </button>
                )}
              </>
            )}

            {canStart && (
              <button
                type="button"
                onClick={() => onStart?.(selectedJob)}
                className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Bắt đầu thi công</span>
              </button>
            )}

            {canComplete && (
              <button
                type="button"
                onClick={() => onComplete?.(selectedJob.id)}
                className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Báo hoàn thành công trình</span>
              </button>
            )}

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

      {/* Submodal Báo hoàn thành từng gói */}
      {completingItemModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm">
                Báo hoàn thành hạng mục
              </h4>
              <button
                type="button"
                onClick={() => setCompletingItemModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Bạn đang báo hoàn thành gói:{" "}
              <strong className="text-slate-900">{completingItemModal.serviceName}</strong>.
              Sau khi gửi, Giám sát viên sẽ tiến hành nghiệm thu thực tế.
            </p>

            <form onSubmit={handleConfirmCompleteItem} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Ghi chú hoàn thành (tùy chọn):
                </label>
                <textarea
                  rows={3}
                  value={completingItemNote}
                  onChange={(e) => setCompletingItemNote(e.target.value)}
                  placeholder="Ghi chú về khối lượng thực tế, số lớp sơn hoàn thiện..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-1 focus:ring-slate-400 focus:border-slate-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCompletingItemModal(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingItemComplete}
                  className="px-4 py-1.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold flex items-center gap-1 shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{submittingItemComplete ? "Đang gửi..." : "Xác nhận hoàn thành"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
