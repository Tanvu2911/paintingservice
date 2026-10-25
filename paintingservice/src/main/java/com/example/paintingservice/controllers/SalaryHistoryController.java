package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.SalaryHistoryDto;
import com.example.paintingservice.mapper.SalaryHistoryMapper;
import com.example.paintingservice.service.SalaryHistoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Controller quản lý Lịch sử Lương & Tiền công nhân sự (Salary History)
 * - Ghi nhận các đợt thanh toán, quyết toán lương cho nhân viên, thợ thi công
 * - Theo dõi biến động thu nhập và lịch sử chi trả tài chính của công ty
 */
@RestController
@RequestMapping("/api/salary-histories")
@RequiredArgsConstructor
public class SalaryHistoryController {

    private final SalaryHistoryService salaryHistoryService;

    /**
     * API: Lấy danh sách toàn bộ lịch sử chi trả lương
     * Đường dẫn: GET /api/salary-histories
     */
    @GetMapping
    public List<SalaryHistoryDto> getAll() {
        return salaryHistoryService.findAll().stream().map(SalaryHistoryMapper::toDto).collect(Collectors.toList());
    }

    /**
     * API: Lấy chi tiết một bản ghi lịch sử lương theo ID
     * Đường dẫn: GET /api/salary-histories/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<SalaryHistoryDto> getById(@PathVariable Long id) {
        return salaryHistoryService.findById(id)
                .map(SalaryHistoryMapper::toDto)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * API: Tạo mới bản ghi quyết toán lương
     * Đường dẫn: POST /api/salary-histories
     * Quyền hạn: ADMIN
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SalaryHistoryDto> create(@Valid @RequestBody SalaryHistoryDto dto) {
        SalaryHistoryDto result = SalaryHistoryMapper.toDto(salaryHistoryService.save(SalaryHistoryMapper.toEntity(dto)));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * API: Cập nhật thông tin bản ghi lương
     * Đường dẫn: PUT /api/salary-histories/{id}
     * Quyền hạn: ADMIN
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SalaryHistoryDto> update(@PathVariable Long id, @Valid @RequestBody SalaryHistoryDto dto) {
        if (!salaryHistoryService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        dto.setId(id);
        SalaryHistoryDto result = SalaryHistoryMapper.toDto(salaryHistoryService.save(SalaryHistoryMapper.toEntity(dto)));
        return ResponseEntity.ok(result);
    }

    /**
     * API: Xóa bản ghi lịch sử lương
     * Đường dẫn: DELETE /api/salary-histories/{id}
     * Quyền hạn: ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!salaryHistoryService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        salaryHistoryService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
