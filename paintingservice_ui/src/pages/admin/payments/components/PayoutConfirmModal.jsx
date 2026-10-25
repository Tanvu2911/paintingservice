import React from "react";
import StaffPayoutModal from "../../../../components/common/StaffPayoutModal";

/**
 * PayoutConfirmModal - Wrapper tái sử dụng StaffPayoutModal dùng chung
 */
export default function PayoutConfirmModal({
  payoutModal,
  setPayoutModal,
  submitting,
  confirmPayout,
}) {
  if (!payoutModal) return null;

  return (
    <StaffPayoutModal
      isOpen={Boolean(payoutModal)}
      onClose={() => setPayoutModal(null)}
      data={payoutModal}
      onChangeAmount={(newAmount) =>
        setPayoutModal((prev) => (prev ? { ...prev, amount: newAmount } : null))
      }
      onConfirm={confirmPayout}
      loading={submitting}
    />
  );
}
