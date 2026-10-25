package com.example.paintingservice.service;

import com.example.paintingservice.dto.DailyReportDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Interface định nghĩa các nghiệp vụ Báo cáo tiến độ thi công hàng ngày
 */
public interface DailyReportService {

    /**
     * Tạo bản ghi báo cáo tiến độ công việc hàng ngày
     */
    DailyReportDto createReport(
            Long bookingId,
            DailyReportDto request,
            String username
    );

    /**
     * Lấy danh sách toàn bộ báo cáo tiến độ theo đơn đặt lịch
     */
    List<DailyReportDto> getReportsByBookingId(Long bookingId);

    /**
     * Tải lên các hình ảnh tiến độ thi công thực tế tại công trình
     */
    DailyReportDto uploadProgressImages(
            Long bookingId,
            List<MultipartFile> files,
            String note,
            String username
    );
}