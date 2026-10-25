import React from "react";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Clock,
  QrCode,
  Eye,
} from "lucide-react";
import { formatMoney } from "../../../../util/formatters";

export default function ReconciliationLedgerTab({
  filteredLedger = [],
  kpi = {},
  fmtDate,
  openPayoutQR,
  openWarrantyPayoutQR,
  navigate,
  thCls = "py-3.5 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/90",
  tdCls = "py-3.5 px-4 text-xs",
}) {
  return (
    <div className="space-y-5">
      {/* Thẻ Dòng Tiền Ròng Hệ Thống (Master Wallet Card) */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-slate-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>Số Dư Dòng Tiền Thực Tế Hệ Thống (Dòng Tiền Ròng)</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight font-mono">
              {formatMoney(kpi.systemNetBalance || 0)}
            </h2>
            <p className="text-xs text-slate-400 mt-2 max-w-xl">
              Công thức đối soát: <strong className="text-emerald-300">Tổng thực thu từ khách (+{formatMoney(kpi.totalCollected || 0)})</strong> trừ đi <strong className="text-rose-300">Tổng đã chi trả nhân sự (-{formatMoney(kpi.staffPaid || 0)})</strong>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 text-xs">
              <p className="text-slate-400 font-medium">Tổng Thu Vào (+)</p>
              <p className="text-base font-bold text-emerald-400 mt-0.5 font-mono">
                +{formatMoney(kpi.totalCollected || 0)}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 text-xs">
              <p className="text-slate-400 font-medium">Tổng Đã Chi (-)</p>
              <p className="text-base font-bold text-rose-400 mt-0.5 font-mono">
                -{formatMoney(kpi.staffPaid || 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bảng Đối Soát Chi Tiết Giao Dịch */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Sổ Nhật Ký Thu Chi &amp; Đối Soát Giao Dịch
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Theo dõi chi tiết từng dòng tiền vào và ra gắn liền với mã đơn công trình &amp; bảo hành
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono font-medium">
            {filteredLedger.length} giao dịch đối soát
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className={thCls}>Luồng</th>
                <th className={thCls}>Mã Đơn / BH</th>
                <th className={thCls}>Danh Mục Giao Dịch</th>
                <th className={thCls}>Đối Tác / Nhân Sự</th>
                <th className={thCls + " text-right"}>Số Tiền</th>
                <th className={thCls + " text-center"}>Trạng Thái</th>
                <th className={thCls}>Ngày Ghi Nhận</th>
                <th className={thCls + " text-right"}>Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs">
              {filteredLedger.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    Không có giao dịch đối soát nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredLedger.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => {
                      if (item.claimId) navigate(`/admin/warranties/${item.claimId}`);
                      else if (item.bookingId) navigate(`/admin/bookings/${item.bookingId}`);
                    }}
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                  >
                    {/* Luồng In/Out */}
                    <td className={tdCls}>
                      {item.type === "IN" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                          <ArrowDownLeft className="w-3 h-3 text-emerald-600" /> Vào (+)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                          <ArrowUpRight className="w-3 h-3 text-rose-600" /> Ra (-)
                        </span>
                      )}
                    </td>

                    <td className={tdCls + " font-bold text-slate-900 font-mono"}>
                      {item.claimId ? `BH #${item.claimId}` : `#${item.bookingId}`}
                    </td>

                    <td className={tdCls + " font-semibold text-slate-800"}>
                      {item.category}
                    </td>

                    <td className={tdCls}>
                      <p className="font-bold text-slate-800">{item.party}</p>
                      <p className="text-[10px] text-slate-400">{item.partyRole}</p>
                    </td>

                    <td className={tdCls + " text-right font-black font-mono"}>
                      <span className={item.type === "IN" ? "text-emerald-700" : "text-rose-600"}>
                        {item.type === "IN" ? "+" : "-"}
                        {formatMoney(item.amount)}
                      </span>
                    </td>

                    <td className={tdCls + " text-center"}>
                      {item.status === "COMPLETED" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <Check className="w-2.5 h-2.5" /> {item.statusText}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          <Clock className="w-2.5 h-2.5" /> {item.statusText}
                        </span>
                      )}
                    </td>

                    <td className={tdCls + " text-slate-400 whitespace-nowrap"}>
                      {fmtDate ? fmtDate(item.date) : "—"}
                    </td>

                    <td
                      className={tdCls + " text-right whitespace-nowrap"}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.claimId) navigate(`/admin/warranties/${item.claimId}`);
                            else if (item.bookingId) navigate(`/admin/bookings/${item.bookingId}`);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {item.canPayout && (
                          <button
                            type="button"
                            onClick={() => {
                              if (item.isWarranty) {
                                openWarrantyPayoutQR?.(
                                  item.claim,
                                  item.staffId,
                                  item.party,
                                  item.role,
                                  item.amount,
                                  { payoutNote: item.payoutNote }
                                );
                              } else {
                                openPayoutQR?.(
                                  item.order,
                                  item.staffId,
                                  item.party,
                                  item.role,
                                  item.amount
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-1 rounded-lg transition cursor-pointer"
                          >
                            <QrCode className="w-3 h-3" /> Quyết toán
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Tổng kết Sổ cái */}
        <div className="border-t border-slate-100 bg-slate-50/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap gap-6 text-slate-600">
            <span>
              Tổng dòng tiền vào:{" "}
              <strong className="text-emerald-700 font-mono font-bold">
                +{formatMoney(kpi.totalCollected || 0)}
              </strong>
            </span>
            <span>
              Tổng dòng tiền đã chi:{" "}
              <strong className="text-rose-600 font-mono font-bold">
                -{formatMoney(kpi.staffPaid || 0)}
              </strong>
            </span>
            <span>
              Chờ quyết toán:{" "}
              <strong className="text-amber-700 font-mono font-bold">
                {formatMoney(kpi.staffPending || 0)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Số dư ròng hệ thống:</span>
            <span className="text-sm font-black text-slate-900 font-mono">
              {formatMoney(kpi.systemNetBalance || 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
