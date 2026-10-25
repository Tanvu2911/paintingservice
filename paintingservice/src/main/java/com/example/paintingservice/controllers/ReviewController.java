package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.ReviewDto;
import com.example.paintingservice.mapper.ReviewMapper;
import com.example.paintingservice.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Controller quản lý Đánh giá & Phản hồi chất lượng dịch vụ (Reviews & Ratings)
 * - Khách hàng chấm điểm số sao (1-5 sao) và để lại nhận xét sau khi công trình hoàn thành
 * - Thống kê điểm uy tín của thợ thi công
 * - Thống kê chất lượng dịch vụ toàn hệ thống (Dashboard Admin)
 */
@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    /**
     * API: Khách hàng gửi đánh giá & góp ý sau khi nghiệm thu hoàn tất đơn hàng
     * Đường dẫn: POST /api/reviews
     * Quyền hạn: Người dùng đã đăng nhập
     */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReviewDto> createReview(
            @Valid @RequestBody ReviewDto dto,
            Authentication authentication) {
        ReviewDto result = reviewService.createCustomerReview(dto, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * API: Lấy thông tin đánh giá của một đơn hàng cụ thể
     * Đường dẫn: GET /api/reviews/booking/{bookingId}
     */
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<ReviewDto> getReviewByBookingId(@PathVariable Long bookingId) {
        ReviewDto review = reviewService.getReviewByBookingId(bookingId);
        if (review == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(review);
    }

    /**
     * API: Lấy danh sách đánh giá của một thợ thi công cụ thể
     * Đường dẫn: GET /api/reviews/technician/{technicianId}
     */
    @GetMapping("/technician/{technicianId}")
    public ResponseEntity<List<ReviewDto>> getReviewsByTechnician(@PathVariable Long technicianId) {
        return ResponseEntity.ok(reviewService.getReviewsByTechnicianId(technicianId));
    }

    /**
     * API: Thống kê số sao trung bình & tổng số lượt đánh giá của một thợ
     * Đường dẫn: GET /api/reviews/technician/{technicianId}/stats
     */
    @GetMapping("/technician/{technicianId}/stats")
    public ResponseEntity<Map<String, Object>> getTechnicianStats(@PathVariable Long technicianId) {
        return ResponseEntity.ok(reviewService.getTechnicianRatingStats(technicianId));
    }

    /**
     * API: Khách hàng xem danh sách các đánh giá do chính mình viết
     * Đường dẫn: GET /api/reviews/me
     * Quyền hạn: Người dùng đã đăng nhập
     */
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ReviewDto>> getMyReviews(Authentication authentication) {
        return ResponseEntity.ok(reviewService.getMyReviews(authentication.getName()));
    }

    /**
     * API: Nhân viên (Thợ thi công / Giám sát) xem các đánh giá khách hàng dành cho công trình của mình
     * Đường dẫn: GET /api/reviews/staff/me
     * Quyền hạn: Nhân viên đã đăng nhập
     */
    @GetMapping("/staff/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ReviewDto>> getMyStaffReviews(Authentication authentication) {
        return ResponseEntity.ok(reviewService.getStaffReviews(authentication.getName()));
    }

    /**
     * API: Thống kê đánh giá tổng thể toàn hệ thống (phục vụ biểu đồ Admin Dashboard)
     * Đường dẫn: GET /api/reviews/stats
     */
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getSystemStats() {
        return ResponseEntity.ok(reviewService.getSystemReviewStats());
    }

    /**
     * API: Lấy tất cả đánh giá công khai trong hệ thống
     * Đường dẫn: GET /api/reviews
     */
    @GetMapping
    public List<ReviewDto> getAll() {
        return reviewService.findAll().stream().map(ReviewMapper::toDto).collect(Collectors.toList());
    }

    /**
     * API: Lấy chi tiết đánh giá theo ID
     * Đường dẫn: GET /api/reviews/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ReviewDto> getById(@PathVariable Long id) {
        return reviewService.findById(id)
                .map(ReviewMapper::toDto)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * API: Chỉnh sửa nội dung đánh giá (Khách hàng tạo đơn hoặc Admin)
     * Đường dẫn: PUT /api/reviews/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReviewDto> update(
            @PathVariable Long id,
            @RequestBody ReviewDto dto,
            Authentication authentication) {
        ReviewDto result = reviewService.updateCustomerReview(id, dto, authentication.getName());
        return ResponseEntity.ok(result);
    }

    /**
     * API: Xóa đánh giá (Khách hàng tạo đơn hoặc Admin)
     * Đường dẫn: DELETE /api/reviews/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            Authentication authentication) {
        reviewService.deleteCustomerReview(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}

