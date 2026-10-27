import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  CalendarPlus,
  ClipboardList,
  ArrowRight,
  Clock,
  MapPin,
  CheckCircle2,
  Paintbrush,
  Calendar,
  Layers,
  ChevronRight,
  User,
  ShieldCheck,
  PhoneCall,
} from "lucide-react";
import useBookingHistory from "../../hooks/useBookingHistory";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import StatusBadge from "../../components/common/StatusBadge";
import { formatMoney } from "../../util/formatters";
import { formatDate } from "../../util/orderFlowUtils";

export default function CustomerDashboard() {
  const { user, showToast } = useOutletContext();
  const navigate = useNavigate();
  const { bookings, stats, loading } = useBookingHistory("customer", showToast);

  if (loading) return <LoadingSpinner message="Đang tải dữ liệu tổng quan..." />;

  // Tìm công trình đang hoạt động (chưa hoàn thành hoặc chưa hủy)
  const activeBookings = bookings.filter(
    (b) => !["COMPLETED", "PAID_TO_STAFF", "CANCELLED"].includes(b.status)
  );
  // Sắp xếp đơn mới nhất lên đầu
  const primaryActiveBooking = activeBookings.length > 0 ? activeBookings[0] : null;

  // Lấy 3 công trình gần nhất
  const recentBookings = [...bookings].slice(0, 3);

  // Helper gợi ý hành động tiếp theo cho đơn hàng chính
  const getActionForBooking = (booking) => {
    if (!booking) return null;
    const s = booking.status;

    if (["WAITING_CUSTOMER_SIGNATURE", "CUSTOMER_ACCEPTED_QUOTE"].includes(s)) {
      return {
        label: "Duyệt báo giá & Ký hợp đồng",
        badge: "Cần bạn xử lý",
        badgeCls: "bg-amber-100 text-amber-900 border-amber-300",
        btnCls: "bg-amber-500 hover:bg-amber-600 text-white",
        desc: "Dự toán chi tiết đã sẵn sàng. Mời bạn kiểm tra báo giá và ký hợp đồng trực tuyến.",
      };
    }
    if (s === "WAITING_DEPOSIT") {
      return {
        label: "Thanh toán cọc 30%",
        badge: "Chờ thanh toán cọc",
        badgeCls: "bg-amber-100 text-amber-900 border-amber-300",
        btnCls: "bg-amber-500 hover:bg-amber-600 text-white",
        desc: "Hợp đồng đã ký. Vui lòng thanh toán cọc 30% để ban quản lý điều phối đội thợ thi công.",
      };
    }
    if (["PROCESSING", "ASSIGNED"].includes(s)) {
      return {
        label: "Xem nhật ký thi công hôm nay",
        badge: "Đang thi công",
        badgeCls: "bg-blue-100 text-blue-900 border-blue-200",
        btnCls: "bg-[#1E3A8A] hover:bg-[#1e40af] text-white",
        desc: "Đội thợ đang triển khai thi công. Bạn có thể theo dõi tiến độ và hình ảnh cập nhật.",
      };
    }
    if (s === "WORKER_COMPLETED") {
      return {
        label: "Nghiệm thu & Tất toán",
        badge: "Đã xong thi công",
        badgeCls: "bg-emerald-100 text-emerald-900 border-emerald-300",
        btnCls: "bg-emerald-600 hover:bg-emerald-700 text-white",
        desc: "Đội thợ đã hoàn thành công việc. Mời bạn kiểm tra chất lượng thực tế và nghiệm thu.",
      };
    }
    if (s === "PENDING") {
      return {
        label: "Xem chi tiết yêu cầu",
        badge: "Chờ tiếp nhận",
        badgeCls: "bg-amber-100 text-amber-900 border-amber-200",
        btnCls: "bg-[#1E3A8A] hover:bg-[#1e40af] text-white",
        desc: "Hệ thống đang phân bổ chuyên viên giám sát khảo sát phù hợp nhất cho bạn.",
      };
    }
    return {
      label: "Xem chi tiết tiến độ",
      badge: "Đang xử lý",
      badgeCls: "bg-slate-100 text-slate-800 border-slate-200",
      btnCls: "bg-[#1E3A8A] hover:bg-[#1e40af] text-white",
      desc: "Chuyên viên đang phụ trách khảo sát và lên phương án thi công cho ngôi nhà của bạn.",
    };
  };

  const activeAction = getActionForBooking(primaryActiveBooking);

  return (
    <div className="space-y-3.5 max-w-7xl mx-auto pb-4">
      {/* 1. Header Bar - Gọn gàng & Hiện đại */}
      <div className="bg-gradient-to-r from-[#1E3A8A] via-[#1e40af] to-[#2563eb] rounded-2xl p-4 sm:p-4.5 text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-black truncate text-white">
              Xin chào, {user?.fullName || user?.username}!
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-semibold text-amber-300 shrink-0">
              Khách hàng
            </span>
          </div>
          <p className="text-[11.5px] text-blue-100 mt-0.5 truncate">
            Theo dõi tiến độ khảo sát, hợp đồng và chất lượng thi công công trình của bạn.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/customer/booking"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition shadow-2xs cursor-pointer active:scale-95"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Đặt Lịch Khảo Sát</span>
          </Link>
          <Link
            to="/customer/ongoing"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/15 hover:bg-white/25 text-white font-bold text-xs rounded-xl transition border border-white/20 cursor-pointer active:scale-95"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Công Trình ({bookings.length})</span>
          </Link>
        </div>
      </div>

      {/* 2. Thanh 4 Chỉ Số Thống Kê Nhanh (Compact Stats Bar) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Tổng yêu cầu
            </span>
            <span className="text-xl font-black text-slate-900 block mt-0.5">
              {stats.total || bookings.length}
            </span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
              Chờ tiếp nhận
            </span>
            <span className="text-xl font-black text-amber-600 block mt-0.5">
              {stats.pending || 0}
            </span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] block">
              Đang thực hiện
            </span>
            <span className="text-xl font-black text-[#1E3A8A] block mt-0.5">
              {stats.inProgress || 0}
            </span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Paintbrush className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
              Hoàn thành
            </span>
            <span className="text-xl font-black text-emerald-600 block mt-0.5">
              {stats.completed || 0}
            </span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 3. Bố Cục Chính 2 Cột (Vừa vặn trong 1 trang nhìn) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Cột trái: Công trình đang chạy & Yêu cầu gần đây */}
        <div className="lg:col-span-8 space-y-3.5">
          {/* Tiêu điểm công trình đang thực hiện */}
          {primaryActiveBooking && activeAction ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Công trình đang tiến hành
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${activeAction.badgeCls}`}>
                    {activeAction.badge}
                  </span>
                </div>
                <span className="font-mono font-bold text-xs text-[#1E3A8A] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  #{primaryActiveBooking.id}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-slate-900 truncate">
                      {primaryActiveBooking.serviceName || primaryActiveBooking.service?.name || "Dịch vụ sơn sửa nhà"}
                    </h3>
                    <StatusBadge status={primaryActiveBooking.status} />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                    <span className="truncate text-slate-700 font-medium min-w-0 flex-1 block" title={primaryActiveBooking.address}>
                      {primaryActiveBooking.address || "Hà Nội"}
                    </span>
                  </div>
                </div>

                {primaryActiveBooking.totalAmount > 0 && (
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block">Tổng dự toán</span>
                    <span className="text-sm font-black text-[#1E3A8A] font-mono">
                      {formatMoney(primaryActiveBooking.totalAmount)}
                    </span>
                  </div>
                )}
              </div>

              {/* Thông tin nhanh: Khảo sát & Giám sát */}
              <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-2 border-t border-slate-100 flex-wrap">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>Hẹn: <strong className="text-slate-800">{formatDate(primaryActiveBooking.appointmentDate)}</strong></span>
                </div>
                {primaryActiveBooking.supervisorName && (
                  <>
                    <span className="text-slate-300">•</span>
                    <div className="flex items-center gap-1">
                      <User className="w-3 h-3 text-[#1E3A8A]" />
                      <span>Giám sát: <strong className="text-[#1E3A8A]">@{primaryActiveBooking.supervisorName}</strong></span>
                    </div>
                  </>
                )}
              </div>

              {/* Hộp hành động tiếp theo */}
              <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50/90 to-orange-50/60 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 block">
                    Hành động tiếp theo
                  </span>
                  <p className="text-xs text-amber-950 font-medium leading-snug mt-0.5 truncate sm:whitespace-normal">
                    {activeAction.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/customer/bookings/${primaryActiveBooking.id}`)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black shadow-2xs transition flex items-center gap-1.5 shrink-0 cursor-pointer ${activeAction.btnCls}`}
                >
                  <span>{activeAction.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mx-auto">
                <Paintbrush className="w-5 h-5 text-[#1E3A8A]" />
              </div>
              <h3 className="text-xs font-bold text-slate-800">
                Bạn chưa có công trình nào đang diễn ra
              </h3>
              <p className="text-[11.5px] text-slate-500 max-w-md mx-auto">
                Đăng ký khảo sát miễn phí 100% để chuyên viên kỹ thuật đến đo đạc và tư vấn phương án thi công tối ưu.
              </p>
              <Link
                to="/customer/booking"
                className="inline-flex items-center gap-1 px-4 py-2 bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition shadow-2xs mt-1"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>Đặt lịch khảo sát ngay</span>
              </Link>
            </div>
          )}

          {/* Danh sách yêu cầu gần đây */}
          {recentBookings.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-[#1E3A8A]" />
                  <span>Yêu Cầu Gần Đây</span>
                </h3>
                <Link
                  to="/customer/ongoing"
                  className="text-[11px] font-bold text-[#1E3A8A] hover:underline flex items-center gap-0.5"
                >
                  <span>Xem tất cả ({bookings.length})</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="space-y-1.5">
                {recentBookings.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => navigate(`/customer/bookings/${b.id}`)}
                    className="p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-slate-50/80 transition flex items-center justify-between gap-3 text-xs cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#1E3A8A] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        #{b.id}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 group-hover:text-[#1E3A8A] transition truncate">
                            {b.serviceName || b.service?.name || "Dịch vụ sơn nhà"}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {b.address || "Hà Nội"} • {formatDate(b.createdAt || b.appointmentDate)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {b.totalAmount > 0 && (
                        <span className="font-bold text-slate-900 font-mono text-xs hidden sm:inline-block">
                          {formatMoney(b.totalAmount)}
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-blue-700 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                        <span>Chi tiết</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cột phải: Cam kết chất lượng & Hỗ trợ dịch vụ */}
        <div className="lg:col-span-4 space-y-3.5">
          {/* Khối Cam kết chất lượng dịch vụ & Quy trình */}
          <div className="bg-gradient-to-br from-blue-50/70 via-white to-slate-50 rounded-2xl border border-blue-200/80 p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-blue-100/80">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#1E3A8A] uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Cam Kết Dịch Vụ</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Chính hãng
              </span>
            </div>

            <div className="space-y-2 text-[11px] text-slate-600">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Khảo sát, đo đạc &amp; lập dự toán chi tiết <strong>miễn phí 100%</strong>.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Ký kết hợp đồng điện tử bảo vệ quyền lợi pháp lý hai bên.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Đội thợ lành nghề, nghiệm thu từng giai đoạn thi công.</span>
              </div>
            </div>

            {/* Quy trình 3 bước thi công */}
            <div className="pt-2.5 border-t border-blue-100/80 space-y-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block">
                Quy trình thực hiện chuẩn
              </span>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-slate-100">
                  <span className="w-4 h-4 rounded-full bg-blue-100 text-[#1E3A8A] font-bold text-[9px] flex items-center justify-center shrink-0">1</span>
                  <span className="font-medium text-slate-700">Khảo sát đo đạc &amp; tư vấn giải pháp màu sơn</span>
                </div>
                <div className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-slate-100">
                  <span className="w-4 h-4 rounded-full bg-blue-100 text-[#1E3A8A] font-bold text-[9px] flex items-center justify-center shrink-0">2</span>
                  <span className="font-medium text-slate-700">Ký hợp đồng trực tuyến &amp; đặt cọc 30%</span>
                </div>
                <div className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-slate-100">
                  <span className="w-4 h-4 rounded-full bg-blue-100 text-[#1E3A8A] font-bold text-[9px] flex items-center justify-center shrink-0">3</span>
                  <span className="font-medium text-slate-700">Triển khai thi công, nghiệm thu &amp; bảo hành</span>
                </div>
              </div>
            </div>

            {/* Hotline hỗ trợ kỹ thuật */}
            <div className="pt-2.5 border-t border-blue-100/80 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Tổng đài hỗ trợ:</span>
                <span className="text-[10px] text-slate-500 block font-medium">8:00 - 20:00 hàng ngày</span>
              </div>
              <a
                href="tel:19008888"
                className="font-mono font-bold text-xs text-blue-700 hover:underline flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-blue-200 shadow-2xs"
              >
                <PhoneCall className="w-3 h-3 text-[#1E3A8A]" />
                <span>1900 8888</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
