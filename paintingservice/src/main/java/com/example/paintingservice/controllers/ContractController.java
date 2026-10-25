package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.ContractDto;
import com.example.paintingservice.mapper.ContractMapper;
import com.example.paintingservice.service.ContractService;
import jakarta.servlet.http.HttpServletRequest;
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
 * Controller quản lý Hợp đồng dịch vụ sơn sửa điện tử
 * - Lập hợp đồng mới, xem danh sách và chi tiết hợp đồng
 * - Thống kê hợp đồng hàng tháng
 * - Ký điện tử song phương (Khách hàng & Đại diện công ty)
 * - Xác nhận tiền đặt cọc (Deposit Confirmation)
 */
@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    /**
     * API: Lấy danh sách toàn bộ hợp đồng trong hệ thống
     * Đường dẫn: GET /api/contracts
     */
    @GetMapping
    public List<ContractDto> getAll() {
        return contractService.findAll().stream()
                .map(ContractMapper::toDto)
                .collect(Collectors.toList());
    }

    /**
     * API: Lấy chi tiết hợp đồng theo ID
     * Đường dẫn: GET /api/contracts/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ContractDto> getById(@PathVariable Long id) {
        return contractService.findById(id)
                .map(ContractMapper::toDto)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * API: Thống kê số lượng hợp đồng được ký theo từng tháng trong năm
     * Đường dẫn: GET /api/contracts/stats/monthly
     * Quyền hạn: ADMIN
     */
    @GetMapping("/stats/monthly")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Long> getMonthlyStats() {
        return contractService.getMonthlyStats();
    }

    /**
     * API: Tạo mới hợp đồng dịch vụ cho đơn đặt
     * Đường dẫn: POST /api/contracts
     * Quyền hạn: ADMIN
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ContractDto> create(@Valid @RequestBody ContractDto dto, HttpServletRequest request) {
        ContractDto result = contractService.createContract(dto, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * API: Cập nhật điều khoản hoặc thông tin hợp đồng
     * Đường dẫn: PUT /api/contracts/{id}
     * Quyền hạn: Người dùng đã đăng nhập
     */
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ContractDto> update(
            @PathVariable Long id,
            @Valid @RequestBody ContractDto dto,
            Authentication auth,
            HttpServletRequest request) {
        ContractDto result = contractService.updateContract(id, dto, auth, request);
        return ResponseEntity.ok(result);
    }

    /**
     * API: Thực hiện ký số điện tử trên hợp đồng (Khách hàng hoặc Admin)
     * Đường dẫn: POST /api/contracts/{id}/sign
     * Ghi nhận: Ảnh chữ ký Base64 tải lên Cloudinary, thời điểm ký và IP client
     */
    @PostMapping("/{id}/sign")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ContractDto> sign(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload,
            Authentication auth,
            HttpServletRequest request) {
        ContractDto result = contractService.signContract(id, payload, auth, request);
        return ResponseEntity.ok(result);
    }

    /**
     * API: Admin xác nhận nhận tiền cọc đợt 1 (30%) của hợp đồng
     * Đường dẫn: POST /api/contracts/{id}/confirm-deposit
     * Quyền hạn: ADMIN
     */
    @PostMapping("/{id}/confirm-deposit")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ContractDto> confirmDeposit(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        ContractDto result = contractService.confirmDeposit(id, payload);
        return ResponseEntity.ok(result);
    }

    /**
     * API: Xóa hợp đồng khỏi hệ thống
     * Đường dẫn: DELETE /api/contracts/{id}
     * Quyền hạn: ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!contractService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        contractService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}