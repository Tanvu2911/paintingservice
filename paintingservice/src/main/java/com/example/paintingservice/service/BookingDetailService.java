package com.example.paintingservice.service;

import com.example.paintingservice.dto.BookingDetailDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Interface định nghĩa các nghiệp vụ Chi tiết kỹ thuật & Khảo sát công trình
 */
public interface BookingDetailService {

    /**
     * Tạo mới chi tiết công trình
     */
    BookingDetailDto create(BookingDetailDto request, String username);

    /**
     * Lấy chi tiết công trình theo ID
     */
    BookingDetailDto getById(Long id, String username);

    /**
     * Lấy danh sách chi tiết công trình theo bookingId
     */
    List<BookingDetailDto> getByBookingId(Long bookingId, String username);

    /**
     * Cập nhật thông tin chi tiết kỹ thuật
     */
    BookingDetailDto update(Long id, BookingDetailDto request, String username);

    /**
     * Xóa bản ghi chi tiết công trình
     */
    void delete(Long id);

    /**
     * Giám sát viên cập nhật biên bản khảo sát, khối lượng thực tế và upload hình ảnh hiện trạng
     */
    BookingDetailDto updateSurvey(Long id, BookingDetailDto request, List<MultipartFile> files, String actualAreas, Double actualArea, String username);

    default BookingDetailDto updateSurvey(Long id, BookingDetailDto request, List<MultipartFile> files, String username) {
        return updateSurvey(id, request, files, null, null, username);
    }

    /**
     * Báo cáo phát sinh thiếu vật tư tại hiện trường
     */
    BookingDetailDto reportMaterialShortage(Long id, String materialShortage, String username);

    /**
     * Giám sát nghiệm thu kỹ thuật
     */
    BookingDetailDto supervisorAccept(Long id, String username);

    /**
     * Khách hàng xác nhận nghiệm thu dịch vụ
     */
    BookingDetailDto customerAccept(Long id, String username);
}
