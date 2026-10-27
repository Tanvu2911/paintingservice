import Modal from "./Modal";

export default function ConfirmDialog({
  isOpen,
  onClose,
  onCancel,
  onConfirm,
  title = "Xác nhận thao tác",
  message = "Bạn có chắc chắn muốn thực hiện thao tác này?",
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  confirmColor = "",
  variant = "primary",
  submitting = false,
  isLoading = false,
}) {
  if (!isOpen) return null;

  const handleClose = onClose || onCancel;
  const isSubmitting = submitting || isLoading;
  const buttonColor =
    confirmColor ||
    (variant === "danger"
      ? "bg-rose-600 hover:bg-rose-700"
      : "bg-[#1E3A8A] hover:bg-blue-950");

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="sm">
      <div className="space-y-4">
        <p className="text-sm text-slate-600 whitespace-pre-wrap">{message}</p>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-xl transition cursor-pointer disabled:opacity-50 ${buttonColor}`}
          >
            {isSubmitting ? "Đang xử lý..." : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
