import React from "react";
import StaffPayoutModal from "../../../../components/common/StaffPayoutModal";

/**
 * OrderPayoutModal - Wrapper dùng chung StaffPayoutModal cho trang Admin Đơn hàng
 */
export default function OrderPayoutModal({
  payoutModalData,
  setPayoutModalData,
  submittingPayout,
  handleConfirmStaffPayout,
}) {
  if (!payoutModalData) return null;

  return (
    <StaffPayoutModal
      isOpen={Boolean(payoutModalData)}
      onClose={() => setPayoutModalData(null)}
      data={payoutModalData}
      onConfirm={handleConfirmStaffPayout}
      loading={submittingPayout}
    />
  );
}
