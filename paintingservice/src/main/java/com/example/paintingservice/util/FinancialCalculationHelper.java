package com.example.paintingservice.util;

import com.example.paintingservice.constant.AppConstants;
import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.BookingServiceItem;
import com.example.paintingservice.entity.WarrantyClaim;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Single Source of Truth cho toàn bộ công thức tính toán tài chính,
 * phân bổ cọc/tất toán, thù lao nhân sự và khấu trừ bảo hành.
 */
public final class FinancialCalculationHelper {

    private FinancialCalculationHelper() {
        // Utility class
    }

    /**
     * Lọc danh sách các hạng mục dịch vụ còn hiệu lực (chưa bị hủy).
     */
    public static List<BookingServiceItem> getActiveItems(Collection<BookingServiceItem> items) {
        if (items == null) {
            return List.of();
        }
        return items.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(Collectors.toList());
    }

    /**
     * Tính tổng giá trị các hạng mục active (cancelled != true).
     */
    public static BigDecimal calculateActiveTotal(Collection<BookingServiceItem> items) {
        if (items == null || items.isEmpty()) {
            return BigDecimal.ZERO;
        }
        return items.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .map(i -> i.getPrice() != null ? i.getPrice() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Tính tiền cọc 30% theo chuẩn quy định hệ thống.
     */
    public static BigDecimal calculateDepositAmount(BigDecimal totalContract) {
        if (totalContract == null || totalContract.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        return totalContract.multiply(AppConstants.DEPOSIT_RATE).setScale(0, RoundingMode.HALF_UP);
    }

    /**
     * Tính tiền tất toán 70% (chưa tính vật tư phát sinh).
     */
    public static BigDecimal calculateRemainingAmount(BigDecimal totalContract) {
        if (totalContract == null || totalContract.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        return totalContract.multiply(AppConstants.REMAINING_RATE).setScale(0, RoundingMode.HALF_UP);
    }

    /**
     * Tính tiền tất toán 70% theo mô hình trọn gói Fixed-Price (Tuyệt đối không thu thêm tiền vật tư thiếu từ khách hàng).
     */
    public static BigDecimal calculateRemainingWithMaterial(BigDecimal totalContract, BigDecimal materialCostTotal) {
        // Hợp đồng trọn gói: Khách chỉ trả cố định 70% còn lại theo hợp đồng
        return calculateRemainingAmount(totalContract);
    }

    /**
     * Quỹ nhân công thuần (NetLaborPool) = max(0, Tổng hợp đồng - Chi phí vật tư gốc).
     */
    public static BigDecimal calculateNetLaborPool(BigDecimal totalContract, BigDecimal origMaterialCost) {
        BigDecimal total = totalContract != null ? totalContract : BigDecimal.ZERO;
        BigDecimal material = origMaterialCost != null ? origMaterialCost : BigDecimal.ZERO;
        BigDecimal pool = total.subtract(material);
        return pool.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : pool;
    }

    /**
     * Thù lao Giám sát: 10% NetLaborPool + Hoàn ứng vật tư phát sinh.
     */
    public static BigDecimal calculateSupervisorWage(BigDecimal netLaborPool, BigDecimal materialReimbursement) {
        BigDecimal pool = netLaborPool != null ? netLaborPool : BigDecimal.ZERO;
        BigDecimal base = pool.multiply(AppConstants.SUPERVISOR_COMMISSION_RATE);
        BigDecimal reimbursement = (materialReimbursement != null && materialReimbursement.compareTo(BigDecimal.ZERO) > 0)
                ? materialReimbursement
                : BigDecimal.ZERO;
        return base.add(reimbursement).setScale(0, RoundingMode.HALF_UP);
    }

    /**
     * Thù lao Đội thợ: 60% NetLaborPool chia theo tỷ lệ giá trị các hạng mục mà thợ phụ trách,
     * sau đó trừ khoản tiền đã tạm ứng trước đó (nếu có).
     */
    public static BigDecimal calculateTechnicianWage(
            BigDecimal netLaborPool,
            Collection<BookingServiceItem> items,
            Long technicianId,
            BigDecimal totalAdvanceDeducted
    ) {
        BigDecimal pool = netLaborPool != null ? netLaborPool : BigDecimal.ZERO;
        BigDecimal totalWorkerPool = pool.multiply(AppConstants.TECHNICIAN_COMMISSION_RATE);
        BigDecimal workerWage = totalWorkerPool;

        List<BookingServiceItem> activeItems = getActiveItems(items);
        if (!activeItems.isEmpty() && technicianId != null) {
            BigDecimal staffServiceTotal = activeItems.stream()
                    .filter(i -> i.getTechnician() != null && technicianId.equals(i.getTechnician().getId()))
                    .map(i -> i.getPrice() != null ? i.getPrice() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal totalServicePrice = activeItems.stream()
                    .map(i -> i.getPrice() != null ? i.getPrice() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            long uniqueTechCount = activeItems.stream()
                    .filter(i -> i.getTechnician() != null)
                    .map(i -> i.getTechnician().getId())
                    .distinct()
                    .count();

            if (totalServicePrice.compareTo(BigDecimal.ZERO) > 0 && staffServiceTotal.compareTo(BigDecimal.ZERO) > 0) {
                workerWage = totalWorkerPool
                        .multiply(staffServiceTotal)
                        .divide(totalServicePrice, 0, RoundingMode.HALF_UP);
            } else if (uniqueTechCount > 0) {
                workerWage = totalWorkerPool
                        .divide(BigDecimal.valueOf(uniqueTechCount), 0, RoundingMode.HALF_UP);
            }
        }

        BigDecimal advance = totalAdvanceDeducted != null ? totalAdvanceDeducted : BigDecimal.ZERO;
        BigDecimal finalWage = workerWage.subtract(advance);
        return finalWage.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : finalWage;
    }

    /**
     * Tính phần lợi nhuận giữ lại của sàn: 30% NetLaborPool + Chi phí vật tư gốc.
     */
    public static BigDecimal calculatePlatformShare(BigDecimal netLaborPool, BigDecimal origMaterialCost) {
        BigDecimal pool = netLaborPool != null ? netLaborPool : BigDecimal.ZERO;
        BigDecimal material = origMaterialCost != null ? origMaterialCost : BigDecimal.ZERO;
        return pool.multiply(AppConstants.PLATFORM_COMMISSION_RATE).add(material).setScale(0, RoundingMode.HALF_UP);
    }

    /**
     * Lợi nhuận ròng Công ty = (NetLaborPool * 30%) - extraMaterialCost
     * (Trích từ 30% doanh thu quản lý sàn để bù phần vật tư thiếu).
     */
    public static BigDecimal calculatePlatformNetProfit(BigDecimal netLaborPool, BigDecimal extraMaterialCost) {
        BigDecimal pool = netLaborPool != null ? netLaborPool : BigDecimal.ZERO;
        BigDecimal extra = (extraMaterialCost != null && extraMaterialCost.compareTo(BigDecimal.ZERO) > 0)
                ? extraMaterialCost
                : BigDecimal.ZERO;
        BigDecimal share = pool.multiply(AppConstants.PLATFORM_COMMISSION_RATE);
        return share.subtract(extra).setScale(0, RoundingMode.HALF_UP);
    }

    /**
     * Chặn thù lao bảo hành = 0đ nếu thợ cũ tự sửa lỗi thi công phát sinh do lỗi công ty / thi công lỗi.
     */
    public static boolean isWarrantyTechnicianSelfFixing(WarrantyClaim claim, Long warrantyTechId) {
        if (claim == null || warrantyTechId == null) {
            return false;
        }

        String faultType = (claim.getReport() != null) ? claim.getReport().getFaultType() : null;
        boolean isConstructionFault = "THI_CONG_LOI".equalsIgnoreCase(faultType)
                || "COMPANY_FAULT".equalsIgnoreCase(faultType);
        if (!isConstructionFault) {
            return false;
        }

        // 1. Kiểm tra thợ cũ phụ trách đúng hạng mục phát sinh bảo hành
        if (claim.getBookingService() != null && claim.getBookingService().getTechnician() != null) {
            Long originalTechId = claim.getBookingService().getTechnician().getId();
            if (warrantyTechId.equals(originalTechId)) {
                return true;
            }
        }

        // 2. Kiểm tra thợ phụ trách chính của đơn hàng gốc
        Booking booking = claim.getBooking();
        if (booking != null) {
            if (booking.getTechnician() != null && warrantyTechId.equals(booking.getTechnician().getId())) {
                return true;
            }
            if (booking.getPreferredTechnician() != null && warrantyTechId.equals(booking.getPreferredTechnician().getId())) {
                return true;
            }
            // 3. Nếu claim không gắn cụ thể 1 hạng mục bookingService, kiểm tra xem thợ này có từng làm trong danh sách hạng mục của đơn không
            if (claim.getBookingService() == null && booking.getBookingServices() != null) {
                for (BookingServiceItem item : booking.getBookingServices()) {
                    if (item.getTechnician() != null && warrantyTechId.equals(item.getTechnician().getId())) {
                        return true;
                    }
                }
            }
        }

        return false;
    }
}
