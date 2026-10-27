import React from "react";
import { STATUS_MAP, getStatusBadgeConfig, getStatusLabel } from "../../utils/statusConfig";

export { STATUS_MAP, getStatusBadgeConfig, getStatusLabel };

/**
 * Component hiển thị Badge trạng thái chuẩn hóa toàn hệ thống
 * Tuân thủ bảng màu: Navy (#1E3A8A) - Vàng Hổ Phách (#F59E0B) - Emerald - Rose
 */
export default function StatusBadge({ status, className = "", showDot = true }) {
  const config = getStatusBadgeConfig(status);

  return (
    <span
      title={config.label}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border leading-tight shrink-0 max-w-full text-center whitespace-nowrap shadow-2xs ${config.className} ${className}`}
    >
      {showDot && config.dotColor && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotColor}`} />
      )}
      <span className="truncate">{config.label}</span>
    </span>
  );
}
