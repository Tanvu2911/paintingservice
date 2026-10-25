import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Trash2,
  X,
  ChevronRight,
  CheckCheck,
  Check,
} from "lucide-react";
import { getNotificationDestination } from "../../util/notificationUtils";

// Nhận diện thẻ phân loại thông báo dạng text tối giản (không dùng icon màu)
function getNotificationTag(n) {
  const text = `${n.title || ""} ${n.content || ""} ${n.message || ""}`.toLowerCase();
  if (text.includes("thi công") || text.includes("phân công") || text.includes("nhận việc") || text.includes("thợ")) {
    return "Thi công";
  }
  if (text.includes("thanh toán") || text.includes("tiền") || text.includes("cọc") || text.includes("ví") || text.includes("vnpay") || text.includes("thù lao")) {
    return "Thanh toán";
  }
  if (text.includes("hợp đồng") || text.includes("ký")) {
    return "Hợp đồng";
  }
  if (text.includes("bảo hành")) {
    return "Bảo hành";
  }
  if (text.includes("đánh giá")) {
    return "Đánh giá";
  }
  if (text.includes("khảo sát") || text.includes("báo giá") || text.includes("đơn hàng") || text.includes("yêu cầu")) {
    return "Đơn hàng";
  }
  return "Hệ thống";
}

