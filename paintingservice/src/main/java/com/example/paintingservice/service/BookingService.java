package com.example.paintingservice.service;

import java.util.List;
import java.util.Map;

import com.example.paintingservice.dto.BookingDto;
import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.User;

/**
 * Interface chính quản lý toàn bộ vòng đời đơn đặt lịch thi công sơn sửa (Booking Lifecycle)
 * - Tiếp nhận đơn, khảo sát hiện trạng, điều phối giám sát viên
 * - Báo giá, lập hợp đồng, đặt cọc 30%
 * - Phân công đội thợ thi công (tự động hoặc thủ công)
 * - Theo dõi thi công, nghiệm thu từng hạng mục và toàn bộ công trình
 */
public interface BookingService extends BaseService<Booking, Long> {

    /**
     * Khách hàng đặt lịch dịch vụ mới
     */
    BookingDto createBooking(BookingDto dto, String currentUsername);

    /**
     * Cập nhật thông tin đơn hàng
     */
    BookingDto updateBooking(Long id, BookingDto dto, String currentUsername);

    /**
     * Xóa đơn hàng
     */
    void deleteBooking(Long id, String currentUsername);

    /**
     * Admin phân công nhân viên giám sát đến công trình khảo sát hiện trạng
     */
    BookingDto assignSupervisor(Long bookingId, Long supervisorUserId);

    /**
     * Tìm danh sách đơn khảo sát theo ID người khảo sát
     */
    List<Booking> findAllBySurveyor_Id(Long surveyorId);

    /**
     * Lấy danh sách nhiệm vụ khảo sát dành cho nhân viên
     */
    List<Booking> findSurveyJobsForStaff(Long staffId);

    /**
     * Lấy toàn bộ đơn hàng sắp xếp theo ID giảm dần (mới nhất trước)
     */
    List<Booking> findAllOrderByIdDesc();

    /**
     * Admin hoàn tất khảo sát, nhập khối lượng và gửi báo giá kèm hợp đồng cho khách
     */
    Map<String, Object> sendQuote(Long id, Map<String, Object> payload);

    /**
     * Admin xác nhận tiền đặt cọc và ký duyệt hợp đồng
     */
    Map<String, Object> confirmDeposit(Long id, Map<String, String> payload);

    /**
     * Thuật toán phân công đội thợ tối ưu tự động dựa trên vị trí, tay nghề và tải công việc
     */
    User autoAssignTechnician(Booking booking);

    /**
     * Xử lý tự động phân công thợ ngay sau khi khách hàng nộp cọc thành công
     */
    User handleWorkerAutoAssignmentAfterDeposit(Booking booking);

    /**
     * Admin phân công đội thợ phụ trách chính công trình thủ công
     */
    Map<String, Object> assignTeam(Long id, Long technicianId);

    /**
     * Thợ kỹ thuật tiếp nhận công việc được giao
     */
    BookingDto acceptJob(Long bookingId, String username);

    /**
     * Thợ kỹ thuật từ chối nhận việc kèm lý do
     */
    BookingDto rejectJob(Long bookingId, String username, String reason);

    /**
     * Giám sát từ chối lịch khảo sát kèm lý do
     */
    BookingDto rejectSurveyJob(Long bookingId, String username, String reason);

    /**
     * Khách hàng từ chối phương án báo giá
     */
    BookingDto rejectQuote(Long bookingId, String username, String reason);

    /**
     * Khách hàng hủy lịch hẹn khảo sát
     */
    BookingDto cancelSurvey(Long bookingId, String username, String reason);

    /**
     * Thợ kỹ thuật bấm bắt đầu thi công tại hiện trường
     */
    BookingDto startJob(Long id, String username);

    /**
     * Thợ kỹ thuật báo cáo hoàn thành toàn bộ công việc
     */
    BookingDto completeJob(Long id, String username);

    /**
     * Phân công đội thợ cho từng hạng mục dịch vụ cụ thể
     */
    BookingDto assignTechnicianToService(Long bookingId, Long serviceItemId, Long technicianId);

    /**
     * Phân công đội thợ cho từng hạng mục dịch vụ cụ thể (alias cho assignTechnicianToService)
     */
    BookingDto assignTechnician(Long bookingId, Long serviceItemId, Long technicianId);

    /**
     * Thợ báo cáo hoàn thành một hạng mục con
     */
    BookingDto completeServiceItem(Long bookingId, Long serviceItemId, String username, String note);

    /**
     * Giám sát nghiệm thu đạt yêu cầu cho một hạng mục con
     */
    BookingDto supervisorAcceptServiceItem(Long bookingId, Long serviceItemId, String username, String note);

    /**
     * Khách hàng chính thức nghiệm thu toàn bộ công trình
     */
    BookingDto customerAcceptBooking(Long bookingId, String username);

    /**
     * Khách hàng từ chối nghiệm thu một hạng mục (yêu cầu sửa lại)
     */
    BookingDto customerRejectServiceItem(Long bookingId, Long serviceItemId, String username);
}
