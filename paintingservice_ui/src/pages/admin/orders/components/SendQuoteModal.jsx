import React, { useEffect, useRef, useState } from "react";
import Modal from "../../../../components/common/Modal";
import { formatMoney } from "../../../../util/formatters";
import { parseNegotiationInfo } from "../../../../util/orderFlowUtils";
import { PenTool, CheckCircle, RotateCcw, X, Palette, Paintbrush, ReceiptText } from "lucide-react";

export default function SendQuoteModal({
  quoteModalOpen,
  setQuoteModalOpen,
  order,
  contract,
  quoteTotal,
  setQuoteTotal,
  quoteDeposit,
  setQuoteDeposit,
  quoteEstimatedDays,
  setQuoteEstimatedDays,
  quoteWarrantyYears,
  setQuoteWarrantyYears,
  handleSendQuote,
  showToast,
}) {
  const canvasRef = useRef(null);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  // Lấy chữ ký đã lưu trong localStorage hoặc từ hợp đồng cũ
  const savedDefaultSig = typeof window !== "undefined"
    ? localStorage.getItem("admin_default_signature") || ""
    : "";
  const existingSig = contract?.adminSignatureImg || savedDefaultSig;

  const [useExisting, setUseExisting] = useState(Boolean(existingSig));
  const [serviceItemsList, setServiceItemsList] = useState([]);

  // Lưu giá trị tổng tiền ban đầu (không dùng state để tránh loop)
  const initialTotalRef = React.useRef("");

  const surveyMaterials = React.useMemo(() => {
    try {
      if (order?.surveyMaterialsJson) return JSON.parse(order.surveyMaterialsJson);
      const detail = order?.bookingDetails?.[0] || order?.latestDetail;
      if (detail?.surveyMaterialsJson) return JSON.parse(detail.surveyMaterialsJson);
    } catch {
      return [];
    }
    return [];
  }, [order]);

  const cancelledServiceIds = React.useMemo(() => {
    return new Set(
      (order?.bookingServices || []).filter((s) => s.cancelled).map((s) => String(s.id))
    );
  }, [order?.bookingServices]);

  const baseMaterialCost = React.useMemo(() => {
    if (surveyMaterials.length > 0) {
      return surveyMaterials.reduce((acc, it) => {
        if (it.bookingServiceId && cancelledServiceIds.has(String(it.bookingServiceId))) {
          return acc;
        }
        return acc + (Number(it.totalPrice) || 0);
      }, 0);
    }
    if (order?.baseMaterialCost != null && Number(order.baseMaterialCost) > 0 && cancelledServiceIds.size === 0) {
      return Number(order.baseMaterialCost);
    }
    return 0;
  }, [order, surveyMaterials, cancelledServiceIds]);

  // Reset hoặc khởi tạo canvas và danh sách dịch vụ khi mở modal
  useEffect(() => {
    if (!quoteModalOpen) return;

    if (existingSig) {
      setUseExisting(true);
    } else {
      setUseExisting(false);
    }
    setHasDrawnSignature(false);

    // Lưu lại giá trị tổng ban đầu để dùng khi chỉ có 1 dịch vụ (ưu tiên suggestedTotalPrice nếu chưa có totalAmount)
    const fallbackTotal = order?.totalAmount || order?.suggestedTotalPrice || quoteTotal || "";
    initialTotalRef.current = String(fallbackTotal);

    if (order?.suggestedTotalPrice && Number(order.suggestedTotalPrice) > 0) {
      if (!quoteTotal || Number(quoteTotal) === 0 || order?.status === "WAITING_ADMIN_QUOTE") {
        setQuoteTotal(String(order.suggestedTotalPrice));
        setQuoteDeposit(String(Math.round(Number(order.suggestedTotalPrice) * 0.3)));
      }
    }

    if (order?.bookingServices && order.bookingServices.length > 0) {
      // Chỉ hiển thị gói dịch vụ chưa bị hủy
      const activeServices = order.bookingServices.filter((s) => !s.cancelled);
      setServiceItemsList(
        activeServices.map((s) => {
          let itemPriceStr = "";
          if (s.price !== undefined && s.price !== null && Number(s.price) > 0) {
            itemPriceStr = String(s.price);
          } else if (s.suggestedPrice !== undefined && s.suggestedPrice !== null && Number(s.suggestedPrice) > 0) {
            itemPriceStr = String(s.suggestedPrice);
          } else if (activeServices.length === 1) {
            itemPriceStr = initialTotalRef.current;
          }

          return {
            id: s.id,
            serviceName: s.serviceName || "Dịch vụ sơn",
            servicePrice: s.servicePrice,
            serviceDescription: s.serviceDescription,
            actualArea: s.actualArea,
            price: itemPriceStr,
          };
        })
      );
    } else {
      setServiceItemsList([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteModalOpen, existingSig, order]);

  const handleItemChange = (index, field, value) => {
    setServiceItemsList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      if (field === "price") {
        const sumLabor = next.reduce((acc, it) => acc + (Number(it.price) || 0), 0);
        const sum = sumLabor + baseMaterialCost;
        if (sum > 0) {
          setQuoteTotal(String(sum));
          setQuoteDeposit(String(Math.round(sum * 0.3)));
        }
      }
      return next;
    });
  };

  // Init canvas drawing listeners
  useEffect(() => {
    if (!quoteModalOpen || useExisting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Thiết lập nét vẽ
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";

    let drawing = false;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const startPos = (e) => {
      e.preventDefault();
      drawing = true;
      setHasDrawnSignature(true);
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    const draw = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    };

    const stopPos = () => {
      drawing = false;
      ctx.closePath();
    };

    canvas.addEventListener("mousedown", startPos);
    canvas.addEventListener("mousemove", draw);
    canvas.addEventListener("mouseup", stopPos);
    canvas.addEventListener("mouseleave", stopPos);

    canvas.addEventListener("touchstart", startPos, { passive: false });
    canvas.addEventListener("touchmove", draw, { passive: false });
    canvas.addEventListener("touchend", stopPos);

    return () => {
      canvas.removeEventListener("mousedown", startPos);
      canvas.removeEventListener("mousemove", draw);
      canvas.removeEventListener("mouseup", stopPos);
      canvas.removeEventListener("mouseleave", stopPos);
      canvas.removeEventListener("touchstart", startPos);
      canvas.removeEventListener("touchmove", draw);
      canvas.removeEventListener("touchend", stopPos);
    };
  }, [quoteModalOpen, useExisting]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSignature(false);
  };

  if (!quoteModalOpen) return null;

  const negInfo = parseNegotiationInfo(order?.description);
  const proposedRawNumber = negInfo.proposedPrice
    ? negInfo.proposedPrice.replace(/[^\d]/g, "")
    : null;

  const onSubmit = () => {
    let finalSignature = null;

    if (useExisting && existingSig) {
      finalSignature = existingSig;
    } else if (hasDrawnSignature && canvasRef.current) {
      try {
        finalSignature = canvasRef.current.toDataURL("image/png");
        if (saveAsDefault && finalSignature) {
          localStorage.setItem("admin_default_signature", finalSignature);
        }
      } catch (err) {
        console.error("Lỗi trích xuất chữ ký:", err);
      }
    }

    if (!finalSignature) {
      showToast?.("Vui lòng ký tên đại diện Công ty trước khi gửi báo giá!", "error");
      return;
    }

    let itemsToSend = [...serviceItemsList];
    if (itemsToSend.length === 1 && (!itemsToSend[0].price || Number(itemsToSend[0].price) === 0)) {
      itemsToSend[0] = { ...itemsToSend[0], price: quoteTotal };
    }

    handleSendQuote(finalSignature, itemsToSend);
  };

  return (
    <Modal
      isOpen={quoteModalOpen}
      onClose={() => setQuoteModalOpen(false)}
      title={
        order?.status === "WAITING_CUSTOMER_SIGNATURE"
          ? "Điều chỉnh báo giá & Dự toán thi công"
          : "Lập báo giá & Ký duyệt hợp đồng"
      }
    >
      <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
        {negInfo.hasNegotiation && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                Đề xuất điều chỉnh từ Khách hàng
              </span>
              {negInfo.proposedPrice && (
                <span className="font-bold text-slate-900 bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-full text-xs font-mono">
                  {negInfo.proposedPrice}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-500 font-semibold block uppercase">
                  Báo giá hiện tại
                </span>
                <span className="font-bold text-slate-900 text-sm block mt-0.5 font-mono">
                  {order?.totalAmount ? formatMoney(order.totalAmount) : "—"}
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-900 font-semibold block uppercase">
                  Mức giá đề xuất
                </span>
                <span className="font-bold text-slate-900 text-sm block mt-0.5 font-mono">
                  {negInfo.proposedPrice || "Chưa ghi số tiền"}
                </span>
              </div>
            </div>

            {negInfo.message && (
              <div className="text-slate-900 text-xs bg-white p-2.5 rounded-lg border border-slate-200 font-medium leading-relaxed">
                <span className="text-[10px] text-slate-500 font-semibold block mb-0.5">
                  Ghi chú từ khách hàng:
                </span>
                "{negInfo.message}"
              </div>
            )}

            {proposedRawNumber && (
              <button
                type="button"
                onClick={() => {
                  setQuoteTotal(proposedRawNumber);
                  setQuoteDeposit(String(Math.round(Number(proposedRawNumber) * 0.3)));
                  showToast?.(
                    `Đã áp dụng mức dự toán đề xuất: ${Number(
                      proposedRawNumber
                    ).toLocaleString("vi-VN")}đ`,
                    "success"
                  );
                }}
                className="w-full py-2 bg-[#1E3A8A] hover:bg-blue-950 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <span>Áp dụng mức giá đề xuất ({negInfo.proposedPrice})</span>
              </button>
            )}
          </div>
        )}

        {order?.suggestedTotalPrice && Number(order.suggestedTotalPrice) > 0 && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <span>Dự toán đề xuất từ Giám sát khảo sát:</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-slate-900 text-sm">
                  {formatMoney(order.suggestedTotalPrice)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const st = String(order.suggestedTotalPrice);
                    setQuoteTotal(st);
                    setQuoteDeposit(String(Math.round(Number(order.suggestedTotalPrice) * 0.3)));
                    if (order?.bookingServices) {
                      const activeServices = order.bookingServices.filter((s) => !s.cancelled);
                      setServiceItemsList(
                        activeServices.map((s) => ({
                          id: s.id,
                          serviceName: s.serviceName || "Dịch vụ sơn",
                          servicePrice: s.servicePrice,
                          serviceDescription: s.serviceDescription,
                          actualArea: s.actualArea,
                          price: s.price ? String(s.price) : "",
                        }))
                      );
                    }
                    showToast?.("Đã tự động điền toàn bộ dự toán khảo sát!", "success");
                  }}
                  className="px-2.5 py-1 bg-[#1E3A8A] hover:bg-blue-950 text-white font-bold text-[11px] rounded-lg shadow-xs transition cursor-pointer"
                >
                  Áp dụng nhanh
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Giám sát viên đã đo đạc diện tích thực tế tại hiện trường. Bạn có thể bấm "Áp dụng nhanh" để tự động điền vào các ô báo giá bên dưới.
            </p>
          </div>
        )}

        {/* Các gói đã hủy nếu có */}
        {order?.bookingServices?.some((s) => s.cancelled) && (
          <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl text-xs space-y-1.5">
            <span className="font-bold text-rose-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
              <X className="w-3.5 h-3.5 text-rose-600" />
              <span>Gói dịch vụ đã bị khách hủy (Không tính vào báo giá / Hợp đồng):</span>
            </span>
            <div className="space-y-1">
              {order.bookingServices
                .filter((s) => s.cancelled)
                .map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-slate-500 line-through opacity-70">
                    <span>• {s.serviceName}</span>
                    <span className="font-mono text-rose-600 font-bold">0 đ (Đã hủy)</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        <p className="text-xs text-slate-500 leading-relaxed">
          Admin nhập báo giá chi tiết từng dịch vụ, tổng dự toán, số ngày thi công, thời hạn bảo hành và ký tên đại diện Công ty (Bên B).
        </p>

        {/* BẢNG 1: BÁO GIÁ NHÂN CÔNG DỊCH VỤ */}
        {serviceItemsList.length > 0 && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1E3A8A] text-xs flex items-center gap-1.5 uppercase tracking-wide">
                <Paintbrush className="w-3.5 h-3.5" />
                <span>Bảng 1: Chi Phí Nhân Công Dịch Vụ ({serviceItemsList.length} gói)</span>
              </span>
              <span className="text-[10px] text-blue-700 font-semibold bg-blue-100 px-2 py-0.5 rounded-full">
                Nhập từng gói sẽ tự động tính tổng
              </span>
            </div>

            <div className="space-y-2.5">
              {serviceItemsList.map((item, idx) => (
                <div key={item.id || idx} className="bg-white p-3 rounded-xl border border-blue-100 shadow-2xs space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="font-bold text-slate-900 text-xs">
                      {idx + 1}. {item.serviceName}
                    </span>
                    <div className="flex items-center gap-2">
                      {item.actualArea && (
                        <span className="text-[10.5px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          Khối lượng KS: {item.actualArea} m²
                        </span>
                      )}
                      {item.servicePrice && (
                        <span className="text-[10.5px] text-slate-500 font-medium">
                          Giá niêm yết: {formatMoney(item.servicePrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  {item.serviceDescription && (
                    <p className="text-[11px] text-slate-500 italic leading-relaxed">
                      {item.serviceDescription}
                    </p>
                  )}

                  <div>
                    <label className="block text-[10.5px] font-semibold text-slate-700 mb-0.5">
                      Đơn giá nhân công cho khách (VNĐ) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={item.price}
                      onChange={(e) => handleItemChange(idx, "price", e.target.value)}
                      placeholder="VD: 5000000"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BẢNG 2: DANH MỤC VẬT TƯ SƠN & MÀU SƠN THEO KHẢO SÁT */}
        {surveyMaterials.length > 0 && (
          <div className="p-3.5 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 text-xs flex items-center gap-1.5 uppercase tracking-wide">
                <Palette className="w-3.5 h-3.5 text-amber-600" />
                <span>Bảng 2: Danh Mục Vật Tư Sơn &amp; Màu Sơn ({surveyMaterials.length} loại)</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">
                Tiền sơn: {formatMoney(baseMaterialCost)}
              </span>
            </div>

            <div className="overflow-x-auto border border-amber-200/80 rounded-xl bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-amber-100/50 text-amber-950 font-bold border-b border-amber-200/80 text-[11px]">
                  <tr>
                    <th className="py-2 px-3">Sản phẩm &amp; Màu sơn</th>
                    <th className="py-2 px-2 text-center">ĐVT</th>
                    <th className="py-2 px-2 text-right">Đơn giá</th>
                    <th className="py-2 px-2 text-center">SL</th>
                    <th className="py-2 px-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {surveyMaterials.map((m, idx) => {
                    const isCancelledByService = Boolean(
                      m.bookingServiceId && cancelledServiceIds.has(String(m.bookingServiceId))
                    );

                    return (
                      <tr
                        key={idx}
                        className={
                          isCancelledByService
                            ? "bg-rose-50/40 text-slate-400 opacity-70"
                            : "hover:bg-amber-50/40"
                        }
                      >
                        <td className="py-2 px-3">
                          <div
                            className={`font-bold ${
                              isCancelledByService ? "line-through text-slate-400" : "text-slate-900"
                            }`}
                          >
                            {m.productName}
                          </div>
                          <div className="text-[10.5px] text-slate-500 flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="font-semibold text-slate-700">[{m.brandName}]</span>
                            {m.colorCode && (
                              <span className="inline-flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                                {m.hexCode && (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-slate-300 inline-block shrink-0"
                                    style={{ backgroundColor: m.hexCode }}
                                  />
                                )}
                                <span>{m.colorCode} - {m.colorName}</span>
                              </span>
                            )}
                            {m.serviceName && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                  isCancelledByService
                                    ? "bg-rose-50 text-rose-600 border-rose-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                }`}
                              >
                                Gói: {m.serviceName}
                              </span>
                            )}
                            {isCancelledByService && (
                              <span className="text-[10px] font-bold text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded">
                                Đã hủy theo gói
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center text-slate-600 text-[11px]">{m.unit}</td>
                        <td className="py-2 px-2 text-right font-mono text-[11px] text-slate-700">
                          {formatMoney(m.unitPrice)}
                        </td>
                        <td className="py-2 px-2 text-center font-bold font-mono text-slate-900">
                          {m.quantity}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          {isCancelledByService ? (
                            <div>
                              <span className="line-through text-slate-400 text-xs block">
                                {formatMoney(m.totalPrice)}
                              </span>
                              <span className="text-rose-600 text-[11px] block">0 ₫</span>
                            </div>
                          ) : (
                            <span className="text-amber-800">{formatMoney(m.totalPrice)}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* KHUNG TỔNG KẾT TÀI CHÍNH */}
        <div className="p-3 bg-gradient-to-r from-blue-50 to-amber-50 rounded-xl border border-blue-200 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-600">
            <span>Tiền nhân công thi công:</span>
            <span className="font-mono font-bold text-[#1E3A8A]">
              {formatMoney(Math.max(0, (Number(quoteTotal) || 0) - baseMaterialCost))}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Tiền vật tư sơn tham khảo:</span>
            <span className="font-mono font-bold text-amber-800">
              {formatMoney(baseMaterialCost)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-slate-200 font-black text-slate-900">
            <span>Tổng giá trị hợp đồng (totalPrice):</span>
            <span className="font-mono text-sm text-[#1E3A8A]">
              {formatMoney(Number(quoteTotal) || 0)}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-900 mb-1">
              Tổng giá trị dự toán (VNĐ) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              value={quoteTotal}
              onChange={(e) => {
                const val = e.target.value;
                setQuoteTotal(val);
                if (val && !isNaN(val)) {
                  setQuoteDeposit(String(Math.round(Number(val) * 0.3)));
                } else {
                  setQuoteDeposit("");
                }
              }}
              placeholder="Ví dụ: 15000000"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white outline-none font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-900 mb-1">
              Tiền cọc yêu cầu (30%)
            </label>
            <input
              type="number"
              value={quoteDeposit}
              readOnly
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 font-mono font-bold outline-none cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-900 mb-1">
                Số ngày làm việc dự kiến <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={quoteEstimatedDays}
                onChange={(e) => setQuoteEstimatedDays(e.target.value)}
                placeholder="3"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white outline-none font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-900 mb-1">
                Thời hạn bảo hành (năm) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={quoteWarrantyYears}
                onChange={(e) => setQuoteWarrantyYears(e.target.value)}
                placeholder="2"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white outline-none font-bold"
              />
            </div>
          </div>
        </div>

        {/* Khung ký tên Admin Bên B (Pre-sign) */}
        <div className="pt-2 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-blue-600" />
              <span>Chữ ký đại diện Công ty (Bên B) <span className="text-rose-500">*</span></span>
            </label>
            {useExisting && (
              <button
                type="button"
                onClick={() => setUseExisting(false)}
                className="text-xs text-slate-700 hover:text-slate-900 font-semibold cursor-pointer"
              >
                Ký nét mới
              </button>
            )}
            {!useExisting && existingSig && (
              <button
                type="button"
                onClick={() => setUseExisting(true)}
                className="text-xs text-slate-700 hover:text-slate-900 font-semibold cursor-pointer"
              >
                Dùng chữ ký đã lưu
              </button>
            )}
          </div>

          {useExisting && existingSig ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-800 font-bold flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-slate-600" />
                  <span>Sử dụng chữ ký đại diện đã lưu</span>
                </span>
                <span className="text-[11px] text-slate-400">Đã xác thực</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-center min-h-[90px]">
                <img
                  src={existingSig}
                  alt="Chữ ký Admin"
                  className="max-h-20 max-w-full object-contain"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Vẽ chữ ký của bạn vào khung bên dưới:</span>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="text-slate-600 hover:text-slate-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Xóa nét ký
                </button>
              </div>
              <div className="border border-slate-300 rounded-xl bg-white overflow-hidden touch-none shadow-inner">
                <canvas
                  ref={canvasRef}
                  width={460}
                  height={130}
                  className="w-full cursor-crosshair block bg-slate-50/50"
                  style={{ touchAction: "none" }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={saveAsDefault}
                    onChange={(e) => setSaveAsDefault(e.target.checked)}
                    className="rounded text-slate-900 focus:ring-slate-500"
                  />
                  <span>Lưu làm chữ ký mặc định cho các đơn sau</span>
                </label>
                {hasDrawnSignature ? (
                  <span className="text-xs text-slate-800 font-bold">Đã ký</span>
                ) : (
                  <span className="text-xs text-slate-500 font-medium">Chưa ký</span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setQuoteModalOpen(false)}
            className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs hover:bg-slate-200 cursor-pointer transition"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="flex-1 py-2.5 bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-md flex items-center justify-center gap-2"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Ký &amp; Gửi Báo Giá Cho Khách</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}


