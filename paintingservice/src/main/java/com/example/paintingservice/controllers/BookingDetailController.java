package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.BookingDetailDto;
import com.example.paintingservice.service.BookingDetailService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.util.List;

/**
 * Controller quản lý Chi tiết kỹ thuật & Khảo sát công trình (Booking Details)
 * - Cập nhật biên bản khảo sát hiện trạng (Survey Note, Material Note, ảnh chụp công trình)
 * - Báo cáo thiếu hụt vật tư / vật liệu phát sinh tại hiện trường (Material Shortage)
 * - Giám sát nghiệm thu kỹ thuật và Khách hàng nghiệm thu dịch vụ
 */
@RestController
@RequestMapping("/api/booking-details")
@RequiredArgsConstructor
public class BookingDetailController {

    private final BookingDetailService bookingDetailService;

    /**
     * API: Tạo mới chi tiết công trình cho đơn đặt
     * Đường dẫn: POST /api/booking-details
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('SURVEYOR', 'ADMIN')")
    public ResponseEntity<BookingDetailDto> create(@RequestBody BookingDetailDto request, Principal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingDetailService.create(request, principal.getName()));
    }

    /**
     * API: Lấy chi tiết kỹ thuật theo ID
     * Đường dẫn: GET /api/booking-details/{id}
     */
    @GetMapping("/{id}")
    public BookingDetailDto getById(@PathVariable Long id, Principal principal) {
        return bookingDetailService.getById(id, principal.getName());
    }

    /**
     * API: Lấy toàn bộ chi tiết kỹ thuật gắn liền với một đơn đặt
     * Đường dẫn: GET /api/booking-details/booking/{bookingId}
     */
    @GetMapping("/booking/{bookingId}")
    public List<BookingDetailDto> getByBookingId(@PathVariable Long bookingId, Principal principal) {
        return bookingDetailService.getByBookingId(bookingId, principal.getName());
    }

    /**
     * API: Cập nhật thông tin chi tiết kỹ thuật công trình
     * Đường dẫn: PUT /api/booking-details/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SURVEYOR', 'ADMIN')")
    public BookingDetailDto update(@PathVariable Long id, @RequestBody BookingDetailDto request, Principal principal) {
        return bookingDetailService.update(id, request, principal.getName());
    }

    /**
     * API: Xóa bản ghi chi tiết công trình
     * Đường dẫn: DELETE /api/booking-details/{id}
     * Quyền hạn: ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        bookingDetailService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * API: Nhân viên giám sát / Kỹ thuật cập nhật biên bản khảo sát hiện trường, khối lượng thực tế và upload ảnh chụp hiện trạng
     * Đường dẫn: PUT /api/booking-details/{id}/survey hoặc PUT /api/booking-details/booking/{id}/survey
     * Định dạng: multipart/form-data
     */
    @PutMapping(value = {"/{id}/survey", "/booking/{id}/survey"}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SURVEYOR', 'ADMIN')")
    public BookingDetailDto updateSurvey(@PathVariable Long id,
            @RequestParam(required = false) String surveyNote,
            @RequestParam(required = false) String materialNote,
            @RequestParam(required = false) Double actualArea,
            @RequestParam(required = false) String actualAreas,
            @RequestParam(required = false) String surveyMaterialsJson,
            @RequestParam(required = false) Double baseMaterialCost,
            @RequestParam(required = false) List<MultipartFile> files,
            Principal principal) {
        return bookingDetailService.updateSurvey(id, BookingDetailDto.builder()
                .surveyNote(surveyNote)
                .materialNote(materialNote)
                .actualArea(actualArea)
                .actualAreas(actualAreas)
                .surveyMaterialsJson(surveyMaterialsJson)
                .baseMaterialCost(baseMaterialCost)
                .build(), files, actualAreas, actualArea, principal.getName());
    }

    /**
     * API: Thợ thi công hoặc Giám sát báo cáo thiếu hụt vật tư tại công trình
     * Đường dẫn: PUT /api/booking-details/{id}/material-shortage
     */
    @PutMapping("/{id}/material-shortage")
    @PreAuthorize("hasAnyRole('SURVEYOR', 'TECHNICIAN')")
    public BookingDetailDto reportMaterialShortage(@PathVariable Long id,
            @RequestBody BookingDetailDto request,
            Principal principal) {
        return bookingDetailService.reportMaterialShortage(id, request.getMaterialShortage(), principal.getName());
    }

    /**
     * API: Giám sát nghiệm thu kỹ thuật công trình
     * Đường dẫn: POST /api/booking-details/{id}/supervisor-accept
     */
    @PostMapping("/{id}/supervisor-accept")
    @PreAuthorize("hasAnyRole('SURVEYOR', 'ADMIN')")
    public BookingDetailDto supervisorAccept(@PathVariable Long id, Principal principal) {
        return bookingDetailService.supervisorAccept(id, principal.getName());
    }

    /**
     * API: Khách hàng xác nhận nghiệm thu dịch vụ
     * Đường dẫn: POST /api/booking-details/{id}/customer-accept
     */
    @PostMapping("/{id}/customer-accept")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public BookingDetailDto customerAccept(@PathVariable Long id, Principal principal) {
        return bookingDetailService.customerAccept(id, principal.getName());
    }
}
