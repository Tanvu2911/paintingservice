import React from "react";
import StaffPayoutModal from "../../../../components/common/StaffPayoutModal";

/**
 * WarrantyPayoutModal - Wrapper dùng chung StaffPayoutModal cho trang Admin Bảo hành
 */
export default function WarrantyPayoutModal({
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
      onChangeAmount={(newAmount) =>
        setPayoutModalData((prev) => (prev ? { ...prev, amount: newAmount } : null))
      }
      onConfirm={handleConfirmStaffPayout}
      loading={submittingPayout}
    />
  );
}
