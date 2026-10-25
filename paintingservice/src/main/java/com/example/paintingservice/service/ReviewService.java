package com.example.paintingservice.service;

import com.example.paintingservice.dto.ReviewDto;
import com.example.paintingservice.entity.Review;

import java.util.List;
import java.util.Map;

/**
 * Interface định nghĩa các nghiệp vụ Đánh giá & Phản hồi chất lượng công trình
 */
public interface ReviewService extends BaseService<Review, Long> {

    /**
     * Khách hàng gửi đánh giá mới sau khi hoàn thành đơn
     */
    ReviewDto createCustomerReview(ReviewDto dto, String username);

    /**
     * Lấy đánh giá của một đơn hàng theo bookingId
     */
    ReviewDto getReviewByBookingId(Long bookingId);

    /**
     * Lấy danh sách các đánh giá dành cho một thợ thi công
     */
    List<ReviewDto> getReviewsByTechnicianId(Long technicianId);

    /**
     * Lấy danh sách các đánh giá của chính khách hàng đăng nhập
     */
    List<ReviewDto> getMyReviews(String username);

    /**
     * Lấy danh sách đánh giá của nhân viên (thợ/giám sát) đang đăng nhập
     */
    List<ReviewDto> getStaffReviews(String username);

    /**
     * Thống kê đánh giá toàn hệ thống (phục vụ biểu đồ Admin Dashboard)
     */
    Map<String, Object> getSystemReviewStats();

    /**
     * Thống kê số sao & số lượt đánh giá của một thợ thi công
     */
    Map<String, Object> getTechnicianRatingStats(Long technicianId);

    /**
     * Cập nhật nội dung đánh giá
     */
    ReviewDto updateCustomerReview(Long id, ReviewDto dto, String username);

    /**
     * Xóa đánh giá
     */
    void deleteCustomerReview(Long id, String username);
}

