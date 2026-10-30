package com.example.paintingservice.service.impl;

import com.example.paintingservice.constant.AppConstants;
import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.Notification;
import com.example.paintingservice.entity.Payment;
import com.example.paintingservice.entity.SalaryHistory;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.enums.BookingStatus;
import com.example.paintingservice.enums.PaymentStatus;
import com.example.paintingservice.enums.SalaryStatus;
import com.example.paintingservice.repository.BookingRepository;
import com.example.paintingservice.repository.DailyReportRepository;
import com.example.paintingservice.repository.PaymentRepository;
import com.example.paintingservice.repository.SalaryHistoryRepository;
import com.example.paintingservice.repository.UserRepository;
import com.example.paintingservice.service.BaseServiceImpl;
import com.example.paintingservice.service.NotificationService;
import com.example.paintingservice.service.PaymentService;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import com.example.paintingservice.entity.BookingServiceItem;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class PaymentServiceImpl extends BaseServiceImpl<Payment, Long> implements PaymentService {

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final SalaryHistoryRepository salaryHistoryRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final DailyReportRepository dailyReportRepository;

    public PaymentServiceImpl(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            SalaryHistoryRepository salaryHistoryRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            DailyReportRepository dailyReportRepository) {
        super(paymentRepository);
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.salaryHistoryRepository = salaryHistoryRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.dailyReportRepository = dailyReportRepository;
    }

    @Override
    public List<Payment> getPaymentsByBooking(Long bookingId) {
        return paymentRepository.findAllByBooking_IdOrderByIdDesc(bookingId);
    }

    @Override
    @Transactional
    public Map<String, Object> payStaffPayout(Long bookingId, Long staffId, String roleInBooking) {
        return payStaffPayout(bookingId, staffId, roleInBooking, null, null);
    }

    @Override
    @Transactional
    public Map<String, Object> payStaffPayout(Long bookingId, Long staffId, String roleInBooking,
            BigDecimal materialCost, BigDecimal advanceAmount) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        if (booking.getPaymentStatus() != PaymentStatus.FULLY_PAID
                && booking.getStatus() != BookingStatus.COMPLETED
                && booking.getStatus() != BookingStatus.PAID_TO_STAFF) {
            throw new RuntimeException(
                    "Chỉ có thể quyết toán thù lao cho nhân viên khi khách hàng đã hoàn tất mọi thanh toán!");
        }

        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên #" + staffId));

        BigDecimal totalContract = booking.getTotalAmount() != null ? booking.getTotalAmount() : BigDecimal.ZERO;

        // 1. Chi phí vật tư gốc (baseMaterialCost) của đơn hàng
        BigDecimal origMaterialCost = (materialCost != null && materialCost.compareTo(BigDecimal.ZERO) > 0)
                ? materialCost
                : BigDecimal.ZERO;
        if (origMaterialCost.compareTo(BigDecimal.ZERO) == 0 && booking.getDetails() != null
                && !booking.getDetails().isEmpty()) {
            Double baseCost = booking.getDetails().get(0).getBaseMaterialCost();
            if (baseCost != null && baseCost > 0) {
                origMaterialCost = BigDecimal.valueOf(baseCost);
            }
        }

        // 2. NetLaborPool = Tổng hợp đồng - Chi phí vật tư gốc (không để âm tiền công)
        BigDecimal netLaborPool = com.example.paintingservice.util.FinancialCalculationHelper
                .calculateNetLaborPool(totalContract, origMaterialCost);

        // 3. extraMaterialCost: Tổng tiền vật tư phát sinh từ tất cả DailyReport của
        // đơn này (Hệ thống/Công ty tự chịu, hoàn ứng 100% cho Giám sát)
        BigDecimal extraMaterialCost = dailyReportRepository.findAllByBooking_Id(bookingId).stream()
                .map(r -> r.getMaterialCost() != null ? r.getMaterialCost() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // 4. Tính toán thù lao theo từng vai trò trên NetLaborPool qua
        // FinancialCalculationHelper
        BigDecimal earnedAmount;
        BigDecimal totalAdvanceDeducted = BigDecimal.ZERO;

        if (com.example.paintingservice.entity.Role.SURVEYOR.equalsIgnoreCase(roleInBooking)
                || com.example.paintingservice.entity.Role.ROLE_SURVEYOR.equalsIgnoreCase(roleInBooking)
                || "SUPERVISOR".equalsIgnoreCase(roleInBooking)) {
            // Giám sát nhận: 10% NetLaborPool + Hoàn ứng 100% vật tư thiếu
            earnedAmount = com.example.paintingservice.util.FinancialCalculationHelper
                    .calculateSupervisorWage(netLaborPool, extraMaterialCost);
        } else {
            // Khấu trừ số tiền tạm ứng (advanceAmount) nếu thợ đã được tạm ứng trước đó
            if (advanceAmount != null && advanceAmount.compareTo(BigDecimal.ZERO) > 0) {
                totalAdvanceDeducted = totalAdvanceDeducted.add(advanceAmount);
            }

            // Tự động kiểm tra thêm bản ghi tạm ứng đã lưu trong SalaryHistory
            List<SalaryHistory> advanceHistories = salaryHistoryRepository.findAllByBooking_Id(bookingId).stream()
                    .filter(s -> s.getWorker() != null && s.getWorker().getId().equals(staffId)
                            && "TECHNICIAN_ADVANCE".equalsIgnoreCase(s.getRoleInBooking()))
                    .collect(Collectors.toList());
            for (SalaryHistory adv : advanceHistories) {
                if (adv.getAmountEarned() != null) {
                    totalAdvanceDeducted = totalAdvanceDeducted.add(adv.getAmountEarned());
                }
            }

            // Thợ nhận: 60% NetLaborPool chia theo tỷ lệ giá trị các hạng mục phụ trách trừ
            // tạm ứng
            earnedAmount = com.example.paintingservice.util.FinancialCalculationHelper
                    .calculateTechnicianWage(netLaborPool, booking.getBookingServices(), staffId, totalAdvanceDeducted);
        }

        // Lợi nhuận ròng Công ty = (NetLaborPool * 30%) - extraMaterialCost (trích từ
        // 30% doanh thu quản lý sàn để bù phần vật tư thiếu)
        BigDecimal platformNetProfit = com.example.paintingservice.util.FinancialCalculationHelper
                .calculatePlatformNetProfit(netLaborPool, extraMaterialCost);
        BigDecimal platformShare = com.example.paintingservice.util.FinancialCalculationHelper
                .calculatePlatformShare(netLaborPool, origMaterialCost);

        Optional<SalaryHistory> opt = salaryHistoryRepository.findByBooking_IdAndWorker_IdAndRoleInBooking(
                bookingId, staffId, roleInBooking != null ? roleInBooking : "STAFF");

        SalaryHistory sh;
        if (opt.isPresent()) {
            sh = opt.get();
            sh.setAmountEarned(earnedAmount);
        } else {
            sh = SalaryHistory.builder()
                    .booking(booking)
                    .worker(staff)
                    .roleInBooking(roleInBooking != null ? roleInBooking : "STAFF")
                    .amountEarned(earnedAmount)
                    .paymentStatus(SalaryStatus.UNPAID)
                    .calculatedAt(LocalDateTime.now())
                    .build();
        }

        sh.setPaymentStatus(SalaryStatus.PAID);
        sh.setPaidAt(LocalDateTime.now());
        salaryHistoryRepository.save(sh);

        // Kiểm tra xem tất cả các nhân sự được phân công (Giám sát & Kỹ thuật) đã được
        // trả đủ chưa
        boolean surveyorPaid = true;
        if (booking.getSurveyor() != null) {
            Optional<SalaryHistory> supSh = salaryHistoryRepository.findByBooking_IdAndWorker_IdAndRoleInBooking(
                    bookingId, booking.getSurveyor().getId(), "SURVEYOR");
            surveyorPaid = supSh.isPresent() && supSh.get().getPaymentStatus() == SalaryStatus.PAID;
        }

        boolean techPaid = true;
        java.util.Set<Long> workerIds = new java.util.HashSet<>();
        if (booking.getBookingServices() != null) {
            for (com.example.paintingservice.entity.BookingServiceItem item : booking.getBookingServices()) {
                if (!Boolean.TRUE.equals(item.getCancelled()) && item.getTechnician() != null) {
                    workerIds.add(item.getTechnician().getId());
                }
            }
        }
        if (workerIds.isEmpty()) {
            User tech = booking.getTechnician() != null ? booking.getTechnician() : booking.getPreferredTechnician();
            if (tech != null) {
                workerIds.add(tech.getId());
            }
        }

        for (Long wId : workerIds) {
            Optional<SalaryHistory> techSh = salaryHistoryRepository.findByBooking_IdAndWorker_IdAndRoleInBooking(
                    bookingId, wId, "TECHNICIAN");
            if (techSh.isEmpty() || techSh.get().getPaymentStatus() != SalaryStatus.PAID) {
                techPaid = false;
                break;
            }
        }

        if (surveyorPaid && techPaid) {
            booking.setStatus(BookingStatus.PAID_TO_STAFF);
            bookingRepository.save(booking);
        }

        notificationService.save(Notification.builder()
                .user(staff)
                .title("Đã nhận thanh toán thù lao #" + bookingId)
                .content(String.format(
                        "Admin đã quyết toán thù lao %,d đ cho bạn ở đơn hàng #%d (NetLaborPool: %,d đ, Khấu trừ tạm ứng: %,d đ, Hoàn vật tư: %,d đ).",
                        sh.getAmountEarned().longValue(),
                        bookingId,
                        netLaborPool.longValue(),
                        totalAdvanceDeducted.longValue(),
                        ("SURVEYOR".equalsIgnoreCase(roleInBooking) || "SUPERVISOR".equalsIgnoreCase(roleInBooking))
                                ? extraMaterialCost.longValue()
                                : 0))
                .createdAt(LocalDateTime.now())
                .isRead(false)
                .build());

        Map<String, Object> result = new HashMap<>();
        result.put("message", "Đã xác nhận thanh toán thù lao cho nhân viên thành công");
        result.put("bookingId", bookingId);
        result.put("workerId", staffId);
        result.put("role", roleInBooking);
        result.put("totalContract", totalContract);
        result.put("originalMaterialCost", origMaterialCost);
        result.put("netLaborPool", netLaborPool);
        result.put("amount", sh.getAmountEarned());
        result.put("materialReimbursement", extraMaterialCost);
        result.put("extraMaterialCost", extraMaterialCost);
        result.put("advanceDeducted", totalAdvanceDeducted);
        result.put("platformShare", platformShare);
        result.put("platformNetProfit", platformNetProfit);
        result.put("bookingStatus", booking.getStatus());
        return result;
    }

    @Override
    @Transactional
    public Map<String, Object> payStaffAdvance(Long bookingId, Long staffId, BigDecimal advanceAmount) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        if (booking.getStatus() != BookingStatus.PROCESSING && booking.getStatus() != BookingStatus.WORKER_COMPLETED) {
            throw new RuntimeException(
                    "Chỉ được tạm ứng thù lao cho thợ khi đơn hàng đang trong giai đoạn thi công (PROCESSING)! (Hiện tại: "
                            + booking.getStatus() + ")");
        }

        if (booking.getPaymentStatus() != PaymentStatus.DEPOSIT_PAID
                && booking.getPaymentStatus() != PaymentStatus.FULLY_PAID) {
            throw new RuntimeException("Đơn hàng chưa thanh toán tiền cọc 30%, không đủ điều kiện tạm ứng thù lao!");
        }

        int maxProgress = dailyReportRepository.findAllByBooking_Id(bookingId).stream()
                .map(com.example.paintingservice.entity.DailyReport::getProgressPercentage)
                .filter(java.util.Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(0);

        if (maxProgress < 50) {
            throw new RuntimeException(
                    "Chỉ được tạm ứng thù lao cho thợ khi tiến độ công trình đạt từ 50% trở lên! (Hiện tại: "
                            + maxProgress + "%)");
        }

        if (advanceAmount == null || advanceAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Số tiền tạm ứng không hợp lệ");
        }

        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên #" + staffId));

        SalaryHistory sh = SalaryHistory.builder()
                .booking(booking)
                .worker(staff)
                .roleInBooking("TECHNICIAN_ADVANCE")
                .amountEarned(advanceAmount)
                .paymentStatus(SalaryStatus.PAID)
                .calculatedAt(LocalDateTime.now())
                .paidAt(LocalDateTime.now())
                .build();
        salaryHistoryRepository.save(sh);

        notificationService.save(Notification.builder()
                .user(staff)
                .title("Đã nhận tạm ứng thù lao #" + bookingId)
                .content(String.format("Bạn đã nhận tạm ứng %,d đ thù lao cho đơn hàng #%d (Tiến độ công trình: %d%%).",
                        advanceAmount.longValue(), bookingId, maxProgress))
                .createdAt(LocalDateTime.now())
                .isRead(false)
                .build());

        return Map.of(
                "message", "Đã thanh toán tạm ứng thành công cho thợ",
                "bookingId", bookingId,
                "staffId", staffId,
                "advanceAmount", advanceAmount,
                "progressPercentage", maxProgress);
    }
}