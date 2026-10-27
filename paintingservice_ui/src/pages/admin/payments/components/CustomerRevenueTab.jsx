import React, { useState } from "react";
import { Eye, CreditCard, ShieldCheck, Check, Clock } from "lucide-react";
import StatusBadge from "../../../../components/common/StatusBadge";
import PayoutBadge from "../../../../components/common/PayoutBadge";
import { formatMoney } from "../../../../util/formatters";
import { calculateFinancials } from "../../../../util/orderFlowUtils";

export default function CustomerRevenueTab({
  customerSubTab: controlledSubTab,
  setCustomerSubTab: controlledSetSubTab,
  filteredOrders = [],
  filteredWarrantyClaims = [],
  kpi = {},
  fmtDate,
  navigate,
  thCls = "py-3.5 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/90",
  tdCls = "py-3.5 px-4 text-xs",
}) {
  const [internalSubTab, setInternalSubTab] = useState("ALL");
  const subTab = controlledSubTab !== undefined ? controlledSubTab : internalSubTab;
  const setSubTab = controlledSetSubTab || setInternalSubTab;

  const warrantyCustomerClaims = (filteredWarrantyClaims || []).filter(
    (c) => Number(c.finalSupportPrice) > 0 || c.faultType === "CUSTOMER_FAULT"
  );

  return (
    <div className="space-y-4">
      {/* Sub-tab selection */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab("ALL")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            subTab === "ALL"
              ? "bg-[#1E3A8A] text-white shadow-2xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          Tất cả ({filteredOrders.length + warrantyCustomerClaims.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("BOOKING")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
            subTab === "BOOKING"
              ? "bg-[#1E3A8A] text-white shadow-2xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Đơn công trình ({filteredOrders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("WARRANTY")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
            subTab === "WARRANTY"
              ? "bg-[#1E3A8A] text-white shadow-2xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Tiền khách hỗ trợ sửa chữa BH ({warrantyCustomerClaims.length})</span>
        </button>
      </div>

      {/* BẢNG 1A: THU TIỀN ĐƠN CÔNG TRÌNH GỐC */}
      {(subTab === "ALL" || subTab === "BOOKING") && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span className="font-bold text-xs text-slate-800">
                Thu tiền Hợp đồng công trình (Cọc 30% &amp; Tất toán 70%)
              </span>
            </div>
            <span className="text-xs font-bold text-slate-700 font-mono">
              Thực thu đơn:{" "}
              <strong className="text-emerald-700">
                {formatMoney(kpi.totalBookingCollected || 0)}
              </strong>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className={thCls}>Mã đơn &amp; Ngày</th>
                  <th className={thCls}>Khách hàng</th>
                  <th className={thCls}>Dịch vụ &amp; Địa chỉ</th>
                  <th className={thCls + " text-right"}>Tổng giá trị HĐ</th>
                  <th className={thCls + " text-right"}>Thực thu (Cọc &amp; Tất toán)</th>
                  <th className={thCls + " text-center"}>Trạng thái đơn</th>
                  <th className={thCls + " text-right"}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-slate-400">
                      Không tìm thấy đơn hàng nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => {
                    const fin = calculateFinancials(o);
                    const customerName =
                      o.customerName ||
                      o.customer?.fullName ||
                      o.customer?.username ||
                      "—";

                    return (
                      <tr
                        key={o.id}
                        onClick={() => navigate(`/admin/bookings/${o.id}`)}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                      >
                        <td className={tdCls}>
                          <div className="font-bold text-slate-900 font-mono">#{o.id}</div>
                          <div className="text-[11px] text-slate-400">{fmtDate ? fmtDate(o.createdAt) : "—"}</div>
                        </td>
                        <td className={tdCls}>
                          <p className="font-bold text-slate-800">{customerName}</p>
                          {o.customerPhone && (
                            <p className="text-[11px] text-slate-400">{o.customerPhone}</p>
                          )}
                        </td>
                        <td className={tdCls + " max-w-[220px]"}>
                          <p className="font-semibold text-slate-800 truncate">
                            {o.serviceName || o.service?.name || "—"}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {o.address || "—"}
                          </p>
                        </td>
                        <td className={tdCls + " text-right font-bold text-slate-900 font-mono"}>
                          {formatMoney(fin.total)}
                        </td>
                        <td className={tdCls + " text-right"}>
                          <div className="font-bold text-emerald-700 font-mono">
                            {formatMoney(fin.collected)}
                          </div>
                          <div className="flex items-center justify-end gap-1 mt-0.5">
                            <PayoutBadge ok={fin.isDepositPaid} okLabel="Cọc 30%" failLabel="Chưa cọc" />
                            {fin.isFinalPaid && <PayoutBadge ok={true} okLabel="Tất toán 100%" />}
                          </div>
                        </td>
                        <td className={tdCls + " text-center"}>
                          <StatusBadge status={o.status} />
                        </td>
                        <td
                          className={tdCls + " text-right whitespace-nowrap"}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/bookings/${o.id}`)}
                            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                            title="Xem chi tiết đơn hàng"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Băng tổng kết Hợp đồng */}
          <div className="border-t border-slate-100 bg-slate-50/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap gap-6 text-slate-600">
              <span>
                Tổng giá trị đơn:{" "}
                <strong className="text-slate-900 font-mono">
                  {formatMoney(kpi.totalContractValue || 0)}
                </strong>
              </span>
              <span>
                Đã thu cọc (30%):{" "}
                <strong className="text-blue-700 font-mono">
                  {formatMoney(kpi.depositCollected || 0)}
                </strong>
              </span>
              <span>
                Đã thu tất toán (70%):{" "}
                <strong className="text-emerald-700 font-mono">
                  {formatMoney(kpi.finalCollected || 0)}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Tổng thực thu từ đơn:</span>
              <span className="text-sm font-black text-emerald-700 font-mono">
                {formatMoney(kpi.totalBookingCollected || 0)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* BẢNG 1B: TIỀN KHÁCH TRẢ CÔNG THỢ CHO ĐƠN BẢO HÀNH */}
      {(subTab === "ALL" || subTab === "WARRANTY") && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <div>
                <span className="font-bold text-xs text-slate-800">
                  Tiền khách trả để trả công thợ bảo hành (Lỗi khách quan &bull; VNPay)
                </span>
                <p className="text-[11px] text-slate-400">
                  Khoản thu này được chuyển kết trả trực tiếp thù lao cho thợ thi công
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-slate-700 font-mono flex items-center gap-3">
              <span>
                Khách đã đóng:{" "}
                <strong className="text-emerald-700">
                  {formatMoney(kpi.warrantyCustomerPaidTotal || 0)}
                </strong>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                Chờ đóng:{" "}
                <strong className="text-amber-700">
                  {formatMoney(kpi.warrantyCustomerPendingTotal || 0)}
                </strong>
              </span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className={thCls}>Phiếu BH &amp; Đơn gốc</th>
                  <th className={thCls}>Khách hàng &amp; Sự cố</th>
                  <th className={thCls + " text-right"}>Tiền khách hỗ trợ</th>
                  <th className={thCls + " text-center"}>Trạng thái thu tiền</th>
                  <th className={thCls}>Kênh &amp; Mã GD</th>
                  <th className={thCls + " text-right"}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {warrantyCustomerClaims.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-400">
                      Chưa có phiếu bảo hành nào phát sinh chi phí hỗ trợ từ khách hàng.
                    </td>
                  </tr>
                ) : (
                  warrantyCustomerClaims.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/admin/warranties/${c.id}`)}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                    >
                      <td className={tdCls}>
                        <div className="font-bold text-slate-900 font-mono">BH #{c.id}</div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          Đơn #{c.bookingId} &bull; {fmtDate ? fmtDate(c.createdAt) : "—"}
                        </div>
                      </td>
                      <td className={tdCls}>
                        <p className="font-bold text-slate-800">
                          {c.customerName || "Khách hàng"}
                        </p>
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          {c.issueTitle || c.description || "Hỗ trợ sửa chữa"}
                        </p>
                      </td>
                      <td className={tdCls + " text-right font-black font-mono text-emerald-700 text-sm"}>
                        +{formatMoney(c.finalSupportPrice || c.suggestedPrice || 0)}
                      </td>
                      <td className={tdCls + " text-center"}>
                        {c.customerPaid || c.customerAccepted ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            <Check className="w-3 h-3 text-emerald-600" /> Đã thu tiền (Cộng số dư)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                            <Clock className="w-3 h-3 text-amber-600" /> Chờ khách đóng tiền
                          </span>
                        )}
                      </td>
                      <td className={tdCls}>
                        <p className="font-bold text-slate-800">
                          {c.customerPaymentMethod ||
                            (c.customerPaid || c.customerAccepted ? "VNPay Sandbox" : "Chờ thanh toán")}
                        </p>
                        {c.customerTransactionCode && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            {c.customerTransactionCode}
                          </p>
                        )}
                      </td>
                      <td
                        className={tdCls + " text-right whitespace-nowrap"}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/warranties/${c.id}`)}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          title="Xem chi tiết bảo hành"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
