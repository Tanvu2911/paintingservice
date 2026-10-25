package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.ServiceEntityDto;
import com.example.paintingservice.mapper.ServiceEntityMapper;
import com.example.paintingservice.service.ServiceEntityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Controller quản lý Danh mục Dịch vụ sơn sửa (Services Catalog)
 * - Cung cấp bảng giá niêm yết công khai (sơn trọn gói, sơn tường cũ, chống thấm, sơn trần, v.v.)
 * - Quản trị viên (Admin) quản lý thêm, sửa, xóa danh mục và giá thành dịch vụ
 */
@RestController
@RequestMapping("/api/services")
@RequiredArgsConstructor
public class ServiceEntityController {

    private final ServiceEntityService serviceEntityService;

    /**
     * API: Lấy danh sách toàn bộ gói dịch vụ công khai
     * Đường dẫn: GET /api/services
     */
    @GetMapping
    public List<ServiceEntityDto> getAll() {
        return serviceEntityService.findAll().stream().map(ServiceEntityMapper::toDto).collect(Collectors.toList());
    }

    /**
     * API: Lấy chi tiết gói dịch vụ theo ID
     * Đường dẫn: GET /api/services/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ServiceEntityDto> getById(@PathVariable Long id) {
        return serviceEntityService.findById(id)
                .map(ServiceEntityMapper::toDto)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * API: Thêm gói dịch vụ mới vào danh mục
     * Đường dẫn: POST /api/services
     * Quyền hạn: ADMIN
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ServiceEntityDto> create(@Valid @RequestBody ServiceEntityDto dto) {
        ServiceEntityDto result = ServiceEntityMapper.toDto(serviceEntityService.save(ServiceEntityMapper.toEntity(dto)));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * API: Cập nhật thông tin và đơn giá dịch vụ
     * Đường dẫn: PUT /api/services/{id}
     * Quyền hạn: ADMIN
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ServiceEntityDto> update(@PathVariable Long id, @Valid @RequestBody ServiceEntityDto dto) {
        if (!serviceEntityService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        dto.setId(id);
        ServiceEntityDto result = ServiceEntityMapper.toDto(serviceEntityService.save(ServiceEntityMapper.toEntity(dto)));
        return ResponseEntity.ok(result);
    }

    /**
     * API: Xóa dịch vụ khỏi hệ thống
     * Đường dẫn: DELETE /api/services/{id}
     * Quyền hạn: ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!serviceEntityService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        serviceEntityService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
