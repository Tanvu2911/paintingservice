package com.example.paintingservice.constant;

import java.math.BigDecimal;

public final class AppConstants {

    private AppConstants() {
        // Utility class
    }

    // ==================== TỶ LỆ THANH TOÁN ====================
    public static final BigDecimal DEPOSIT_RATE = new BigDecimal("0.30"); // 30% Đặt cọc
    public static final BigDecimal REMAINING_RATE = new BigDecimal("0.70"); // 70% Tất toán

    public static final BigDecimal PLATFORM_COMMISSION_RATE = new BigDecimal("0.30"); // 30% Lợi nhuận sàn

    // ==================== GIỚI HẠN VẬN HÀNH & HẠN ĐỊNH ====================
    public static final int MAX_ACTIVE_BOOKINGS = 3; // Tối đa đơn công việc đang xử lý đồng thời
    public static final int QUOTE_EXPIRY_DAYS = 7; // Thời hạn hiệu lực báo giá (7 ngày)

    // ==================== TỶ LỆ THÙ LAO NHÂN SỰ ====================
    public static final BigDecimal TECHNICIAN_COMMISSION_RATE = new BigDecimal("0.60"); // 60% cho Đội thợ
    public static final BigDecimal SUPERVISOR_COMMISSION_RATE = new BigDecimal("0.10"); // 10% cho Giám sát

    // ==================== VAI TRÒ HỆ THỐNG (CHUẨN HÓA) ====================
    public static final String ROLE_ADMIN = com.example.paintingservice.entity.Role.ROLE_ADMIN;
    public static final String ROLE_CUSTOMER = com.example.paintingservice.entity.Role.ROLE_CUSTOMER;
    public static final String ROLE_SURVEYOR = com.example.paintingservice.entity.Role.ROLE_SURVEYOR;
    public static final String ROLE_TECHNICIAN = com.example.paintingservice.entity.Role.ROLE_TECHNICIAN;

    // Tương thích ngược với định danh cũ (sẽ tự động map về ROLE_SURVEYOR)
    @Deprecated
    public static final String ROLE_SUPERVISOR = ROLE_SURVEYOR;

    // ==================== CLOUDINARY FOLDERS ====================
    public static final String FOLDER_CONTRACT_SIGNATURES = "signatures/contracts";
}