// Rút gọn nội dung thông báo dài dòng, loại bỏ câu từ thừa
function cleanNotificationContent(title, content) {
  if (!content) return "";
  let clean = content.trim();
  if (clean.toLowerCase() === (title || "").toLowerCase()) return "";

  clean = clean
    .replace(/^Bạn đã được hệ thống tự động phân công thi công /i, "Được phân công thi công ")
    .replace(/^Hệ thống đã tự động phân công bạn khảo sát /i, "Phân công khảo sát ")
    .replace(/^Yêu cầu #(\d+) \([^)]+\) đã được tiếp nhận và tự động phân công cho /i, "Đã giao cho ")
    .replace(/Vui lòng vào hệ thống để tiếp nhận công việc\./i, "")
    .replace(/Vui lòng vào hệ thống tiếp nhận\./i, "")
    .replace(/Vui lòng kiểm tra lịch hẹn\./i, "")
    .replace(/Admin có thể kiểm tra và thay đổi nếu cần\./i, "")
    .replace(/Đội thợ sẽ sớm liên hệ và tiếp nhận thi công theo lịch hẹn\./i, "")
    .trim();

  return clean;
}

// Định dạng thời gian tương đối ngắn gọn
function formatRelativeTime(dateString) {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    if (diffSec < 60) return "Vừa xong";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return `Hôm qua ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  } catch {
    return "";
  }
}

export default function NotificationPopover({
  notifications = [],
  onMarkRead,
  onMarkSingleRead,
  onMarkAllRead,
  onDeleteAll,
  onDeleteOne,
  user,
}) {
  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState("all"); // "all" | "unread"
  const ref = useRef(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleItemClick = (n) => {
    const destination = getNotificationDestination(n, user);

    if (!n.isRead) {
      if (onMarkSingleRead) {
        onMarkSingleRead(n.id);
      } else if (onMarkRead) {
        onMarkRead(n.id);
      }
    }

    setOpen(false);
    if (destination) {
      navigate(destination);
    }
  };

  const handleReadAllClick = (e) => {
    e.stopPropagation();
    if (onMarkAllRead) {
      onMarkAllRead();
    } else if (onMarkRead) {
      onMarkRead();
    }
  };

  const displayedNotifications = useMemo(() => {
    if (filterTab === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, filterTab]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Thông báo"
        className="relative w-10 h-10 rounded-xl flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-50 transition cursor-pointer shadow-xs"
      >
        <Bell className="w-5 h-5 text-slate-700" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[360px] sm:w-[400px] max-w-[95vw] rounded-2xl shadow-xl z-50 overflow-hidden bg-white border border-slate-200 animate-zoom-in origin-top-right">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                Hộp thông báo
              </h3>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
                  {unreadCount} mới
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleReadAllClick}
                  className="text-[11px] text-slate-600 hover:text-slate-900 font-semibold transition flex items-center gap-1 cursor-pointer px-2 py-1 rounded-md hover:bg-slate-200/60"
                  title="Đánh dấu tất cả là đã đọc"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Đọc tất cả</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteAll?.();
                  }}
                  className="text-slate-400 hover:text-rose-600 transition p-1.5 rounded-md hover:bg-rose-50 cursor-pointer"
                  title="Xóa tất cả thông báo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-slate-100 bg-white px-3 pt-2 pb-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => setFilterTab("all")}
              className={`py-1 px-3 font-semibold rounded-lg transition cursor-pointer text-xs ${
                filterTab === "all"
                  ? "text-slate-900 bg-slate-100"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              Tất cả ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab("unread")}
              className={`py-1 px-3 font-semibold rounded-lg transition cursor-pointer text-xs ${
                filterTab === "unread"
                  ? "text-slate-900 bg-slate-100"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              Chưa đọc ({unreadCount})
            </button>
          </div>

          {/* Danh sách thông báo (Thiết kế tối giản, không icon màu) */}
          <div className="max-h-88 overflow-y-auto divide-y divide-slate-100">
            {displayedNotifications.length === 0 ? (
              <div className="text-center py-12 px-4 text-slate-400 space-y-1.5">
                <Bell className="w-7 h-7 mx-auto text-slate-300 stroke-[1.5]" />
                <p className="text-xs font-medium">
                  {filterTab === "unread"
                    ? "Bạn đã đọc hết mọi thông báo!"
                    : "Không có thông báo nào"}
                </p>
              </div>
            ) : (
              displayedNotifications.map((n) => {
                const destination = getNotificationDestination(n, user);
                const titleText = n.title || n.message || "Thông báo";
                const contentText = cleanNotificationContent(titleText, n.content || n.message || "");
                const isUnread = !n.isRead;
                const tag = getNotificationTag(n);

                return (
                  <div
                    key={n.id}
                    onClick={() => handleItemClick(n)}
                    className={`group relative p-3 flex items-start gap-2.5 transition cursor-pointer ${
                      isUnread
                        ? "bg-slate-50/70 hover:bg-slate-100/70"
                        : "bg-white hover:bg-slate-50/60"
                    }`}
                  >
                    {/* Chấm tròn báo trạng thái chưa đọc (nhỏ gọn, tinh tế) */}
                    <div className="shrink-0 mt-1">
                      {isUnread ? (
                        <span className="w-2 h-2 rounded-full bg-blue-600 block shadow-xs" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-transparent block" />
                      )}
                    </div>

                    {/* Nội dung thông báo */}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded tracking-wide">
                          {tag}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium shrink-0">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>

                      <h4
                        className={`text-xs leading-snug line-clamp-1 group-hover:text-blue-700 transition ${
                          isUnread ? "font-bold text-slate-900" : "font-medium text-slate-700"
                        }`}
                        title={titleText}
                      >
                        {titleText}
                      </h4>

                      {contentText && (
                        <p className="text-[11px] leading-relaxed text-slate-500 line-clamp-2">
                          {contentText}
                        </p>
                      )}

                      {destination && (
                        <div className="pt-0.5 flex items-center gap-0.5 text-[10px] font-semibold text-slate-600 group-hover:text-blue-700">
                          <span>Chi tiết</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    {/* Nút thao tác nhanh (Hiện khi hover) */}
                    <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition">
                      {isUnread && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onMarkSingleRead) {
                              onMarkSingleRead(n.id);
                            } else if (onMarkRead) {
                              onMarkRead(n.id);
                            }
                          }}
                          className="text-slate-500 hover:text-slate-900 p-1 rounded hover:bg-slate-200 transition cursor-pointer"
                          title="Đánh dấu đã đọc"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteOne?.(n.id);
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition cursor-pointer"
                        title="Xóa thông báo này"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
