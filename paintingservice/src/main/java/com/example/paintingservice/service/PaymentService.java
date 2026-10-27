package com.example.paintingservice.service;

import java.util.List;
import java.util.Map;

import com.example.paintingservice.entity.Payment;

/**
 * Interface định nghĩa các nghiệp vụ xử lý giao dịch tài chính & thanh toán
 */
public interface PaymentService extends BaseService<Payment, Long> {

    /**
     * Lấy danh sách toàn bộ các giao dịch thanh toán của một đơn đặt
     * @param bookingId Mã đơn đặt
     */
    List<Payment> getPaymentsByBooking(Long bookingId);

    /**
     * Thực hiện chi trả tiền công/hoa hồng thi công cho nhân sự (Thợ/Giám sát)
     * @param bookingId Mã đơn đặt
     * @param staffId Mã tài khoản nhân sự
     * @param roleInBooking Vai trò phụ trách trong đơn (STAFF, TECHNICIAN, SUPERVISOR)
     */
    Map<String, Object> payStaffPayout(Long bookingId, Long staffId, String roleInBooking);

    /**
     * Thực hiện chi trả tiền công/hoa hồng thi công cho nhân sự (Thợ/Giám sát) có tính NetLaborPool và trừ tạm ứng
     * @param bookingId Mã đơn đặt
     * @param staffId Mã tài khoản nhân sự
     * @param roleInBooking Vai trò phụ trách trong đơn (STAFF, TECHNICIAN, SUPERVISOR)
     * @param materialCost Chi phí vật tư gốc của đơn hàng (nếu có để trừ ra khỏi NetLaborPool)
     * @param advanceAmount Số tiền đã tạm ứng trước đó (nếu có để khấu trừ khỏi thù lao)
     */
    Map<String, Object> payStaffPayout(Long bookingId, Long staffId, String roleInBooking,
                                       java.math.BigDecimal materialCost, java.math.BigDecimal advanceAmount);

    /**
     * Tạm ứng thù lao cho thợ khi tiến độ công trình đạt từ 50% trở lên
     * @param bookingId Mã đơn đặt
     * @param staffId Mã tài khoản thợ
     * @param advanceAmount Số tiền tạm ứng
     */
    Map<String, Object> payStaffAdvance(Long bookingId, Long staffId, java.math.BigDecimal advanceAmount);
}