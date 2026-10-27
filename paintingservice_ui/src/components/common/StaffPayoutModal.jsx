import React from "react";
import { AlertTriangle, ShieldCheck, Sparkles, Check, Info } from "lucide-react";
import Modal from "./Modal";
import QRCodePayment from "./QRCodePayment";
import { formatMoney } from "../../util/formatters";
import { ROLES, hasRole, getRoleLabel } from "../../util/roleUtils";

/**
 * StaffPayoutModal - Modal thanh toán thù lao VietQR thống nhất toàn hệ thống
 * Sử dụng chung cho:
 * - Quản lý thanh toán (PaymentToStaff)
 * - Chi tiết đơn hàng (OrderDetail)
 * - Chi tiết bảo hành (WarrantyDetail)
 * - Sổ cái đối soát (ReconciliationLedgerTab)
 */
export default function StaffPayoutModal({
  isOpen,
  onClose,
  data,
  onChangeAmount,
  onConfirm,
  loading = false,
}) {
  if (!isOpen || !data) return null;

  const isWarranty = Boolean(data.isWarranty || data.claimId);
  const isZeroAmount = (data.amount ?? 0) === 0;
  const isSurveyor = hasRole(data, ROLES.SURVEYOR);
  const roleTitle = getRoleLabel(data.role || data.roleName);

  const modalTitle = isWarranty
    ? `Thanh toán thù lao bảo hành — ${data.staffName || ""}`
    : `Thanh toán thù lao thi công — ${data.staffName || ""}`;

  const categoryLabel = isWarranty
    ? `Tiền công bảo hành (Phiếu #${data.claimId || data.id}${
        data.isCustomerFault ? " • Khách trả công thợ" : " • Hệ thống chi trả"
      })`
    : `Thù lao thi công đơn #${data.orderId || data.bookingId}`;

  const qrAddInfo = isWarranty
    ? `BAO HANH DH${data.orderId || data.claimId} ${
        isSurveyor ? "GS" : "THO"
      }`
    : `LUONG DH${data.orderId || data.bookingId} ${
        isSurveyor ? "GS" : "KT"
      }`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      size="md"
    >
      <div className="space-y-4">
        {/* Thông tin tài khoản & thù lao */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
          <div className="flex justify-between items-center pb-2 border-b border-slate-200">
            <span className="text-slate-500">Hạng mục:</span>
            <span className="font-bold text-slate-800 text-right">{categoryLabel}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">Nhân sự nhận:</span>
            <span className="font-bold text-slate-900">
              {data.staffName} ({roleTitle})
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">Ngân hàng:</span>
            <span className="font-bold text-slate-900">{data.bankName || "MB Bank"}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">Số tài khoản:</span>
            <span className="font-mono font-bold text-slate-900">
              {data.bankAccountNumber || "—"}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">Chủ tài khoản:</span>
            <span className="font-bold uppercase text-slate-900">
              {data.bankAccountName || data.staffName || "—"}
            </span>
          </div>

          {/* Ô chỉnh sửa hoặc hiển thị số tiền */}
          <div className="flex items-center justify-between pt-2.5 border-t border-slate-200">
            <div>
              <span className="text-slate-700 font-bold block">Số tiền quyết toán:</span>
              {data.payoutNote && (
                <span className="text-[11px] text-blue-700 font-medium block mt-0.5">
                  {data.payoutNote}
                </span>
              )}
            </div>
            {onChangeAmount ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={data.amount ?? 0}
                  onChange={(e) => {
                    const raw = String(e.target.value).replace(/[^0-9.-]/g, "");
                    const val = Math.max(0, Number(raw) || 0);
                    onChangeAmount(val);
                  }}
                  className="w-32 px-2.5 py-1.5 text-right bg-white rounded-xl border border-slate-300 font-bold font-mono text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                />
                <span className="text-slate-500 font-bold text-xs">VNĐ</span>
              </div>
            ) : (
              <span className="text-sm font-black text-emerald-700 font-mono">
                {formatMoney(data.amount)}
              </span>
            )}
          </div>
        </div>

        {/* Cảnh báo lỗi khách nhưng khách chưa trả tiền */}
        {isWarranty && data.isCustomerFault && !data.customerPaid && (
          <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 leading-relaxed font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Lưu ý: Khách hàng chưa hoàn tất thanh toán khoản hỗ trợ. Bạn vẫn có thể quyết toán trước cho nhân sự nếu có chỉ đạo từ Ban Quản lý.
            </span>
          </div>
        )}

        {/* Trường hợp 0đ (Bảo hành trách nhiệm) */}
        {isZeroAmount ? (
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3 text-center">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-emerald-900 text-sm">
                Xác nhận Bảo hành Trách nhiệm (0 VNĐ)
              </p>
              <p className="text-xs text-emerald-700 mt-1 max-w-sm mx-auto">
                Trường hợp thợ cũ khắc phục sự cố theo trách nhiệm không phát sinh chi phí. Bấm nút bên dưới để ghi nhận hoàn tất quyết toán.
              </p>
            </div>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{loading ? "Đang ghi nhận..." : "Xác nhận hoàn tất (0 VNĐ)"}</span>
            </button>
          </div>
        ) : (
          <QRCodePayment
            amount={data.amount}
            orderId={data.orderId || data.bookingId || data.claimId}
            bankId={data.bankCode}
            bankName={data.bankName || "MB Bank"}
            accountNo={data.bankAccountNumber}
            accountName={data.bankAccountName || data.staffName}
            addInfo={qrAddInfo}
            title={`Quét mã VietQR trả thù lao cho ${data.staffName}`}
            subTitle={roleTitle}
            note="Quét mã trên app ngân hàng rồi bấm Xác nhận để ghi nhận vào sổ cái."
            confirmText={
              loading
                ? "Đang xác nhận..."
                : `Xác nhận đã chuyển ${formatMoney(data.amount)}`
            }
            confirmColor="bg-emerald-600 hover:bg-emerald-700"
            onConfirm={onConfirm}
            onClose={onClose}
            loading={loading}
          />
        )}
      </div>
    </Modal>
  );
}
