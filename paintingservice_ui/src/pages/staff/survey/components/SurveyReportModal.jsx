import React, { useMemo, useState } from "react";
import { Camera, X, ClipboardList, Calculator, Paintbrush, Plus, Trash2, Sparkles, Info, Maximize2 } from "lucide-react";
import { formatMoney } from "../../../../util/formatters";
import PaintColorCatalogModal from "../../../../components/common/PaintColorCatalogModal";
import ImageLightboxModal from "../../../../components/common/ImageLightboxModal";

export default function SurveyReportModal({
  selectedJob,
  surveyNote,
  setSurveyNote,
  materialNote,
  setMaterialNote,
  serviceAreas = {},
  setServiceAreas,
  surveyMaterials = [],
  setSurveyMaterials,
  surveyPreviewUrls,
  handleSelectImages,
  removeSurveyPreview,
  closeModal,
  submitting,
  handleSubmitSurveyReport,
}) {
  const [catalogPickerOpen, setCatalogPickerOpen] = useState(false);
  const [zoomPreviewUrl, setZoomPreviewUrl] = useState(null);

  if (!selectedJob) return null;

  const activeServices = useMemo(() => {
    return (selectedJob.bookingServices || []).filter((s) => !s.cancelled);
  }, [selectedJob]);

  // Tổng diện tích đo đạc thực tế
  const totalArea = useMemo(() => {
    if (activeServices.length > 0) {
      return activeServices.reduce((sum, item) => {
        const area = Number(
          serviceAreas?.[item.id] !== undefined
            ? serviceAreas[item.id]
            : (item.actualArea || item.estimatedArea || 0)
        );
        return sum + area;
      }, 0);
    }
    return Number(serviceAreas?.single || 0);
  }, [activeServices, serviceAreas]);

  // 1. Tiền nhân công dịch vụ
  const totalLaborPrice = useMemo(() => {
    if (activeServices.length > 0) {
      return activeServices.reduce((sum, item) => {
        const area = Number(
          serviceAreas?.[item.id] !== undefined
            ? serviceAreas[item.id]
            : (item.actualArea || item.estimatedArea || 0)
        );
        const unitPrice = Number(item.servicePrice || item.service?.basePrice || 0);
        return sum + (area * unitPrice);
      }, 0);
    }
    const singleArea = Number(serviceAreas?.single || 0);
    const unitPrice = Number(selectedJob.servicePrice || 0);
    return singleArea * unitPrice;
  }, [activeServices, serviceAreas, selectedJob]);

  // 2. Tổng tiền vật tư sơn
  const totalMaterialPrice = useMemo(() => {
    return (surveyMaterials || []).reduce((sum, m) => {
      const q = Number(m.quantity || 1);
      const u = Number(m.unitPrice || 0);
      const t = m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : q * u;
      return sum + t;
    }, 0);
  }, [surveyMaterials]);

  // 3. Tổng dự toán đề xuất = Nhân công + Vật tư sơn
  const totalSuggestedPrice = totalLaborPrice + totalMaterialPrice;

  const handleAreaChange = (itemId, val) => {
    if (!setServiceAreas) return;
    setServiceAreas((prev) => ({
      ...prev,
      [itemId]: val,
    }));
  };

  const [targetServiceIdForPaint, setTargetServiceIdForPaint] = useState(
    activeServices[0]?.id ? String(activeServices[0].id) : ""
  );

  // Đảm bảo targetServiceIdForPaint luôn trỏ tới 1 activeService hợp lệ
  const effectiveTargetServiceId = useMemo(() => {
    if (activeServices.length === 0) return "";
    const exists = activeServices.some((s) => String(s.id) === String(targetServiceIdForPaint));
    return exists ? String(targetServiceIdForPaint) : String(activeServices[0].id);
  }, [activeServices, targetServiceIdForPaint]);

  // Thêm sản phẩm sơn từ PaintCatalog gắn liền với gói dịch vụ mục tiêu
  const handleSelectColorFromCatalog = (catalogItem) => {
    if (!setSurveyMaterials) return;

    // Tìm gói dịch vụ áp dụng
    const targetService =
      activeServices.find((s) => String(s.id) === String(effectiveTargetServiceId)) ||
      activeServices[0] ||
      null;
    const targetServiceId = targetService?.id || null;
    const targetServiceName = targetService?.serviceName || targetService?.service?.name || null;

    // Kiểm tra xem sản phẩm sơn này đã được chọn cho CHÍNH gói dịch vụ này chưa
    const existingIndex = (surveyMaterials || []).findIndex(
      (m) =>
        (m.catalogId === catalogItem.id ||
          (m.colorCode === catalogItem.colorCode && m.productName === catalogItem.productName)) &&
        String(m.bookingServiceId || "") === String(targetServiceId || "")
    );

    if (existingIndex >= 0) {
      // Đã có -> tăng số lượng lên 1
      setSurveyMaterials((prev) => {
        const next = [...prev];
        const currentQty = Number(next[existingIndex].quantity || 1) + 1;
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: currentQty,
          totalPrice: currentQty * Number(next[existingIndex].unitPrice || 0),
        };
        return next;
      });
    } else {
      // Thêm mới kèm bookingServiceId & serviceName
      const defaultQty = 1;
      const newItem = {
        catalogId: catalogItem.id,
        brandName: catalogItem.brandName,
        productName: catalogItem.productName,
        colorCode: catalogItem.colorCode,
        colorName: catalogItem.colorName,
        hexCode: catalogItem.hexCode,
        unit: catalogItem.unit,
        unitPrice: catalogItem.unitPrice,
        coveragePerUnit: catalogItem.coveragePerUnit,
        quantity: defaultQty,
        totalPrice: catalogItem.unitPrice * defaultQty,
        bookingServiceId: targetServiceId,
        serviceName: targetServiceName,
      };
      setSurveyMaterials((prev) => [...(prev || []), newItem]);
    }

    setCatalogPickerOpen(false);
  };

  // Thay đổi gói dịch vụ áp dụng cho một dòng vật tư đã chọn
  const handleMaterialServiceChange = (index, newServiceId) => {
    if (!setSurveyMaterials) return;
    const targetService = activeServices.find((s) => String(s.id) === String(newServiceId));
    setSurveyMaterials((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        bookingServiceId: targetService?.id || null,
        serviceName: targetService?.serviceName || targetService?.service?.name || null,
      };
      return next;
    });
  };

  // Cập nhật số lượng vật tư: cho phép xóa trống khi đang gõ
  const handleMaterialQtyChange = (index, rawVal) => {
    if (!setSurveyMaterials) return;
    const cleanVal = typeof rawVal === "string" ? rawVal.replace(/[^\d]/g, "") : String(rawVal || "");
    setSurveyMaterials((prev) => {
      const next = [...prev];
      const item = next[index];
      const parsedNum = cleanVal === "" ? "" : parseInt(cleanVal, 10);
      next[index] = {
        ...item,
        quantity: parsedNum,
        totalPrice: (typeof parsedNum === "number" ? parsedNum : 0) * Number(item.unitPrice || 0),
      };
      return next;
    });
  };

  // Chuẩn hóa khi blur ra ngoài nếu để trống hoặc 0 thì về 1
  const handleMaterialQtyBlur = (index) => {
    if (!setSurveyMaterials) return;
    setSurveyMaterials((prev) => {
      const next = [...prev];
      const item = next[index];
      const val = Number(item.quantity);
      const safeQty = !val || val <= 0 ? 1 : Math.floor(val);
      next[index] = {
        ...item,
        quantity: safeQty,
        totalPrice: safeQty * Number(item.unitPrice || 0),
      };
      return next;
    });
  };

  // Gợi ý số lượng thùng/lon dựa trên diện tích của chính gói dịch vụ đó
  const handleSuggestQuantity = (index) => {
    if (!setSurveyMaterials) return;
    const item = surveyMaterials[index];
    const coverage = Number(item.coveragePerUnit) || 80.0;

    let relevantArea = 0;
    if (item.bookingServiceId) {
      const customArea = serviceAreas?.[item.bookingServiceId];
      if (customArea !== undefined && customArea !== "" && customArea !== null && Number(customArea) > 0) {
        relevantArea = Number(customArea);
      } else {
        const s = activeServices.find((it) => String(it.id) === String(item.bookingServiceId));
        relevantArea = Number(s?.actualArea || s?.estimatedArea || 0);
      }
    }
    if (relevantArea <= 0) {
      relevantArea = totalArea > 0 ? totalArea : 80.0;
    }

    // Gợi ý tính theo định mức: (area / coverage)
    const suggested = Math.max(1, Math.ceil(relevantArea / coverage));
    handleMaterialQtyChange(index, suggested);
  };

  // Xóa vật tư
  const handleRemoveMaterial = (index) => {
    if (!setSurveyMaterials) return;
    setSurveyMaterials((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
        <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200">
          {/* Modal Header */}
          <div className="p-4 sm:p-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
            <div>
              <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                Biên Bản Khảo Sát &amp; Dự Toán #{selectedJob.id}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedJob.serviceName} • {selectedJob.address}
              </p>
            </div>
            <button
              onClick={closeModal}
              className="w-8 h-8 rounded-xl hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1 text-xs">
            {/* Thông tin yêu cầu ban đầu của khách hàng */}
            {selectedJob.description && (
              <div className="p-3.5 bg-blue-50/80 rounded-xl border border-blue-200/80 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-[#1E3A8A]" strokeWidth={1.75} />
                    <span>Yêu cầu ban đầu từ khách ({selectedJob.customerName || "Khách hàng"}):</span>
                  </span>
                  {selectedJob.appointmentTime && (
                    <span className="text-[10.5px] font-mono text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                      Giờ hẹn: {selectedJob.appointmentTime.slice(0, 5)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 italic leading-relaxed whitespace-pre-wrap">
                  "{selectedJob.description}"
                </p>
              </div>
            )}

            {/* PHẦN 1: KHỐI LƯỢNG / DIỆN TÍCH THỰC TẾ & NHÂN CÔNG DỊCH VỤ */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-[#1E3A8A]" strokeWidth={1.75} />
                  <span>1. Khối Lượng Khảo Sát &amp; Tiền Nhân Công</span>
                </span>
                <span className="text-[11px] font-bold text-[#1E3A8A] bg-blue-100/80 px-2.5 py-0.5 rounded-full border border-blue-200">
                  Nhân công: {formatMoney(totalLaborPrice)}
                </span>
              </div>

              {activeServices.length > 0 ? (
                <div className="space-y-2">
                  {activeServices.map((item, idx) => {
                    const area =
                      serviceAreas?.[item.id] !== undefined
                        ? serviceAreas[item.id]
                        : (item.actualArea || item.estimatedArea || "");
                    const unitPrice = Number(item.servicePrice || item.service?.basePrice || 0);
                    const itemTotal = Number(area || 0) * unitPrice;

                    return (
                      <div
                        key={item.id || idx}
                        className="p-3 bg-white rounded-xl border border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-900">
                            {idx + 1}. {item.serviceName || item.service?.name || "Dịch vụ sơn"}
                          </span>
                          {unitPrice > 0 && (
                            <span className="text-[11px] text-slate-500 font-medium">
                              Đơn giá nhân công: {formatMoney(unitPrice)}/m²
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <label className="block text-[10.5px] text-slate-600 font-semibold mb-0.5">
                              Diện tích đo đạc thực tế (m²):
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              value={area}
                              onChange={(e) => handleAreaChange(item.id, e.target.value)}
                              placeholder="VD: 85.5"
                              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                            />
                          </div>
                          {unitPrice > 0 && (
                            <div className="text-right sm:w-44 pt-3">
                              <span className="text-[10px] text-slate-400 block">Thành tiền nhân công:</span>
                              <span className="text-xs font-black text-[#1E3A8A] font-mono">
                                {itemTotal > 0 ? formatMoney(itemTotal) : "—"}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white p-3 rounded-xl border border-slate-200">
                  <label className="block text-[10.5px] text-slate-600 font-semibold mb-0.5">
                    Diện tích / Khối lượng thực tế công trình (m²):
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={serviceAreas?.single || ""}
                      onChange={(e) => handleAreaChange("single", e.target.value)}
                      placeholder="VD: 100"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-[#1E3A8A] focus:outline-none"
                    />
                    {totalLaborPrice > 0 && (
                      <span className="text-xs font-bold text-[#1E3A8A] font-mono whitespace-nowrap">
                        ≈ {formatMoney(totalLaborPrice)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* PHẦN 2: CHỌN VẬT TƯ SƠN & MÀU SƠN (THEO TỪNG DỊCH VỤ) */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center shrink-0">
                    <Paintbrush className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      2. Chọn Vật Tư Sơn &amp; Màu Sơn (Theo Từng Dịch Vụ)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Vật tư sơn được liên kết với từng gói dịch vụ. Nếu khách hủy dịch vụ nào, phần sơn của dịch vụ đó sẽ tự động loại bỏ.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                  {activeServices.length > 1 && (
                    <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-xl border border-slate-200">
                      <span className="text-[10.5px] font-bold text-slate-600 whitespace-nowrap">
                        Gói cần thêm:
                      </span>
                      <select
                        value={effectiveTargetServiceId}
                        onChange={(e) => setTargetServiceIdForPaint(e.target.value)}
                        className="text-[11px] font-bold text-[#1E3A8A] bg-white border border-slate-200 rounded-lg px-2 py-0.5 focus:outline-none"
                      >
                        {activeServices.map((srv, sIdx) => (
                          <option key={srv.id} value={srv.id}>
                            {sIdx + 1}. {srv.serviceName || srv.service?.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setCatalogPickerOpen(true)}
                    className="px-3.5 py-1.5 bg-[#1E3A8A] hover:bg-blue-950 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Chọn sơn từ Catalog</span>
                  </button>
                </div>
              </div>

              {/* Danh sách vật tư sơn đã chọn */}
              {(surveyMaterials || []).length === 0 ? (
                <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 space-y-2">
                  <Paintbrush className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="font-semibold text-slate-700">Chưa có mã màu sơn nào được chọn</p>
                  <p className="text-slate-400 text-[11px] max-w-md mx-auto">
                    Bấm nút <strong>"Chọn sơn từ Catalog"</strong> ở trên để duyệt bảng màu chính hãng và chốt mã màu cho từng gói dịch vụ.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(surveyMaterials || []).map((m, idx) => {
                    const qty = Number(m.quantity || 1);
                    const unitPrice = Number(m.unitPrice || 0);
                    const itemTotal = m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : qty * unitPrice;

                    return (
                      <div
                        key={m.catalogId || idx}
                        className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        {/* Cột 1: Thông tin sản phẩm & Mã màu & Gói dịch vụ áp dụng */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-black uppercase text-[#1E3A8A] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {m.brandName || "Dulux"}
                            </span>
                            <span className="font-bold text-slate-900 truncate">
                              {m.productName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 pl-0.5 flex-wrap">
                            <span
                              className="w-4 h-4 rounded-md border border-slate-300 shadow-2xs shrink-0"
                              style={{ backgroundColor: m.hexCode || "#F8FAFC" }}
                              title={`Mã màu: ${m.colorCode}`}
                            />
                            <span className="font-mono font-bold text-slate-800 text-[11px]">
                              {m.colorCode}
                            </span>
                            <span className="text-slate-400">•</span>
                            <span className="text-slate-600 text-[11px] font-medium">
                              {m.colorName}
                            </span>
                            <span className="text-slate-400">•</span>
                            <span className="text-slate-500 font-mono text-[10.5px]">
                              {formatMoney(unitPrice)}/{m.unit || "thùng"}
                            </span>
                          </div>

                          {/* Chọn / Hiển thị gói dịch vụ áp dụng */}
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <span className="text-[10.5px] text-slate-500 font-semibold">Dịch vụ:</span>
                            {activeServices.length > 1 ? (
                              <select
                                value={m.bookingServiceId || ""}
                                onChange={(e) => handleMaterialServiceChange(idx, e.target.value)}
                                className="text-[10.5px] font-bold text-[#1E3A8A] bg-white border border-blue-200 rounded-lg px-2 py-0.5 focus:outline-none shadow-2xs cursor-pointer"
                              >
                                {activeServices.map((srv, sIdx) => (
                                  <option key={srv.id} value={srv.id}>
                                    {sIdx + 1}. {srv.serviceName || srv.service?.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-[10.5px] font-bold text-[#1E3A8A] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                {m.serviceName || activeServices[0]?.serviceName || activeServices[0]?.service?.name || "Dịch vụ sơn"}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Cột 2: Số lượng, nút gợi ý & thành tiền */}
                        <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                          {/* Số lượng */}
                          <div className="flex items-center gap-1.5">
                            <label className="text-[10.5px] text-slate-500 font-medium">SL:</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={m.quantity !== undefined && m.quantity !== null ? m.quantity : ""}
                              onChange={(e) => handleMaterialQtyChange(idx, e.target.value)}
                              onBlur={() => handleMaterialQtyBlur(idx)}
                              placeholder="1"
                              className="w-16 px-2 py-1 text-center bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                              title="Nhập trực tiếp số lượng (có thể xóa sửa tự do)"
                            />
                            <span className="text-[10.5px] text-slate-500">{m.unit || "thùng"}</span>
                          </div>

                          {/* Nút gợi ý số lượng */}
                          <button
                            type="button"
                            onClick={() => handleSuggestQuantity(idx)}
                            className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[10.5px] font-bold flex items-center gap-1 transition cursor-pointer"
                            title={`Gợi ý SL theo diện tích dịch vụ: ${m.serviceName || "công trình"}`}
                          >
                            <Sparkles className="w-3 h-3 text-[#D97706]" />
                            <span>Gợi ý SL</span>
                          </button>

                          {/* Thành tiền */}
                          <div className="w-28 text-right">
                            <span className="text-xs font-black font-mono text-[#D97706] block">
                              {formatMoney(itemTotal)}
                            </span>
                          </div>

                          {/* Nút xóa */}
                          <button
                            type="button"
                            onClick={() => handleRemoveMaterial(idx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                            title="Xóa sản phẩm này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 font-bold text-xs">
                    <span className="text-slate-600">Cộng tiền vật tư sơn:</span>
                    <span className="font-mono text-sm text-[#D97706]">
                      {formatMoney(totalMaterialPrice)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* KHUNG TỔNG KẾT DỰ TOÁN ĐỀ XUẤT */}
            <div className="bg-[#1E3A8A] text-white p-4 rounded-2xl space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-xs font-bold text-slate-200">
                  Tổng Dự Toán Đề Xuất Gửi Admin Duyệt:
                </span>
                <span className="text-lg font-black font-mono text-amber-400">
                  {formatMoney(totalSuggestedPrice)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                <div>
                  Tiền nhân công dịch vụ: <strong className="text-white font-mono">{formatMoney(totalLaborPrice)}</strong>
                </div>
                <div className="text-right">
                  Tổng tiền vật tư sơn: <strong className="text-amber-300 font-mono">{formatMoney(totalMaterialPrice)}</strong>
                </div>
              </div>
            </div>

            {/* Ghi chú hiện trạng */}
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Nội dung khảo sát hiện trạng *
              </label>
              <textarea
                value={surveyNote}
                onChange={(e) => setSurveyNote(e.target.value)}
                rows={3}
                placeholder="Mô tả hiện trạng công trình, diện tích, độ ẩm tường, các hạng mục cần khắc phục..."
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1E3A8A]"
              />
            </div>

            {/* Ảnh khảo sát */}
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-slate-900" />
                <span>Ảnh chụp khảo sát hiện trường</span>
              </label>
              <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-[#1E3A8A] hover:bg-slate-50 transition">
                <Camera className="w-5 h-5 text-slate-400 mb-1" />
                <p className="text-xs text-slate-500">
                  Nhấp để chọn ảnh khảo sát hiện trường
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleSelectImages(e, "survey")}
                />
              </label>

              {surveyPreviewUrls.length > 0 && (
                <div className="mt-3 grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {surveyPreviewUrls.map((url, index) => (
                    <div
                      key={index}
                      onClick={() => setZoomPreviewUrl(url)}
                      className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 group shadow-xs cursor-pointer hover:border-[#1E3A8A] transition"
                      title="Bấm để phóng to xem ảnh"
                    >
                      <img
                        src={url}
                        alt={`survey-preview-${index}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                      <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white pointer-events-none">
                        <Maximize2 className="w-4 h-4 text-white drop-shadow-xs" />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSurveyPreview(index);
                        }}
                        className="absolute top-1 right-1 w-5 h-5 bg-rose-600 text-white rounded-full text-xs font-bold flex items-center justify-center shadow-xs cursor-pointer hover:bg-rose-700 z-10"
                        title="Xóa ảnh này"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
            <button
              onClick={closeModal}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              onClick={handleSubmitSurveyReport}
              disabled={submitting}
              className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-blue-950 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
            >
              {submitting ? "Đang xử lý..." : "Lưu & Gửi Báo Cáo Khảo Sát"}
            </button>
          </div>
        </div>
      </div>

      {/* Modal Chọn Sơn & Màu Sơn từ PaintCatalog */}
      {catalogPickerOpen && (
        <PaintColorCatalogModal
          isOpen={catalogPickerOpen}
          onClose={() => setCatalogPickerOpen(false)}
          onSelectColor={handleSelectColorFromCatalog}
        />
      )}

      {/* Lightbox phóng to ảnh khảo sát khi đang nộp báo cáo */}
      {zoomPreviewUrl && (
        <ImageLightboxModal
          imageUrl={zoomPreviewUrl}
          onClose={() => setZoomPreviewUrl(null)}
        />
      )}
    </>
  );
}
