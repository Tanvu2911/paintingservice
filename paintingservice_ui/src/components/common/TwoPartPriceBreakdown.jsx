import React, { useState } from "react";
import { formatMoney } from "../../util/formatters";
import { getItemPriceInfo, formatDate } from "../../util/orderFlowUtils";
import {
  Wrench,
  Paintbrush,
  Receipt,
  ShieldCheck,
  Maximize2,
  Clock,
  Calendar,
  Trash2,
  Info,
} from "lucide-react";
import ColorDetailZoomModal from "./ColorDetailZoomModal";

/**
 * TwoPartPriceBreakdown - Hiển thị minh bạch 2 bảng độc lập và Khung Tổng Kết:
 * Bảng 1: Chi phí Nhân công Thi công (Dịch vụ) - bao gồm chi tiết thợ phụ trách, trạng thái, hủy gói
 * Bảng 2: Danh Mục Vật Tư Sơn & Màu Sơn (Theo khảo sát thực tế)
 * Khung Tổng Kết Dự Toán & Hợp Đồng: tích hợp 3 ô chỉ số then chốt (Tổng dự toán, Thời gian dự kiến, Lịch khởi công)
 */
export default function TwoPartPriceBreakdown({
  booking,
  surveyMaterials = null,
  readOnly = true,
  canCancelServices = false,
  onCancelService = null,
  onOpenStaffModal = null,
  onOpenCatalog = null,
  className = "",
}) {
  if (!booking) return null;

  const [zoomColor, setZoomColor] = useState(null);

  // 1. Phân tích danh sách dịch vụ (Bảng 1)
  const rawServices = booking.bookingServices || [];
  const services =
    rawServices.length > 0
      ? rawServices
      : [
          {
            id: 1,
            serviceName: booking.serviceName || "Dịch vụ sơn chính",
            price: booking.totalAmount,
          },
        ];

  // Chỉ tính tiền các dịch vụ chưa hủy
  const activeServices = services.filter((s) => !Boolean(s?.cancelled));

  // Sắp xếp các gói: dịch vụ hoạt động lên đầu, gói đã hủy gom xuống cuối
  const displayServices = [...services].sort((a, b) => {
    if (Boolean(a?.cancelled) === Boolean(b?.cancelled)) return 0;
    return a?.cancelled ? 1 : -1;
  });

  const laborTotal = activeServices.reduce((sum, item) => {
    const { finalPrice } = getItemPriceInfo(item, booking);
    return sum + (finalPrice || 0);
  }, 0);

  // 2. Phân tích danh sách vật tư sơn (Bảng 2)
  let materialsList = [];
  if (Array.isArray(surveyMaterials)) {
    materialsList = surveyMaterials;
  } else {
    const rawJson =
      booking.surveyMaterialsJson ||
      booking.latestDetail?.surveyMaterialsJson ||
      (booking.bookingDetails && booking.bookingDetails[0]?.surveyMaterialsJson);

    if (rawJson) {
      try {
        const parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
        if (Array.isArray(parsed)) {
          materialsList = parsed;
        }
      } catch (e) {
        console.warn("Lỗi phân tích surveyMaterialsJson:", e);
      }
    }
  }

  const cancelledServiceIds = new Set(
    services.filter((s) => Boolean(s?.cancelled)).map((s) => String(s.id))
  );

  // Sắp xếp vật tư: vật tư còn áp dụng lên trước, vật tư thuộc gói đã hủy gom xuống cuối
  const displayMaterials = [...materialsList].sort((a, b) => {
    const aCanc = Boolean(a.bookingServiceId && cancelledServiceIds.has(String(a.bookingServiceId)));
    const bCanc = Boolean(b.bookingServiceId && cancelledServiceIds.has(String(b.bookingServiceId)));
    if (aCanc === bCanc) return 0;
    return aCanc ? 1 : -1;
  });

  const materialTotal = materialsList.reduce((sum, m) => {
    // Nếu vật tư thuộc về gói dịch vụ đã bị khách hủy -> loại bỏ khỏi tổng tiền
    if (m.bookingServiceId && cancelledServiceIds.has(String(m.bookingServiceId))) {
      return sum;
    }
    const price = Number(m.unitPrice || 0);
    const qty = Number(m.quantity || 0);
    const total = m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : price * qty;
    return sum + total;
  }, 0);

  const fallbackBaseCost = Number(
    booking.baseMaterialCost ||
      booking.latestDetail?.baseMaterialCost ||
      (booking.bookingDetails && booking.bookingDetails[0]?.baseMaterialCost) ||
      0
  );

  const effectiveMaterialCost =
    materialTotal > 0
      ? materialTotal
      : cancelledServiceIds.size > 0
      ? 0
      : fallbackBaseCost;

  // 3. Tổng giá trị hợp đồng (totalPrice)
  const hasCancelledServices =
    cancelledServiceIds.size > 0 || services.some((s) => Boolean(s?.cancelled));
  const sumBreakdown = laborTotal + effectiveMaterialCost;

  // Khi có gói bị hủy hoặc có bóc tách (nhân công + vật tư > 0):
  // Tổng dự toán phải luôn bằng tổng của (Nhân công Bảng 1 + Vật tư sơn Bảng 2)
  let effectiveTotal = 0;
  if (hasCancelledServices || sumBreakdown > 0) {
    effectiveTotal = sumBreakdown;
  } else if (Number(booking.totalAmount) > 0) {
    effectiveTotal = Number(booking.totalAmount);
  } else if (Number(booking.suggestedTotalPrice) > 0) {
    effectiveTotal = Number(booking.suggestedTotalPrice);
  } else {
    effectiveTotal = sumBreakdown;
  }
  effectiveTotal = Math.round(effectiveTotal);

  // Khi có gói bị hủy: Tiền cọc 30% và tiền tất toán 70% bắt buộc tính lại theo effectiveTotal mới
  const depositAmount =
    !hasCancelledServices && booking.depositAmount && Number(booking.depositAmount) > 0
      ? Number(booking.depositAmount)
      : Math.round(effectiveTotal * 0.3);

  const remainingAmount =
    !hasCancelledServices && booking.remainingAmount && Number(booking.remainingAmount) > 0
      ? Number(booking.remainingAmount)
      : Math.max(0, effectiveTotal - depositAmount);

  // Thời gian & Lịch khởi công
  const estimatedDaysText = booking.estimatedDays
    ? `${booking.estimatedDays} ngày làm việc`
    : "3-5 ngày làm việc";

  const startDateText = booking.expectedStartDate
    ? formatDate(booking.expectedStartDate)
    : booking.appointmentDate
    ? formatDate(booking.appointmentDate)
    : "Chờ chốt ngày";

  return (
    <div className={`space-y-5 ${className}`}>
      {/* BẢNG 1: CHI PHÍ NHÂN CÔNG THI CÔNG (TÍCH HỢP CHI TIẾT TỪNG DỊCH VỤ) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
              <Wrench className="w-4 h-4 text-[#1E3A8A]" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                Bảng 1: Chi Phí Nhân Công Thi Công (Dịch Vụ)
              </h4>
              <p className="text-[11px] text-slate-500">
                Đơn giá nhân công bóc tách theo khối lượng đo đạc khảo sát thực tế và phân công thợ
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            {activeServices.length} gói đang áp dụng
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">STT</th>
                <th className="py-2.5 px-3 min-w-[220px]">Hạng mục dịch vụ &amp; Thợ phụ trách</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Khối lượng (m²)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Đơn giá nhân công</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap min-w-[130px]">Thành tiền</th>
                <th className="py-2.5 px-3 text-center min-w-[120px]">Trạng thái &amp; Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayServices.length > 0 ? (
                displayServices.map((item, idx) => {
                  const isWorkerDone = Boolean(item.technicianCompleted);
                  const isSuperAccepted = Boolean(item.supervisorAccepted);
                  const isCancelled = Boolean(item.cancelled);
                  const priceInfo = getItemPriceInfo(item, booking);

                  return (
                    <tr
                      key={item.id || idx}
                      className={`transition ${
                        isCancelled
                          ? "bg-slate-50/60 text-slate-400 opacity-60"
                          : "hover:bg-slate-50/60"
                      }`}
                    >
                      {/* STT */}
                      <td className="py-2.5 px-3 text-center font-bold text-slate-400 align-middle">
                        <span
                          className={`w-5 h-5 rounded font-bold text-[11px] inline-flex items-center justify-center ${
                            isCancelled
                              ? "bg-slate-100 text-slate-400"
                              : "bg-blue-100 text-[#1E3A8A]"
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>

                      {/* Hạng mục dịch vụ & Thông tin thợ */}
                      <td className="py-2.5 px-3 align-middle">
                        <div className="space-y-1">
                          <span
                            className={`font-bold text-xs sm:text-sm block ${
                              isCancelled ? "line-through text-slate-400" : "text-slate-900"
                            }`}
                          >
                            {item.serviceName || item.service?.name || "Dịch vụ sơn"}
                          </span>

                          {item.note && (
                            <p className="text-[11px] text-slate-500 italic">
                              {item.note}
                            </p>
                          )}

                          {/* Thông tin thợ phụ trách gói này */}
                          {!isCancelled && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-slate-400 font-medium">Thợ:</span>
                              {item.technicianName ? (
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenStaffModal?.("technician", item);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-50 hover:bg-blue-50 text-slate-800 text-[10.5px] font-medium cursor-pointer transition border border-slate-200 group/tech"
                                  title="Bấm để xem hồ sơ thợ thi công"
                                >
                                  {item.technicianAvatar ? (
                                    <img
                                      src={item.technicianAvatar}
                                      alt={item.technicianName}
                                      className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="w-3.5 h-3.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[8.5px] flex items-center justify-center shrink-0">
                                      {item.technicianName.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <span className="font-bold text-slate-900 group-hover/tech:text-blue-700">
                                    @{item.technicianName}
                                  </span>
                                  {item.technicianPhone && (
                                    <span className="text-slate-400 font-mono text-[9.5px]">
                                      ({item.technicianPhone})
                                    </span>
                                  )}
                                  <span className="text-slate-300">·</span>
                                  <span
                                    className={`font-semibold text-[9.5px] ${
                                      item.technicianCompleted
                                        ? "text-emerald-700"
                                        : item.technicianStarted
                                        ? "text-[#1E3A8A]"
                                        : item.technicianAccepted
                                        ? "text-blue-700"
                                        : "text-amber-700"
                                    }`}
                                  >
                                    {item.technicianCompleted
                                      ? "Đã xong"
                                      : item.technicianStarted
                                      ? "Đang làm"
                                      : item.technicianAccepted
                                      ? "Đã nhận"
                                      : "Chờ nhận"}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 italic bg-slate-50 px-1.5 py-0.2 rounded border border-slate-200">
                                  <Clock className="w-2.5 h-2.5 text-slate-400" />
                                  <span>Chờ phân công</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Khối lượng (m²) */}
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-700 align-middle whitespace-nowrap">
                        {priceInfo.effectiveArea ? (
                          <div>
                            <span className="text-xs sm:text-sm font-bold text-slate-800 block">
                              {priceInfo.effectiveArea} m²
                            </span>
                            <span className="text-[10px] font-normal text-slate-400 block">
                              {item.actualArea ? "Đo thực tế" : "Ước tính"}
                            </span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* Đơn giá */}
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600 align-middle whitespace-nowrap">
                        {priceInfo.unitPrice > 0 ? `${formatMoney(priceInfo.unitPrice)}/m²` : "—"}
                      </td>

                      {/* Thành tiền */}
                      <td className="py-2.5 px-3 text-right font-mono align-middle whitespace-nowrap">
                        {isCancelled ? (
                          <span className="text-xs text-rose-500 line-through font-bold block">
                            0 đ (Đã hủy)
                          </span>
                        ) : priceInfo.isNegotiated ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-xs sm:text-sm text-[#1E3A8A] block">
                              {formatMoney(priceInfo.finalPrice)}
                            </span>
                            <span className="line-through text-slate-400 text-[10.5px] block">
                              {formatMoney(priceInfo.originalPrice)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-bold text-xs sm:text-sm text-[#1E3A8A] block">
                            {formatMoney(priceInfo.finalPrice)}
                          </span>
                        )}
                      </td>

                      {/* Trạng thái & Thao tác */}
                      <td className="py-2.5 px-3 text-center align-middle">
                        <div className="flex flex-col items-center gap-1">
                          {isCancelled ? (
                            <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 inline-flex items-center gap-1">
                              Đã hủy
                            </span>
                          ) : isSuperAccepted ? (
                            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                              GS duyệt
                            </span>
                          ) : isWorkerDone ? (
                            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-900 px-2 py-0.5 rounded border border-indigo-200">
                              Thợ xong
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-blue-50 text-[#1E3A8A] px-2 py-0.5 rounded border border-blue-200">
                              Đang làm
                            </span>
                          )}

                          {/* Nút hủy dịch vụ nếu trong giai đoạn cho phép */}
                          {canCancelServices && !isCancelled && onCancelService && (
                            <button
                              type="button"
                              onClick={() => onCancelService(item)}
                              className="px-2 py-0.5 text-[10px] font-bold text-rose-600 hover:text-white hover:bg-rose-600 bg-rose-50 border border-rose-200 rounded transition flex items-center gap-1 cursor-pointer"
                              title="Hủy gói này"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                              <span>Hủy</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-400 italic">
                    Chưa có hạng mục nhân công dịch vụ
                  </td>
                </tr>
              )}
            </tbody>
            {activeServices.length > 0 && (
              <tfoot className="bg-slate-50/70 border-t border-slate-200 font-bold">
                <tr>
                  <td colSpan={4} className="py-2.5 px-3 text-right text-slate-700">
                    Cộng tiền nhân công thi công ({activeServices.length} gói):
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#1E3A8A] text-sm whitespace-nowrap">
                    {formatMoney(laborTotal)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* BẢNG 2: DANH MỤC VẬT TƯ SƠN & MÀU SƠN */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#F59E0B]/10 text-[#F59E0B] flex items-center justify-center">
              <Paintbrush className="w-4 h-4 text-[#D97706]" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                Bảng 2: Danh Mục Vật Tư Sơn &amp; Màu Sơn (Theo Khảo Sát Thực Tế)
              </h4>
              <p className="text-[11px] text-slate-500">
                Sơn chính hãng cam kết đúng chủng loại, mã màu và số lượng do Giám sát viên khảo sát
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            {materialsList.length} sản phẩm
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">STT</th>
                <th className="py-2.5 px-3">Hãng sơn &amp; Tên sản phẩm</th>
                <th className="py-2.5 px-3">Mã màu &amp; Ô màu</th>
                <th className="py-2.5 px-3 text-center">Đơn vị</th>
                <th className="py-2.5 px-3 text-right">Đơn giá</th>
                <th className="py-2.5 px-3 text-center">Số lượng</th>
                <th className="py-2.5 px-3 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayMaterials.length > 0 ? (
                displayMaterials.map((m, idx) => {
                  const isCancelledByService = Boolean(
                    m.bookingServiceId && cancelledServiceIds.has(String(m.bookingServiceId))
                  );
                  const qty = Number(m.quantity || 1);
                  const uPrice = Number(m.unitPrice || 0);
                  const subTotal = m.totalPrice ? Number(m.totalPrice) : qty * uPrice;

                  return (
                    <tr
                      key={idx}
                      className={
                        isCancelledByService
                          ? "bg-slate-50/60 text-slate-400 opacity-60"
                          : "hover:bg-slate-50/60 transition"
                      }
                    >
                      <td className="py-2.5 px-3 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="space-y-1">
                          <span
                            className={`font-bold block ${
                              isCancelledByService ? "line-through text-slate-400" : "text-slate-900"
                            }`}
                          >
                            [{m.brandName || "Dulux"}] {m.productName || "Sơn nội thất"}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {m.serviceName && (
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                  isCancelledByService
                                    ? "bg-rose-50 text-rose-600 border-rose-200"
                                    : "bg-blue-50 text-[#1E3A8A] border-blue-200"
                                }`}
                              >
                                Gói: {m.serviceName}
                              </span>
                            )}
                            {isCancelledByService && (
                              <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">
                                Đã hủy theo dịch vụ
                              </span>
                            )}
                            {m.coveragePerUnit && !isCancelledByService && (
                              <span className="text-[10px] text-slate-400">
                                Định mức: ~{m.coveragePerUnit} m²/{m.unit || "thùng"}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div
                          onClick={() => setZoomColor(m)}
                          className="flex items-center gap-2 cursor-pointer group/m hover:text-blue-700 transition"
                          title="Bấm để phóng to mã màu"
                        >
                          <span
                            className="w-5 h-5 rounded-md border border-slate-300 shadow-2xs shrink-0 group-hover/m:scale-110 transition flex items-center justify-center relative overflow-hidden"
                            style={{ backgroundColor: m.hexCode || "#F8FAFC" }}
                          >
                            <Maximize2 className="w-2.5 h-2.5 text-white/80 opacity-0 group-hover/m:opacity-100 transition drop-shadow-xs" />
                          </span>
                          <div>
                            <span className="font-bold text-slate-800 group-hover/m:text-blue-700 font-mono text-[11px] block">
                              {m.colorCode || "—"}
                            </span>
                            <span className="text-[10.5px] text-slate-500 block">
                              {m.colorName || "Trắng"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700 font-medium">
                        {m.unit || "Thùng 18L"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                        {formatMoney(uPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-900">
                        {qty}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold">
                        {isCancelledByService ? (
                          <div>
                            <span className="line-through text-slate-400 text-xs block">
                              {formatMoney(subTotal)}
                            </span>
                            <span className="text-rose-600 text-[11px] block">
                              0 ₫ (Đã hủy)
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#D97706] text-xs">
                            {formatMoney(subTotal)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-slate-400 italic">
                    {booking.latestDetail?.materialNote ||
                      "Chưa có danh mục vật tư sơn chi tiết từ Giám sát viên"}
                  </td>
                </tr>
              )}
            </tbody>
            {materialsList.length > 0 && (
              <tfoot className="bg-slate-50/70 border-t border-slate-200 font-bold">
                <tr>
                  <td colSpan={6} className="py-2 px-3 text-right text-slate-700">
                    Cộng tiền vật tư sơn:
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-[#D97706] text-sm">
                    {formatMoney(effectiveMaterialCost)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* KHUNG TỔNG KẾT TÀI CHÍNH & HỢP ĐỒNG (TÍCH HỢP 3 Ô CHỈ SỐ THEN CHỐT) */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-[#1E3A8A] text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-4">
        {/* Header khung tổng kết */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h4 className="font-black text-sm uppercase tracking-wider text-white">
                Khung Tổng Kết Dự Toán &amp; Hợp Đồng
              </h4>
              <p className="text-[11px] text-slate-300">
                Tổng hợp chi phí trọn gói, tiến độ thi công và lịch khởi công công trình
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-full flex items-center gap-1 self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Hợp Đồng Trọn Gói (Fixed-Price)</span>
          </span>
        </div>

        {/* 3 Ô CHỈ SỐ THEN CHỐT: TỔNG DỰ TOÁN - THỜI GIAN DỰ KIẾN - LỊCH KHỞI CÔNG */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Ô 1: Tổng dự toán */}
          <div className="bg-white/10 hover:bg-white/15 transition border border-amber-400/30 rounded-xl p-3.5 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-amber-200/90 text-[11px] font-bold uppercase tracking-wider">
                Tổng Dự Toán
              </span>
              <Receipt className="w-4 h-4 text-amber-400 opacity-80" />
            </div>
            <span className="text-xl sm:text-2xl font-black font-mono text-amber-300 block mt-1 tracking-tight">
              {formatMoney(effectiveTotal)}
            </span>
            <span className="text-[10px] text-slate-300 block mt-0.5">
              Cam kết trọn gói, không phát sinh
            </span>
          </div>

          {/* Ô 2: Thời gian dự kiến */}
          <div className="bg-white/5 hover:bg-white/10 transition border border-white/10 rounded-xl p-3.5 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 text-[11px] font-semibold uppercase tracking-wider">
                Thời Gian Dự Kiến
              </span>
              <Clock className="w-4 h-4 text-blue-300 opacity-80" />
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-base sm:text-lg font-bold text-white block">
                {estimatedDaysText}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Từ ngày bàn giao mặt bằng thi công
            </span>
          </div>

          {/* Ô 3: Lịch khởi công */}
          <div className="bg-white/5 hover:bg-white/10 transition border border-white/10 rounded-xl p-3.5 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 text-[11px] font-semibold uppercase tracking-wider">
                Lịch Khởi Công
              </span>
              <Calendar className="w-4 h-4 text-emerald-300 opacity-80" />
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-base sm:text-lg font-bold text-white block">
                {startDateText}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Theo lịch hẹn thống nhất với khách hàng
            </span>
          </div>
        </div>

        {/* Bóc tách cơ cấu tài chính & lộ trình thanh toán */}
        <div className="pt-2 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* Cột trái: Bóc tách thành phần */}
          <div className="bg-white/5 rounded-xl p-3 space-y-1.5 border border-white/5">
            <span className="text-slate-400 text-[10.5px] font-semibold uppercase tracking-wider block">
              Bóc tách cơ cấu chi phí:
            </span>
            <div className="flex items-center justify-between text-slate-200 text-[11.5px]">
              <span>1. Chi phí nhân công thi công ({activeServices.length} gói):</span>
              <strong className="font-mono text-white">{formatMoney(laborTotal)}</strong>
            </div>
            <div className="flex items-center justify-between text-slate-200 text-[11.5px]">
              <span>2. Chi phí vật tư sơn cam kết:</span>
              <strong className="font-mono text-amber-300">{formatMoney(effectiveMaterialCost)}</strong>
            </div>
            <div className="pt-1 border-t border-white/10 flex items-center justify-between font-bold text-white">
              <span>Tổng chi phí công trình:</span>
              <span className="font-mono text-amber-400 text-sm">{formatMoney(effectiveTotal)}</span>
            </div>
          </div>

          {/* Cột phải: Lộ trình thanh toán 2 đợt */}
          <div className="bg-white/5 rounded-xl p-3 space-y-1.5 border border-white/5">
            <span className="text-slate-400 text-[10.5px] font-semibold uppercase tracking-wider block">
              Lộ trình thanh toán chuẩn hóa:
            </span>
            <div className="flex items-center justify-between text-slate-200 text-[11.5px]">
              <span>Đợt 1 - Đặt cọc triển khai (30%):</span>
              <strong className="font-mono text-white">{formatMoney(depositAmount)}</strong>
            </div>
            <div className="flex items-center justify-between text-slate-200 text-[11.5px]">
              <span>Đợt 2 - Tất toán sau nghiệm thu (70%):</span>
              <strong className="font-mono text-amber-300">{formatMoney(remainingAmount)}</strong>
            </div>
            <div className="pt-1 border-t border-white/10 text-[10.5px] text-emerald-300 flex items-center gap-1 italic">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Tuyệt đối không phát sinh phụ phí hay thu tiền vật tư thiếu từ Quý khách.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal phóng to mã màu khi bấm vào bảng vật tư */}
      <ColorDetailZoomModal
        isOpen={Boolean(zoomColor)}
        color={zoomColor}
        onClose={() => setZoomColor(null)}
      />
    </div>
  );
}

