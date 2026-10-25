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
}