package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.PaymentDto;
import com.example.paintingservice.mapper.PaymentMapper;
import com.example.paintingservice.service.PaymentService;
import com.example.paintingservice.service.VNPayService;
import com.example.paintingservice.service.WarrantyClaimService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Controller xử lý luồng thanh toán giao dịch tài chính
 * - Tích hợp cổng thanh toán VNPay Sandbox (Tạo URL, giả lập test thanh toán nhanh, Callback IPN/Return)
 * - Thanh toán tiền công / hoa hồng cho thợ thi công và giám sát (Staff Payout)
 * - Thanh toán chi phí xử lý bảo hành cho nhân sự (Warranty Staff Payout)
 * - Tra cứu lịch sử thanh toán theo đơn hàng
 */
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final VNPayService vnPayService;
    private final WarrantyClaimService warrantyClaimService;

    // ==========================================
    // CỔNG THANH TOÁN ĐIỆN TỬ VNPAY SANDBOX
    // ==========================================

    /**
     * API: Tạo liên kết thanh toán VNPay (Redirect URL)
     * Đường dẫn: POST /api/payments/vnpay/create
     * @param bookingId Mã đơn đặt
     * @param paymentType Loại thanh toán (DEPOSIT = Cọc 30%, REMAINING = Tất toán 70%, WARRANTY = Bảo hành)
     */
    @PostMapping("/vnpay/create")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> createVNPayOrder(
            @RequestParam Long bookingId,
            @RequestParam(defaultValue = "DEPOSIT") String paymentType,
            @RequestParam(required = false) Long claimId,
            jakarta.servlet.http.HttpServletRequest request) {
        try {
            return ResponseEntity.ok(vnPayService.createVNPayPaymentUrl(bookingId, paymentType, claimId, request));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    /**
     * API: Giả lập thanh toán VNPay thành công ngay lập tức (phục vụ môi trường Test/Demo)
     * Đường dẫn: POST /api/payments/vnpay/simulate
     */
    @PostMapping("/vnpay/simulate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> simulateVNPayPayment(
            @RequestParam Long bookingId,
            @RequestParam(defaultValue = "DEPOSIT") String paymentType,
            @RequestParam(required = false) Long claimId,
            jakarta.servlet.http.HttpServletRequest request) {
        try {
            return ResponseEntity.ok(vnPayService.simulateVNPayPayment(bookingId, paymentType, claimId, request));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage(), "success", false));
        }
    }

    /**
     * API: Tiếp nhận Callback / Return URL từ VNPay sau khi khách hàng hoàn tất giao dịch
     * Đường dẫn: GET /api/payments/vnpay/return
     * Kiểm tra chữ ký vnp_SecureHash, cập nhật trạng thái đơn (PAID_DEPOSIT hoặc COMPLETED)
     */
    @GetMapping("/vnpay/return")
    public ResponseEntity<?> vnPayReturn(@RequestParam Map<String, String> allParams) {
        try {
            Map<String, Object> result = vnPayService.processVNPayCallback(allParams);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", e.getMessage(), "success", false));
        }
    }

    // ==========================================
    // CHI TRẢ TIỀN CÔNG NHÂN SỰ (STAFF PAYOUT)
    // ==========================================

    /**
     * API: Admin giải ngân tiền công cho thợ / giám sát sau khi công trình nghiệm thu
     * Đường dẫn: POST /api/payments/staff-payout
     * Quyền hạn: ADMIN
     */
    @PostMapping("/staff-payout")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> payStaffPayout(
            @RequestParam Long bookingId,
            @RequestParam Long staffId,
            @RequestParam(required = false, defaultValue = "STAFF") String role,
            @RequestParam(required = false) BigDecimal materialCost,
            @RequestParam(required = false) BigDecimal advanceAmount) {
        try {
            return ResponseEntity.ok(paymentService.payStaffPayout(bookingId, staffId, role, materialCost, advanceAmount));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    /**
     * API: Admin tạm ứng thù lao cho thợ khi tiến độ công trình đạt >= 50%
     * Đường dẫn: POST /api/payments/staff-advance
     * Quyền hạn: ADMIN
     */
    @PostMapping("/staff-advance")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> payStaffAdvance(
            @RequestParam Long bookingId,
            @RequestParam Long staffId,
            @RequestParam BigDecimal advanceAmount) {
        try {
            return ResponseEntity.ok(paymentService.payStaffAdvance(bookingId, staffId, advanceAmount));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    /**
     * API: Admin thanh toán tiền hỗ trợ xử lý sự cố bảo hành cho thợ thi công
     * Đường dẫn: POST /api/payments/warranty-staff-payout
     * Quyền hạn: ADMIN
     */
    @PostMapping("/warranty-staff-payout")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> payWarrantyStaffPayout(
            @RequestParam Long claimId,
            @RequestParam(required = false) Long staffId,
            @RequestParam(required = false, defaultValue = "TECHNICIAN") String role,
            @RequestParam(required = false) BigDecimal amount,
            Principal principal) {
        try {
            return ResponseEntity
                    .ok(warrantyClaimService.payStaff(claimId, staffId, role, amount, principal.getName()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ==========================================
    // TRA CỨU DANH SÁCH LỊCH SỬ GIAO DỊCH
    // ==========================================

    /**
     * API: Lấy toàn bộ các giao dịch thanh toán gắn liền với một đơn đặt
     * Đường dẫn: GET /api/payments/booking/{bookingId}
     */
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<?> getPaymentsByBooking(@PathVariable Long bookingId) {
        List<PaymentDto> dtos = paymentService.getPaymentsByBooking(bookingId).stream()
                .map(PaymentMapper::toDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    /**
     * API: Lấy toàn bộ giao dịch thanh toán trong hệ thống
     * Đường dẫn: GET /api/payments
     */
    @GetMapping
    public List<PaymentDto> getAll() {
        return paymentService.findAll().stream()
                .map(PaymentMapper::toDto)
                .collect(Collectors.toList());
    }
}