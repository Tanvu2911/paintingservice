package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.BookingDto;
import com.example.paintingservice.dto.RejectJobDto;
import com.example.paintingservice.mapper.BookingMapper;
import com.example.paintingservice.repository.BookingRepository;
import com.example.paintingservice.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.BookingServiceItem;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.repository.BookingServiceItemRepository;
import com.example.paintingservice.repository.UserRepository;
import java.util.LinkedHashSet;
import java.util.Set;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final BookingRepository bookingRepository;
    private final BookingServiceItemRepository bookingServiceItemRepository;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<BookingDto> getAll() {
        return bookingService.findAll().stream()
                .map(BookingMapper::toDto)
                .collect(Collectors.toList());
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public List<BookingDto> getMyBookings(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return List.of();
        }
        String authName = authentication.getName();
        User currentUser = userRepository.findByEmailIgnoreCase(authName)
                .or(() -> userRepository.findByUsername(authName))
                .orElse(null);
        if (currentUser != null) {
            return bookingRepository.findAllByCustomer_Id(currentUser.getId()).stream()
                    .map(BookingMapper::toDto)
                    .collect(Collectors.toList());
        }
        return bookingRepository.findAllByCustomer_Username(authName).stream()
                .map(BookingMapper::toDto)
                .collect(Collectors.toList());
    }

    /**
     * API: Lấy danh sách nhiệm vụ thi công dành riêng cho thợ kỹ thuật đang đăng nhập
     * Đường dẫn: GET /api/bookings/technician
     * Quyền hạn: Tài khoản có role TECHNICIAN hoặc STAFF
     */
    @GetMapping("/technician")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public List<BookingDto> getTechnicianTasks(Authentication authentication) {
        String username = authentication.getName();
        // Gom nhóm các đơn mà thợ phụ trách chính toàn bộ công trình (LinkedHashSet loại bỏ trùng lặp)
        Set<Booking> result = new LinkedHashSet<>(bookingRepository.findAllByTechnician_Username(username));
        // Lấy thêm các đơn mà thợ được giao phụ trách từng dịch vụ thành phần lẻ (bỏ qua dịch vụ đã bị khách hủy)
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findByTechnician_Username(username);
        for (BookingServiceItem item : serviceItems) {
            if (item.getBooking() != null && !Boolean.TRUE.equals(item.getCancelled())) {
                result.add(item.getBooking());
            }
        }
        return result.stream()
                .filter(b -> {
                    // Nếu đơn đã hủy hoàn toàn -> không hiển thị trong việc cần làm của thợ
                    if (b.getStatus() == com.example.paintingservice.enums.BookingStatus.CANCELLED) {
                        return false;
                    }
                    // Nếu đơn có các hạng mục dịch vụ cụ thể
                    if (b.getBookingServices() != null && !b.getBookingServices().isEmpty()) {
                        // Thợ được gán vào ít nhất 1 dịch vụ CHƯA bị hủy
                        boolean hasActiveAssignedItem = b.getBookingServices().stream()
                                .filter(item -> !Boolean.TRUE.equals(item.getCancelled()))
                                .anyMatch(item -> (item.getTechnician() != null && item.getTechnician().getUsername() != null && item.getTechnician().getUsername().equalsIgnoreCase(username))
                                        || (item.getTechnician() == null && b.getTechnician() != null && b.getTechnician().getUsername() != null && b.getTechnician().getUsername().equalsIgnoreCase(username)));
                        return hasActiveAssignedItem;
                    }
                    // Đơn không có items riêng (legacy)
                    return b.getTechnician() != null && b.getTechnician().getUsername() != null
                            && b.getTechnician().getUsername().equalsIgnoreCase(username);
                })
                .map(BookingMapper::toDto)
                .collect(Collectors.toList());
    }

    /**
     * API: Lấy thông tin chi tiết một đơn đặt lịch theo ID
     * Đường dẫn: GET /api/bookings/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<BookingDto> getById(@PathVariable Long id) {
        return bookingService.findById(id)
                .map(BookingMapper::toDto)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * API: Tạo mới một đơn đặt lịch dịch vụ sơn sửa
     * Đường dẫn: POST /api/bookings
     * Quyền hạn: Người dùng đã đăng nhập
     */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BookingDto> create(@Valid @RequestBody BookingDto dto, Authentication authentication) {
        BookingDto created = bookingService.createBooking(dto, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * API: Cập nhật thông tin đơn đặt lịch (địa chỉ, ghi chú, trạng thái)
     * Đường dẫn: PUT /api/bookings/{id}
     * Quyền hạn: ADMIN hoặc chính người dùng sở hữu đơn
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or isAuthenticated()")
    public ResponseEntity<BookingDto> update(@PathVariable Long id,
            @Valid @RequestBody BookingDto dto,
            Authentication authentication) {
        BookingDto updated = bookingService.updateBooking(id, dto, authentication.getName());
        return ResponseEntity.ok(updated);
    }

    /**
     * API: Xóa đơn đặt lịch khỏi hệ thống
     * Đường dẫn: DELETE /api/bookings/{id}
     * Quyền hạn: Chỉ ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication authentication) {
        bookingService.deleteBooking(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    // ==================== PHÂN CÔNG GIÁM SÁT KHẢO SÁT ====================
    /**
     * API: Admin phân công nhân viên giám sát đến công trình khảo sát hiện trạng
     * Đường dẫn: POST /api/bookings/{id}/assign-supervisor
     */
    @PostMapping("/{id}/assign-supervisor")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> assignSupervisor(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        if (payload.get("supervisorId") == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thiếu supervisorId"));
        }
        Long supervisorId = Long.valueOf(payload.get("supervisorId").toString());
        BookingDto bookingDto = bookingService.assignSupervisor(id, supervisorId);
        return ResponseEntity.ok(Map.of(
                "message", "Phân công giám sát thành công",
                "booking", bookingDto));
    }

    // ==================== ADMIN GỬI BÁO GIÁ & LẬP HỢP ĐỒNG CHI TIẾT ====================
    /**
     * API: Sau khi khảo sát xong, Admin nhập khối lượng, đơn giá và gửi hợp đồng báo giá cho khách duyệt
     * Đường dẫn: POST /api/bookings/{id}/send-quote
     */
    @PostMapping("/{id}/send-quote")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> sendQuote(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(bookingService.sendQuote(id, payload));
    }

    // ==================== ADMIN XÁC NHẬN CỌC & KÝ HỢP ĐỒNG ====================
    /**
     * API: Admin xác nhận nhận tiền cọc (tiền mặt/chuyển khoản ngoài) và hoàn tất ký duyệt hợp đồng
     * Đường dẫn: POST /api/bookings/{id}/confirm-deposit
     */
    @PostMapping("/{id}/confirm-deposit")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> confirmDeposit(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        return ResponseEntity.ok(bookingService.confirmDeposit(id, payload));
    }

    // ==================== PHÂN CÔNG ĐỘI THỢ CHO TOÀN BỘ CÔNG TRÌNH ====================
    /**
     * API: Admin phân công đội thợ kỹ thuật phụ trách chính công trình (sau khi đã ký hợp đồng & nhận cọc)
     * Đường dẫn: POST /api/bookings/{id}/assign-team
     */
    @PostMapping("/{id}/assign-team")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> assignTeam(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        Object teamIdObj = payload.get("teamId") != null ? payload.get("teamId") : payload.get("technicianId");
        if (teamIdObj == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thiếu teamId hoặc technicianId"));
        }
        Long technicianId = Long.valueOf(teamIdObj.toString());
        return ResponseEntity.ok(bookingService.assignTeam(id, technicianId));
    }

    // ==================== PHÂN CÔNG ĐỘI THỢ CHO TỪNG HẠNG MỤC DỊCH VỤ ====================
    /**
     * API: Admin phân công đội thợ chuyên trách cho từng hạng mục riêng biệt (sơn bả, chống thấm, trần thạch cao,...)
     * Đường dẫn: POST /api/bookings/{id}/services/{serviceItemId}/assign-technician
     */
    @PostMapping("/{id}/services/{serviceItemId}/assign-technician")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> assignTechnicianToService(
            @PathVariable Long id,
            @PathVariable Long serviceItemId,
            @RequestBody Map<String, Object> payload) {
        Object techIdObj = payload.get("technicianId");
        if (techIdObj == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thiếu technicianId"));
        }
        Long technicianId = Long.valueOf(techIdObj.toString());
        BookingDto updated = bookingService.assignTechnicianToService(id, serviceItemId, technicianId);
        return ResponseEntity.ok(Map.of(
                "message", "Phân công đội thợ cho dịch vụ thành công",
                "booking", updated));
    }

    // ==================== CÁC API XỬ LÝ NHIỆM VỤ CỦA ĐỘI THỢ & GIÁM SÁT ====================
    /**
     * API: Thợ kỹ thuật đồng ý tiếp nhận công việc được Admin giao
     * Đường dẫn: POST /api/bookings/{id}/accept-job
     */
    @PostMapping("/{id}/accept-job")
    public ResponseEntity<BookingDto> acceptJob(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(bookingService.acceptJob(id, principal.getName()));
    }

    /**
     * API: Thợ kỹ thuật từ chối nhận việc (kèm lý do) để Admin điều phối người khác
     * Đường dẫn: POST /api/bookings/{id}/reject-job
     */
    @PostMapping("/{id}/reject-job")
    public ResponseEntity<BookingDto> rejectJob(
            @PathVariable Long id,
            @RequestBody(required = false) RejectJobDto dto,
            Principal principal) {
        String reason = dto != null ? dto.getReason() : null;
        return ResponseEntity.ok(bookingService.rejectJob(id, principal.getName(), reason));
    }

    /**
     * API: Giám sát từ chối lịch khảo sát (kèm lý do)
     * Đường dẫn: POST /api/bookings/{id}/reject-survey
     */
    @PostMapping("/{id}/reject-survey")
    @PreAuthorize("hasAnyRole('SURVEYOR', 'ADMIN')")
    public ResponseEntity<BookingDto> rejectSurveyJob(
            @PathVariable Long id,
            @RequestBody(required = false) RejectJobDto dto,
            Principal principal) {
        String reason = dto != null ? dto.getReason() : null;
        return ResponseEntity.ok(bookingService.rejectSurveyJob(id, principal.getName(), reason));
    }

    /**
     * API: Khách hàng từ chối phương án báo giá do Admin đề xuất
     * Đường dẫn: POST /api/bookings/{id}/reject-quote
     */
    @PostMapping("/{id}/reject-quote")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BookingDto> rejectQuote(
            @PathVariable Long id,
            @RequestBody(required = false) RejectJobDto dto,
            Principal principal) {
        String reason = dto != null ? dto.getReason() : null;
        return ResponseEntity.ok(bookingService.rejectQuote(id, principal.getName(), reason));
    }

    /**
     * API: Khách hàng hủy lịch hẹn khảo sát công trình
     * Đường dẫn: POST /api/bookings/{id}/cancel-survey
     */
    @PostMapping("/{id}/cancel-survey")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> cancelSurvey(
            @PathVariable Long id,
            @RequestBody(required = false) RejectJobDto dto,
            Principal principal) {
        String reason = dto != null ? dto.getReason() : null;
        try {
            return ResponseEntity.ok(bookingService.cancelSurvey(id, principal.getName(), reason));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    /**
     * API: Thợ kỹ thuật bấm bắt đầu thi công tại hiện trường (chuyển trạng thái sang IN_PROGRESS)
     * Đường dẫn: POST /api/bookings/{id}/start-job
     */
    @PostMapping("/{id}/start-job")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<BookingDto> startJob(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(bookingService.startJob(id, principal.getName()));
    }

    /**
     * API: Thợ kỹ thuật báo cáo hoàn thành toàn bộ công việc thi công
     * Đường dẫn: POST /api/bookings/{id}/complete-job
     */
    @PostMapping("/{id}/complete-job")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<BookingDto> completeJob(@PathVariable Long id, Principal principal) {
        return ResponseEntity.ok(bookingService.completeJob(id, principal.getName()));
    }

    /**
     * API: Thợ kỹ thuật báo cáo hoàn thành một hạng mục con cụ thể
     * Đường dẫn: POST /api/bookings/{id}/services/{serviceItemId}/complete-job
     */
    @PostMapping("/{id}/services/{serviceItemId}/complete-job")
    @PreAuthorize("hasAnyRole('TECHNICIAN', 'ADMIN')")
    public ResponseEntity<BookingDto> completeServiceItem(
            @PathVariable Long id,
            @PathVariable Long serviceItemId,
            @RequestBody(required = false) Map<String, String> body,
            Principal principal) {
        String note = (body != null) ? body.get("note") : null;
        return ResponseEntity.ok(bookingService.completeServiceItem(id, serviceItemId, principal.getName(), note));
    }

    /**
     * API: Giám sát công trình nghiệm thu & duyệt đạt yêu cầu cho hạng mục con
     * Đường dẫn: POST /api/bookings/{id}/services/{serviceItemId}/supervisor-accept
     */
    @PostMapping("/{id}/services/{serviceItemId}/supervisor-accept")
    @PreAuthorize("hasAnyRole('SURVEYOR', 'ADMIN')")
    public ResponseEntity<BookingDto> supervisorAcceptServiceItem(
            @PathVariable Long id,
            @PathVariable Long serviceItemId,
            @RequestBody(required = false) Map<String, String> body,
            Principal principal) {
        String note = (body != null) ? body.get("note") : null;
        return ResponseEntity
                .ok(bookingService.supervisorAcceptServiceItem(id, serviceItemId, principal.getName(), note));
    }

    /**
     * API: Khách hàng chính thức nghiệm thu & hài lòng với toàn bộ công trình (chuyển sang bước tất toán)
     * Đường dẫn: POST /api/bookings/{id}/customer-accept
     */
    @PostMapping("/{id}/customer-accept")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<BookingDto> customerAccept(
            @PathVariable Long id,
            Principal principal) {
        return ResponseEntity.ok(bookingService.customerAcceptBooking(id, principal.getName()));
    }

    /**
     * API: Khách hàng từ chối nghiệm thu một hạng mục và yêu cầu sửa chữa lại
     * Đường dẫn: POST /api/bookings/{id}/services/{serviceItemId}/reject
     */
    @PostMapping("/{id}/services/{serviceItemId}/reject")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BookingDto> rejectServiceItem(
            @PathVariable Long id,
            @PathVariable Long serviceItemId,
            Principal principal) {
        return ResponseEntity.ok(bookingService.customerRejectServiceItem(id, serviceItemId, principal.getName()));
    }
}
