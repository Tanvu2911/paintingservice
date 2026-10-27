import React, { useMemo } from "react";
import { Camera, X, ClipboardList, Calculator } from "lucide-react";
import { formatMoney } from "../../../../util/formatters";

export default function SurveyReportModal({
  selectedJob,
  surveyNote,
  setSurveyNote,
  materialNote,
  setMaterialNote,
  serviceAreas = {},
  setServiceAreas,
  surveyPreviewUrls,
  handleSelectImages,
  removeSurveyPreview,
  closeModal,
  submitting,
  handleSubmitSurveyReport,
}) {
  if (!selectedJob) return null;

  const activeServices = useMemo(() => {
    return (selectedJob.bookingServices || []).filter((s) => !s.cancelled);
  }, [selectedJob]);

  // Tính tổng dự toán đề xuất từ diện tích thực tế nhập vào
  const totalSuggestedPrice = useMemo(() => {
    if (activeServices.length > 0) {
      return activeServices.reduce((sum, item) => {
        const area = Number(serviceAreas?.[item.id] !== undefined ? serviceAreas[item.id] : (item.actualArea || item.estimatedArea || 0));
        const unitPrice = Number(item.servicePrice || item.service?.basePrice || 0);
        return sum + (area * unitPrice);
      }, 0);
    }
    const singleArea = Number(serviceAreas?.single || 0);
    const unitPrice = Number(selectedJob.servicePrice || 0);
    return singleArea * unitPrice;
  }, [activeServices, serviceAreas, selectedJob]);

  const handleAreaChange = (itemId, val) => {
    if (!setServiceAreas) return;
    setServiceAreas((prev) => ({
      ...prev,
      [itemId]: val,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div>
            <h3 className="font-bold text-slate-900 text-base sm:text-lg">
              Báo Cáo Khảo Sát #{selectedJob.id}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedJob.serviceName} • {selectedJob.address}
            </p>
          </div>
          <button
            onClick={closeModal}
            className="w-7 h-7 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Thông tin yêu cầu ban đầu của khách hàng */}
          {selectedJob.description && (
            <div className="p-3 bg-blue-50/80 rounded-lg border border-blue-200/80">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
                  <span>Yêu cầu ban đầu từ khách ({selectedJob.customerName || "Khách hàng"}):</span>
                </span>
                {selectedJob.appointmentTime && (
                  <span className="text-[10px] font-mono text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                    Giờ hẹn: {selectedJob.appointmentTime.slice(0, 5)}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 italic leading-relaxed whitespace-pre-wrap">
                "{selectedJob.description}"
              </p>
            </div>
          )}
          {/* Nhập Khối lượng / Diện tích thực tế khảo sát & Tính toán Dự toán đề xuất */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
                <span>Khối lượng khảo sát &amp; Dự toán nháp đề xuất</span>
              </span>
              {totalSuggestedPrice > 0 && (
                <span className="text-[11px] font-bold text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-full border border-blue-200">
                  Dự toán đề xuất: {formatMoney(totalSuggestedPrice)}
                </span>
              )}
            </div>

            {activeServices.length > 0 ? (
              <div className="space-y-2">
                {activeServices.map((item, idx) => {
                  const area = serviceAreas?.[item.id] !== undefined
                    ? serviceAreas[item.id]
                    : (item.actualArea || item.estimatedArea || "");
                  const unitPrice = Number(item.servicePrice || item.service?.basePrice || 0);
                  const itemTotal = Number(area || 0) * unitPrice;

                  return (
                    <div
                      key={item.id || idx}
                      className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {idx + 1}. {item.serviceName || item.service?.name || "Dịch vụ sơn"}
                        </span>
                        {unitPrice > 0 && (
                          <span className="text-[10px] text-slate-500 font-medium">
                            Đơn giá: {formatMoney(unitPrice)}/m²
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] text-slate-600 font-semibold mb-0.5">
                            Diện tích / Khối lượng thực tế (m²):
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={area}
                            onChange={(e) => handleAreaChange(item.id, e.target.value)}
                            placeholder="VD: 85.5"
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono font-bold focus:bg-white focus:border-blue-600 outline-none"
                          />
                        </div>
                        {unitPrice > 0 && (
                          <div className="text-right sm:w-40 pt-3">
                            <span className="text-[10px] text-slate-500 block">Thành tiền nháp:</span>
                            <span className="text-xs font-bold text-slate-900 font-mono">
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
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <label className="block text-[10px] text-slate-600 font-semibold mb-0.5">
                  Diện tích / Khối lượng thực tế công trình (m²):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={serviceAreas?.single || ""}
                    onChange={(e) => handleAreaChange("single", e.target.value)}
                    placeholder="VD: 100"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono font-bold focus:bg-white focus:border-blue-600 outline-none"
                  />
                  {totalSuggestedPrice > 0 && (
                    <span className="text-xs font-bold text-blue-700 font-mono whitespace-nowrap">
                      ≈ {formatMoney(totalSuggestedPrice)}
                    </span>
                  )}
                </div>
              </div>
            )}
            <p className="text-[10px] text-slate-500 italic">
              * Hệ thống sẽ tự tính toán giá trị dự toán đề xuất và gửi đến Admin duyệt khi bạn nộp báo cáo.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Nội dung khảo sát hiện trạng *
            </label>
            <textarea
              value={surveyNote}
              onChange={(e) => setSurveyNote(e.target.value)}
              rows={4}
              placeholder="Mô tả hiện trạng công trình, diện tích, độ ẩm tường, các hạng mục cần khắc phục..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Vật tư &amp; Giá dự kiến
            </label>
            <textarea
              value={materialNote}
              onChange={(e) => setMaterialNote(e.target.value)}
              rows={3}
              placeholder="Liệt kê loại sơn, số lượng thùng/lon, bột bả, keo chống thấm..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-slate-900" />
              <span>Ảnh chụp khảo sát hiện trường</span>
            </label>
            <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:border-blue-600 hover:bg-slate-50 transition">
              <Camera className="w-6 h-6 text-slate-500 mb-1" />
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
              <div className="mt-3 grid grid-cols-4 gap-2">
                {surveyPreviewUrls.map((url, index) => (
                  <div
                    key={index}
                    className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 group shadow-xs"
                  >
                    <img
                      src={url}
                      alt={`survey-preview-${index}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeSurveyPreview(index)}
                      className="absolute top-1 right-1 w-5 h-5 bg-blue-600 text-white rounded-full text-xs font-bold flex items-center justify-center shadow-xs cursor-pointer"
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
            className="px-4 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition cursor-pointer"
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
  );
}


