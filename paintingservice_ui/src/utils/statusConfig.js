/**
 * statusConfig.js
 * Cấu hình tập trung dịch toàn bộ trạng thái trong hệ thống sang Tiếng Việt
 * và quy chuẩn màu sắc theo phong cách Luxury Monochrome:
 * - Trạng thái chờ/khởi tạo/chưa thanh toán: Vàng Hổ Phách (#F59E0B)
 * - Trạng thái điều phối/đang thi công/hợp đồng: Xanh Navy (#1E3A8A)
 * - Trạng thái hoàn thành/đã thanh toán: Xanh Emerald Thành công
 * - Trạng thái từ chối/hủy/hết hạn: Đỏ Dịu (Rose)
 */

export const STATUS_MAP = {
  // ==================== KHỞI TẠO, CHỜ XỬ LÝ & CHỜ THANH TOÁN ====================
  PENDING: {
    label: "Chờ phân công",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WAITING_ADMIN_QUOTE: {
    label: "Chờ duyệt báo giá",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WAITING_CUSTOMER_QUOTE_APPROVAL: {
    label: "Chờ duyệt báo giá",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  CUSTOMER_ACCEPTED_QUOTE: {
    label: "Đã chốt báo giá",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WAITING_CONTRACT_APPROVAL: {
    label: "Chờ duyệt hợp đồng",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WAITING_CUSTOMER_SIGNATURE: {
    label: "Chờ khách hàng ký",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WAITING_DEPOSIT: {
    label: "Chờ đặt cọc 30%",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WAITING_FINAL_PAYMENT: {
    label: "Chờ tất toán 70%",
    className: "bg-amber-50 text-amber-800 border-amber-300 font-semibold",
    dotColor: "bg-[#F59E0B]",
  },
  UNPAID: {
    label: "Chưa thanh toán",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  PENDING_CONFIRMATION: {
    label: "Chờ duyệt thanh toán",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WARRANTY_PENDING: {
    label: "Chờ tiếp nhận bảo hành",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },
  WARRANTY_CLAIM_PENDING: {
    label: "Chờ tiếp nhận bảo hành",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotColor: "bg-[#F59E0B]",
  },

  // ==================== ĐIỀU PHỐI & ĐANG THI CÔNG ====================
  SURVEY_ASSIGNED: {
    label: "Chờ khảo sát",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  SURVEYOR_ACCEPTED: {
    label: "Đã nhận lịch khảo sát",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  SURVEYING: {
    label: "Đang khảo sát",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  SURVEYOR_SURVEYING: {
    label: "Đang khảo sát bảo hành",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  CONTRACT_APPROVED: {
    label: "Hợp đồng đã duyệt",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  DEPOSIT_CONFIRMED: {
    label: "Đã cọc - Chờ thợ",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-semibold",
    dotColor: "bg-[#1E3A8A]",
  },
  ASSIGNED: {
    label: "Chờ thợ nhận việc",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  ACCEPTED: {
    label: "Thợ đã nhận việc",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  PROCESSING: {
    label: "Đang thi công",
    className: "bg-[#1E3A8A] text-white border-[#1E3A8A] font-bold shadow-xs",
    dotColor: "bg-white",
  },
  IN_PROGRESS: {
    label: "Đang thi công",
    className: "bg-[#1E3A8A] text-white border-[#1E3A8A] font-bold shadow-xs",
    dotColor: "bg-white",
  },
  TECHNICIAN_PROCESSING: {
    label: "Đang xử lý bảo hành",
    className: "bg-[#1E3A8A] text-white border-[#1E3A8A] font-bold shadow-xs",
    dotColor: "bg-white",
  },
  WORKER_SIGNED: {
    label: "Giám sát đã ký",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  CUSTOMER_SIGNED: {
    label: "Khách hàng đã ký",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },
  ACTIVE: {
    label: "Đang hoạt động",
    className: "bg-blue-50 text-[#1E3A8A] border-blue-200 font-medium",
    dotColor: "bg-[#1E3A8A]",
  },

  // ==================== CHỜ NGHIỆM THU ====================
  WORKER_COMPLETED: {
    label: "Chờ nghiệm thu",
    className: "bg-indigo-50 text-indigo-900 border-indigo-200 font-semibold",
    dotColor: "bg-indigo-600",
  },
  SURVEYED: {
    label: "Đã thẩm định",
    className: "bg-indigo-50 text-indigo-900 border-indigo-200 font-medium",
    dotColor: "bg-indigo-600",
  },

  // ==================== HOÀN TẤT & ĐÃ THANH TOÁN ====================
  COMPLETED: {
    label: "Hoàn thành",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  PAID_TO_STAFF: {
    label: "Đã thanh toán thù lao",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  PAID: {
    label: "Đã thanh toán",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  SUCCESS: {
    label: "Thành công",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  FULLY_PAID: {
    label: "Đã tất toán 100%",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  DEPOSIT_PAID: {
    label: "Đã đặt cọc",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  CONTRACT_CONFIRMED: {
    label: "Hợp đồng hoàn tất",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },
  RESOLVED: {
    label: "Đã xử lý bảo hành",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
    dotColor: "bg-emerald-600",
  },

  // ==================== HỦY, TỪ CHỐI & HẾT HẠN ====================
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  REJECTED: {
    label: "Đã từ chối",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  SURVEY_REJECTED: {
    label: "Từ chối khảo sát",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  WORKER_REJECTED: {
    label: "Thợ từ chối việc",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  SURVEYOR_REJECTED: {
    label: "Giám sát từ chối",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  TECHNICIAN_REJECTED: {
    label: "Thợ từ chối",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  EXPIRED: {
    label: "Hết hạn",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  RESTRICTED: {
    label: "Đang bị khóa",
    className: "bg-rose-50 text-rose-800 border-rose-200",
    dotColor: "bg-rose-600",
  },
  INACTIVE: {
    label: "Ngừng hoạt động",
    className: "bg-slate-100 text-slate-600 border-slate-300",
    dotColor: "bg-slate-500",
  },
  CLOSED: {
    label: "Đã đóng",
    className: "bg-slate-100 text-slate-600 border-slate-300",
    dotColor: "bg-slate-500",
  },
};

/**
 * Lấy cấu hình đầy đủ của trạng thái
 */
export function getStatusBadgeConfig(status) {
  if (!status) {
    return {
      label: "Chờ xử lý",
      className: "bg-amber-50 text-amber-800 border-amber-300",
      dotColor: "bg-[#F59E0B]",
    };
  }
  return (
    STATUS_MAP[status] || {
      label: String(status),
      className: "bg-slate-100 text-slate-700 border-slate-300",
      dotColor: "bg-slate-500",
    }
  );
}

/**
 * Lấy nhãn tiếng Việt chuẩn của trạng thái
 */
export function getStatusLabel(status) {
  return getStatusBadgeConfig(status).label;
}
