import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import AxiosConfig from "../../util/AxiosConfig";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import Pagination from "../../components/common/Pagination";
import { formatMoney } from "../../util/formatters";
import { formatDate } from "../../util/orderFlowUtils";
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  RefreshCw,
  FileText,
  User,
  ShieldCheck,
  CreditCard,
  PlusCircle,
  XCircle,
  AlertTriangle,
  Layers,
  Paintbrush,
  FileSignature,
  CheckCircle2,
  Star,
  Check,
  Phone,
  Sparkles,
  ClipboardList,
  X,
  ShieldAlert,
  Wrench,
  Info,
  AlertCircle,
} from "lucide-react";
import ReviewModal from "../../components/review/ReviewModal";
import WarrantyClaimModal from "../../components/common/WarrantyClaimModal";

const CLAIM_STATUS_MAP = {
  PENDING: { label: "Chờ tiếp nhận", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  SURVEY_ASSIGNED: { label: "Đang kiểm tra KS", badge: "bg-blue-50 text-blue-800 border-blue-200" },
  SURVEYOR_ACCEPTED: { label: "Giám sát đã nhận việc", badge: "bg-blue-50 text-blue-800 border-blue-200" },
  SURVEYOR_REJECTED: { label: "Đang điều phối lại", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  SURVEYED: { label: "Đã có kết quả KS", badge: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  CUSTOMER_ACCEPTED_SUPPORT: { label: "Chờ phân thợ", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  ACCEPTED: { label: "Đã phân thợ sửa", badge: "bg-blue-50 text-[#1E3A8A] border-blue-200" },
  IN_PROGRESS: { label: "Đang sửa chữa", badge: "bg-sky-50 text-sky-800 border-sky-200" },
  WORKER_COMPLETED: { label: "Thợ đã sửa xong", badge: "bg-orange-50 text-orange-800 border-orange-200" },
  COMPLETED: { label: "Đã hoàn thành", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  REJECTED: { label: "Báo giá hỗ trợ", badge: "bg-rose-50 text-rose-800 border-rose-200" },
  CANCELLED: { label: "Đã hủy", badge: "bg-slate-100 text-slate-600 border-slate-200" },
};

const ISSUE_TYPE_MAP = {
  BONG_TROC: "Bong tróc / Rộp sơn",
  PHAI_MAU: "Phai màu / Ố vàng",
  NUT_NE: "Nứt rạn chân chim",
  THAM_NUOC: "Thấm dột / Ẩm mốc",
  KHAC: "Sự cố kỹ thuật",
};

const STAGE_TABS = [
  { key: "ALL", label: "Tất cả", icon: Layers },
  { key: "SURVEY", label: "1. Khảo sát", icon: Calendar },
  { key: "CONTRACT", label: "2. Ký HĐ & Cọc", icon: FileSignature, alertKey: "contract" },
  { key: "PROCESSING", label: "3. Đang thi công", icon: Paintbrush },
  { key: "ACCEPTANCE", label: "4. Chờ nghiệm thu", icon: ShieldCheck },
  { key: "COMPLETED", label: "5. Hoàn thành", icon: CheckCircle2 },
  { key: "WARRANTY", label: "6. Bảo hành", icon: ShieldAlert, alertKey: "warranty" },
  { key: "CANCELLED", label: "Đã hủy", icon: XCircle },
];

export default function CustomerOngoing() {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [searchParams] = useSearchParams();

  const [bookings, setBookings] = useState([]);
  const [warrantyClaims, setWarrantyClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState(() => {
    const tabParam = searchParams.get("tab");
    return tabParam && STAGE_TABS.some((t) => t.key === tabParam) ? tabParam : "ALL";
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [reviewModalBooking, setReviewModalBooking] = useState(null);

  // Lắng nghe thay đổi query param tab (ví dụ khi click từ thông báo bảo hành)
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && STAGE_TABS.some((t) => t.key === tabParam)) {
      setStatusFilter(tabParam);
    }
  }, [searchParams]);
  const [warrantyModalBooking, setWarrantyModalBooking] = useState(null);
  const [reviewsMap, setReviewsMap] = useState({});
  const itemsPerPage = 6;

  const [confirmDialog, setConfirmDialog] = useState(null);

  const loadBookings = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [bookingsRes, reviewsRes, warrantyRes] = await Promise.all([
          AxiosConfig.get("/bookings/me"),
          AxiosConfig.get("/reviews/me").catch(() => ({ data: [] })),
          AxiosConfig.get("/warranty-claims/my-claims").catch(() => ({ data: [] })),
        ]);
        const data = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
        setBookings(data);

        const reviewsList = Array.isArray(reviewsRes.data) ? reviewsRes.data : [];
        const map = {};
        reviewsList.forEach((r) => {
          if (r.bookingId) {
            map[r.bookingId] = r;
          }
        });
        setReviewsMap(map);

        const claimsList = Array.isArray(warrantyRes.data) ? warrantyRes.data : [];
        setWarrantyClaims(claimsList);

        if (isRefresh) showToast?.("Đã làm mới danh sách đơn hàng!", "success");
      } catch (error) {
        console.error("Load ongoing bookings error:", error);
        showToast?.("Không thể tải danh sách yêu cầu dịch vụ!", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Hủy yêu cầu khảo sát khi nhân viên chưa nộp báo cáo
  const handleCancelBooking = (bookingId) => {
    setConfirmDialog({
      title: "Xác nhận hủy yêu cầu khảo sát",
      message: "Bạn có chắc chắn muốn hủy yêu cầu khảo sát công trình này không? Chuyên viên khảo sát sẽ không đến hiện trường nữa.",
      onConfirm: async () => {
        try {
          await AxiosConfig.post(`/bookings/${bookingId}/cancel-survey`, {
            reason: "Khách hàng hủy yêu cầu khảo sát",
          });
          showToast?.("Đã hủy yêu cầu khảo sát thành công!", "success");
          loadBookings();
        } catch (error) {
          showToast?.(error.response?.data?.message || "Không thể hủy yêu cầu khảo sát!", "error");
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  // Map phiếu bảo hành theo từng đơn hàng
  const warrantyByBookingMap = useMemo(() => {
    const map = {};
    (warrantyClaims || []).forEach((c) => {
      if (c.bookingId) {
        if (!map[c.bookingId]) map[c.bookingId] = [];
        map[c.bookingId].push(c);
      }
    });
    return map;
  }, [warrantyClaims]);

  // Danh sách công trình đã hoàn thành đủ điều kiện bảo hành
  const completedBookings = useMemo(() => {
    return (bookings || []).filter((b) =>
      ["COMPLETED", "PAID_TO_STAFF"].includes(b.status)
    );
  }, [bookings]);

  // Đếm số lượng theo nhóm trạng thái
  const counts = useMemo(() => {
    const list = bookings || [];
    const survey = list.filter((b) =>
      ["PENDING", "SURVEY_ASSIGNED", "ACCEPTED", "WAITING_ADMIN_QUOTE"].includes(b.status)
    ).length;
    const contract = list.filter((b) =>
      [
        "WAITING_CUSTOMER_SIGNATURE",
        "WAITING_CUSTOMER_QUOTE_APPROVAL",
        "CUSTOMER_ACCEPTED_QUOTE",
        "WAITING_CONTRACT_APPROVAL",
        "WAITING_DEPOSIT",
        "DEPOSIT_CONFIRMED",
      ].includes(b.status)
    ).length;
    const processing = list.filter((b) => ["ASSIGNED", "PROCESSING"].includes(b.status)).length;
    const acceptance = list.filter((b) =>
      ["WORKER_COMPLETED", "WAITING_FINAL_PAYMENT"].includes(b.status)
    ).length;
    const completed = list.filter((b) =>
      ["COMPLETED", "PAID_TO_STAFF"].includes(b.status)
    ).length;
    const cancelled = list.filter((b) =>
      ["CANCELLED", "SURVEY_REJECTED", "WORKER_REJECTED"].includes(b.status)
    ).length;
    return {
      ALL: list.length,
      SURVEY: survey,
      CONTRACT: contract,
      PROCESSING: processing,
      ACCEPTANCE: acceptance,
      COMPLETED: completed,
      WARRANTY: (warrantyClaims || []).length,
      CANCELLED: cancelled,
    };
  }, [bookings, warrantyClaims]);

  // Lọc & Tìm kiếm
  const filteredBookings = useMemo(() => {
    let list = [...bookings];

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(
        (b) =>
          String(b.id).includes(q) ||
          (b.serviceName || b.service?.name || "").toLowerCase().includes(q) ||
          (b.address || "").toLowerCase().includes(q) ||
          (b.supervisorName || "").toLowerCase().includes(q) ||
          (b.bookingServices && b.bookingServices.some((s) => (s.technicianName || "").toLowerCase().includes(q)))
      );
    }

    if (statusFilter !== "ALL") {
      if (statusFilter === "SURVEY") {
        list = list.filter((b) =>
          ["PENDING", "SURVEY_ASSIGNED", "ACCEPTED", "WAITING_ADMIN_QUOTE"].includes(b.status)
        );
      } else if (statusFilter === "CONTRACT") {
        list = list.filter((b) =>
          [
            "WAITING_CUSTOMER_SIGNATURE",
            "WAITING_CUSTOMER_QUOTE_APPROVAL",
            "CUSTOMER_ACCEPTED_QUOTE",
            "WAITING_CONTRACT_APPROVAL",
            "WAITING_DEPOSIT",
            "DEPOSIT_CONFIRMED",
          ].includes(b.status)
        );
      } else if (statusFilter === "PROCESSING") {
        list = list.filter((b) => ["ASSIGNED", "PROCESSING"].includes(b.status));
      } else if (statusFilter === "ACCEPTANCE") {
        list = list.filter((b) =>
          ["WORKER_COMPLETED", "WAITING_FINAL_PAYMENT"].includes(b.status)
        );
      } else if (statusFilter === "COMPLETED") {
        list = list.filter((b) =>
          ["COMPLETED", "PAID_TO_STAFF"].includes(b.status)
        );
      } else if (statusFilter === "CANCELLED") {
        list = list.filter((b) =>
          ["CANCELLED", "SURVEY_REJECTED", "WORKER_REJECTED"].includes(b.status)
        );
      }
    }

    return list.sort((a, b) => Number(b.id) - Number(a.id));
  }, [bookings, searchTerm, statusFilter]);

  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredBookings.slice(start, start + itemsPerPage);
  }, [filteredBookings, currentPage, itemsPerPage]);

  // Lọc danh sách phiếu bảo hành theo từ khóa tìm kiếm
  const filteredWarrantyClaims = useMemo(() => {
    let list = [...(warrantyClaims || [])];
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(
        (c) =>
          String(c.id).includes(q) ||
          String(c.bookingId).includes(q) ||
          (c.serviceName || "").toLowerCase().includes(q) ||
          (c.address || "").toLowerCase().includes(q) ||
          (c.issueType || "").toLowerCase().includes(q) ||
          (c.description || "").toLowerCase().includes(q) ||
          (c.technicianName || "").toLowerCase().includes(q) ||
          (c.surveyorName || "").toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => Number(b.id) - Number(a.id));
  }, [warrantyClaims, searchTerm]);

  // Helper tính giai đoạn 1 -> 4 cho thanh tiến trình
  const getStageNumber = (status) => {
    if (["PENDING", "SURVEY_ASSIGNED", "ACCEPTED", "WAITING_ADMIN_QUOTE"].includes(status)) return 1;
    if (["WAITING_CUSTOMER_SIGNATURE", "WAITING_CUSTOMER_QUOTE_APPROVAL", "CUSTOMER_ACCEPTED_QUOTE", "WAITING_CONTRACT_APPROVAL", "WAITING_DEPOSIT", "DEPOSIT_CONFIRMED"].includes(status)) return 2;
    if (["ASSIGNED", "PROCESSING"].includes(status)) return 3;
    if (["WORKER_COMPLETED", "WAITING_FINAL_PAYMENT", "COMPLETED", "PAID_TO_STAFF"].includes(status)) return 4;
    return 0; // Cancelled
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center font-bold">
              <ClipboardList className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Quản Lý Công Trình &amp; Lịch Sử
            </h1>
            <span className="text-xs font-black text-[#1E3A8A] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              {bookings.length} hồ sơ
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 pl-10.5">
            Theo dõi chặt chẽ từng chặng: Khảo sát tận nơi → Ký hợp đồng &amp; cọc 30% → Nhật ký thi công → Nghiệm thu &amp; Bảo hành.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => navigate("/customer/booking")}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black rounded-xl text-xs transition shadow-sm shadow-amber-500/20 flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>Đăng ký mới</span>
          </button>

          <button
            type="button"
            onClick={() => loadBookings(true)}
            disabled={refreshing}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-[#1E3A8A]" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2. Unified Stage Tabs Navigation */}
      <div className="bg-white p-2 sm:p-2.5 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {STAGE_TABS.map((tab) => {
            const isActive = statusFilter === tab.key;
            const count = counts[tab.key] || 0;
            const Icon = tab.icon;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer relative shrink-0 ${
                  isActive
                    ? "bg-[#1E3A8A] text-white shadow-sm shadow-[#1E3A8A]/30 font-black"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} strokeWidth={1.75} />
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                    isActive
                      ? "bg-[#F59E0B] text-white font-black shadow-2xs"
                      : count > 0
                        ? tab.key === "WARRANTY"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-slate-100 text-slate-700"
                        : "bg-slate-50 text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Search & Quick Info Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder={
              statusFilter === "WARRANTY"
                ? "Tìm theo #Mã phiếu, dịch vụ, thợ phụ trách, mô tả lỗi..."
                : "Tìm theo #Mã đơn, dịch vụ, địa chỉ, tên thợ..."
            }
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] transition font-medium"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 self-end sm:self-auto">
          <span>
            Tìm thấy:{" "}
            <strong className="text-slate-900">
              {statusFilter === "WARRANTY" ? filteredWarrantyClaims.length : filteredBookings.length}
            </strong>{" "}
            {statusFilter === "WARRANTY" ? "phiếu bảo hành" : "công trình"}
          </span>
          {(statusFilter !== "ALL" || searchTerm) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("ALL");
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="text-xs font-bold text-[#1E3A8A] hover:underline cursor-pointer ml-1"
            >
              (Xem tất cả)
            </button>
          )}
        </div>
      </div>

      {/* 4. Main Content Area */}
      {loading ? (
        <LoadingSpinner message="Đang tải danh sách công trình..." />
      ) : statusFilter === "WARRANTY" ? (
        /* ================== GIAO DIỆN CHUYÊN BIỆT CHO MỤC BẢO HÀNH ================== */
        <div className="space-y-6">
          {/* Phân mục 1: Danh sách các đơn đang yêu cầu bảo hành */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Đơn Đang Yêu Cầu Bảo Hành ({filteredWarrantyClaims.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bấm vào đơn để mở chi tiết bảo hành, xem tiến độ thẩm định và duyệt báo giá hỗ trợ
                  </p>
                </div>
              </div>
            </div>

            {filteredWarrantyClaims.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWarrantyClaims.map((c) => {
                  const statusInfo = CLAIM_STATUS_MAP[c.status] || {
                    label: c.status,
                    badge: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                  const issueName = ISSUE_TYPE_MAP[c.issueType] || c.issueTitle || c.issueType || "Yêu cầu bảo hành";

                  return (
                    <div
                      key={c.id}
                      onClick={() => navigate(`/customer/bookings/${c.bookingId}#warranty`)}
                      className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#1E3A8A]/50 p-4 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
                    >
                      <div className="space-y-2">
                        {/* Header: Mã phiếu, Mã đơn & Trạng thái */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-xs text-[#1E3A8A] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                              Phiếu #{c.id}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              (Đơn #{c.bookingId})
                            </span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.badge}`}>
                            {statusInfo.label}
                          </span>
                        </div>

                        {/* Tiêu đề & Loại sự cố */}
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm group-hover:text-[#1E3A8A] transition-colors truncate">
                            {c.serviceName || "Dịch vụ sơn sửa nhà"}
                          </h4>
                          <div className="flex items-center gap-1.5 text-xs text-rose-700 font-semibold mt-0.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Lỗi: {issueName}</span>
                          </div>
                          {c.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 bg-slate-50 p-2 rounded-lg italic">
                              "{c.description}"
                            </p>
                          )}
                        </div>

                        {/* Chi tiết địa chỉ & Ngày hẹn */}
                        <div className="space-y-1 text-[11px] text-slate-600 pt-1 border-t border-slate-100 min-w-0">
                          {c.address && (
                            <div className="flex items-start gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span className="truncate min-w-0 flex-1 block" title={c.address}>{c.address}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-slate-500">
                            <span>Hẹn kiểm tra:</span>
                            <span className="font-bold text-slate-800">
                              {c.preferredDate ? formatDate(c.preferredDate) : "Linh hoạt"}
                            </span>
                          </div>
                          {(c.surveyorName || c.technicianName) && (
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span>Phụ trách:</span>
                              <span className="font-bold text-[#1E3A8A] truncate max-w-[180px]">
                                {c.surveyorName ? `GS: @${c.surveyorName}` : ""} {c.technicianName ? `• Thợ: @${c.technicianName}` : ""}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Footer CTA: Mở vào chi tiết đơn */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#1E3A8A] flex items-center gap-1 group-hover:underline">
                          <span>Mở bảo hành trong chi tiết đơn</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {c.createdAt ? formatDate(c.createdAt) : ""}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2 shadow-xs">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Chưa có đơn nào đang yêu cầu bảo hành</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Quý khách hiện chưa gửi yêu cầu bảo hành nào. Nếu công trình phát sinh sự cố kỹ thuật, hãy chọn công trình đủ điều kiện bên dưới để tạo yêu cầu bảo hành mới.
                </p>
              </div>
            )}
          </div>

          {/* Phân mục 2: Danh sách Công trình đang trong thời hạn bảo hành */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Công Trình Đang Áp Dụng Bảo Hành ({completedBookings.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bấm "Yêu cầu bảo hành" tại công trình tương ứng để gửi yêu cầu hỗ trợ kèm ảnh chụp hiện trường
                  </p>
                </div>
              </div>
            </div>

            {completedBookings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-2 shadow-xs">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
                  <Info className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Chưa có công trình hoàn tất</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Chính sách bảo hành tự động kích hoạt ngay sau khi công trình của quý khách được nghiệm thu và hoàn tất tất toán thanh toán.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedBookings.map((b) => {
                  const bClaims = warrantyByBookingMap[b.id] || [];
                  return (
                    <div
                      key={b.id}
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3 min-w-0 overflow-hidden"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="font-mono font-black text-xs text-[#1E3A8A] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                            #{b.id}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            <span>Bảo hành {b.warrantyYears || 2} năm</span>
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-sm truncate" title={b.serviceName || b.service?.name}>
                          {b.serviceName || b.service?.name || "Dịch vụ sơn sửa nhà"}
                        </h4>

                        <div className="space-y-1 text-xs text-slate-600 min-w-0">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span className="truncate min-w-0 flex-1 block" title={b.address}>{b.address || "Chưa có địa chỉ"}</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                            <span>Ngày hoàn tất:</span>
                            <span className="font-bold text-slate-800">{formatDate(b.updatedAt || b.appointmentDate)}</span>
                          </div>
                        </div>

                        {bClaims.length > 0 ? (
                          <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-2 text-[11px] text-amber-900 font-semibold flex items-center justify-between">
                            <span>Đã gửi {bClaims.length} yêu cầu bảo hành</span>
                            <span className="text-amber-700 font-bold text-[10px]">Đang theo dõi</span>
                          </div>
                        ) : (
                          <div className="bg-emerald-50/60 border border-emerald-200/60 rounded-xl p-2 text-[11px] text-emerald-800 font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Chưa phát sinh yêu cầu bảo hành</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => navigate(`/customer/bookings/${b.id}`)}
                          className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition text-center cursor-pointer"
                        >
                          Xem công trình
                        </button>
                        <button
                          type="button"
                          onClick={() => setWarrantyModalBooking(b)}
                          className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition shadow-sm shadow-rose-600/20 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Yêu cầu bảo hành</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : paginatedBookings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 bg-slate-100 text-slate-500 rounded-2xl flex items-center justify-center mx-auto">
            <ClipboardList className="w-8 h-8 text-slate-400" strokeWidth={1.5} />
          </div>
          <h3 className="font-black text-slate-900 text-base">Không có công trình nào phù hợp</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Bạn hiện chưa có yêu cầu nào trong danh mục này hoặc không khớp với từ khóa tìm kiếm.
          </p>
          <button
            type="button"
            onClick={() => navigate("/customer/booking")}
            className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-[#1e40af] text-white font-bold rounded-xl text-xs shadow-xs transition cursor-pointer"
          >
            Đăng ký khảo sát công trình mới
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-4.5">
          {paginatedBookings.map((b) => {
            const total = Number(b.totalAmount) || 0;
            const isPendingSignature = ["WAITING_CUSTOMER_SIGNATURE", "CUSTOMER_ACCEPTED_QUOTE"].includes(b.status);
            const isWaitingDeposit = b.status === "WAITING_DEPOSIT";
            const isWaitingFinal = b.status === "WAITING_FINAL_PAYMENT";
            const isCompleted = ["COMPLETED", "PAID_TO_STAFF"].includes(b.status);
            const isProcessing = ["PROCESSING", "ASSIGNED"].includes(b.status);

            return (
              <div
                key={b.id}
                onClick={() => navigate(`/customer/bookings/${b.id}`)}
                className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between p-4 shadow-2xs hover:shadow-md cursor-pointer group relative min-w-0 overflow-hidden ${
                  isPendingSignature
                    ? "border-amber-300 ring-2 ring-amber-400/20"
                    : isProcessing
                      ? "border-blue-200 hover:border-[#1E3A8A]/40"
                      : "border-slate-200/90 hover:border-[#1E3A8A]/40"
                }`}
              >
                <div className="space-y-3 min-w-0">
                  {/* Row 1: Mã đơn, Thời gian & Badge trạng thái */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-black text-slate-900 text-xs bg-slate-100 group-hover:bg-blue-50 group-hover:text-[#1E3A8A] px-2 py-0.5 rounded-md border border-slate-200/60 transition-colors shrink-0">
                        #{b.id}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{formatDate(b.createdAt || b.appointmentDate)}</span>
                      </span>
                    </div>

                    <div className="shrink-0 max-w-[55%] flex justify-end">
                      <StatusBadge status={b.status} />
                    </div>
                  </div>

                  {/* Row 2: Tên dịch vụ chính & Số lượng gói */}
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className="font-bold text-slate-900 text-sm truncate group-hover:text-[#1E3A8A] transition-colors"
                        title={b.serviceName || b.service?.name}
                      >
                        {b.serviceName || b.service?.name || "Dịch vụ sơn sửa nhà"}
                      </h3>
                      {b.bookingServices && b.bookingServices.length > 1 && (
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                          {b.bookingServices.length} hạng mục
                        </span>
                      )}
                    </div>

                    {/* Thông tin tổng quan: Địa chỉ & Thời gian khảo sát */}
                    <div className="space-y-1 text-xs text-slate-600 min-w-0">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="truncate leading-tight min-w-0 flex-1 block" title={b.address}>
                          {b.address || "Chưa có địa chỉ"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Hẹn KS: <strong className="text-slate-800">{formatDate(b.appointmentDate)}</strong></span>
                        </span>
                        {b.supervisorName && (
                          <span className="text-[10.5px]">
                            GS: <strong className="text-[#1E3A8A]">@{b.supervisorName}</strong>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Chi phí tổng quan (nếu có báo giá/hợp đồng) */}
                  {total > 0 && (
                    <div className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100 text-xs">
                      <span className="text-slate-500 font-medium">Tổng chi phí:</span>
                      <span className="font-black text-slate-900 text-xs font-mono">
                        {formatMoney(total)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom Action CTA: Nút xem chi tiết & Thao tác */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 mt-3">
                  {["PENDING", "SURVEY_ASSIGNED", "SURVEY_REJECTED", "ACCEPTED"].includes(b.status) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCancelBooking(b.id);
                      }}
                      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-[11px] transition cursor-pointer"
                    >
                      Hủy yêu cầu
                    </button>
                  )}

                  <div className="flex-1" />

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/customer/bookings/${b.id}`);
                    }}
                    className={`px-3.5 py-1.5 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                      isPendingSignature
                        ? "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-amber-500/20"
                        : isWaitingDeposit || isWaitingFinal
                          ? "bg-amber-500 hover:bg-amber-600 text-white"
                          : isProcessing
                            ? "bg-[#1E3A8A] hover:bg-[#1e40af] text-white"
                            : isCompleted
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                    }`}
                  >
                    <span>
                      {isPendingSignature
                        ? "Duyệt báo giá & Ký HĐ"
                        : isWaitingDeposit
                          ? "Thanh toán cọc 30%"
                          : isWaitingFinal
                            ? "Tất toán 70% VNPay"
                            : isProcessing
                              ? "Xem tiến độ"
                              : "Xem chi tiết"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Pagination (chỉ hiển thị khi không ở tab Warranty) */}
      {statusFilter !== "WARRANTY" && totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Review Modal */}
      <ReviewModal
        isOpen={Boolean(reviewModalBooking)}
        onClose={() => setReviewModalBooking(null)}
        booking={reviewModalBooking}
        existingReview={reviewModalBooking ? reviewsMap[reviewModalBooking.id] : null}
        showToast={showToast}
        onSuccess={() => {
          showToast?.("Đã lưu đánh giá thành công!", "success");
          loadBookings(true);
        }}
      />

      {/* Warranty Claim Modal */}
      <WarrantyClaimModal
        isOpen={Boolean(warrantyModalBooking)}
        onClose={() => setWarrantyModalBooking(null)}
        booking={warrantyModalBooking}
        showToast={showToast}
        onSuccess={() => {
          setWarrantyModalBooking(null);
          showToast?.("Đã gửi yêu cầu bảo hành thành công!", "success");
          loadBookings(true);
        }}
      />

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDialog)}
        onClose={() => setConfirmDialog(null)}
        onConfirm={() => confirmDialog?.onConfirm?.()}
        title={confirmDialog?.title}
        message={confirmDialog?.message}
      />
    </div>
  );
}
