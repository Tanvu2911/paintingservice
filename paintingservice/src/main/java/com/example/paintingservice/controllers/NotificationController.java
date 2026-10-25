package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.NotificationDto;
import com.example.paintingservice.mapper.NotificationMapper;
import com.example.paintingservice.service.NotificationService;
import com.example.paintingservice.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Controller quản lý hệ thống Thông báo (In-app Notifications)
 * - Lấy danh sách thông báo cá nhân của người dùng đăng nhập
 * - Đánh dấu đã đọc (một hoặc toàn bộ)
 * - Xóa thông báo cá nhân
 * - Quản trị thông báo hệ thống (CRUD dành cho Admin)
 */
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final UserRepository userRepository;

    /**
     * API: Lấy tất cả thông báo trong hệ thống
     * Đường dẫn: GET /api/notifications
     */
    @GetMapping
    public List<NotificationDto> getAll() {
        return notificationService.findAll().stream().map(NotificationMapper::toDto).collect(Collectors.toList());
    }

    /**
     * API: Lấy danh sách thông báo của tài khoản đang đăng nhập
     * Đường dẫn: GET /api/notifications/me
     * Sắp xếp: Mới nhất hiển thị lên đầu
     */
    @GetMapping("/me")
    public List<NotificationDto> getMyNotifications(Authentication auth) {
        Long userId = userRepository.findByUsername(auth.getName()).map(u -> u.getId()).orElse(null);
        if (userId == null) return List.of();
        return notificationService.findAll().stream()
                .filter(n -> n.getUser() != null && n.getUser().getId().equals(userId))
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt())) // Mới nhất lên đầu
                .map(NotificationMapper::toDto)
                .collect(Collectors.toList());
    }

    /**
     * API: Lấy thông tin chi tiết một thông báo theo ID
     * Đường dẫn: GET /api/notifications/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<NotificationDto> getById(@PathVariable Long id) {
        return notificationService.findById(id)
                .map(NotificationMapper::toDto)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * API: Đánh dấu tất cả thông báo của người dùng là đã đọc
     * Đường dẫn: PUT /api/notifications/me/read
     */
    @PutMapping("/me/read")
    public ResponseEntity<Void> markAllAsRead(Authentication auth) {
        Long userId = userRepository.findByUsername(auth.getName()).map(u -> u.getId()).orElse(null);
        if (userId != null) {
            notificationService.findAll().stream()
                    .filter(n -> n.getUser() != null && n.getUser().getId().equals(userId) && (n.getIsRead() == null || !n.getIsRead()))
                    .forEach(n -> {
                        n.setIsRead(true);
                        notificationService.save(n);
                    });
        }
        return ResponseEntity.ok().build();
    }

    /**
     * API: Đánh dấu một thông báo cụ thể là đã đọc
     * Đường dẫn: PUT /api/notifications/me/{id}/read
     */
    @PutMapping("/me/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id, Authentication auth) {
        Long userId = userRepository.findByUsername(auth.getName()).map(u -> u.getId()).orElse(null);
        if (userId != null) {
            notificationService.findById(id).ifPresent(n -> {
                if (n.getUser() != null && n.getUser().getId().equals(userId)) {
                    n.setIsRead(true);
                    notificationService.save(n);
                }
            });
        }
        return ResponseEntity.ok().build();
    }

    /**
     * API: Xóa toàn bộ thông báo của người dùng đang đăng nhập
     * Đường dẫn: DELETE /api/notifications/me
     */
    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteAllMyNotifications(Authentication auth) {
        Long userId = userRepository.findByUsername(auth.getName()).map(u -> u.getId()).orElse(null);
        if (userId != null) {
            notificationService.findAll().stream()
                    .filter(n -> n.getUser() != null && n.getUser().getId().equals(userId))
                    .forEach(n -> notificationService.deleteById(n.getId()));
        }
        return ResponseEntity.noContent().build();
    }

    /**
     * API: Xóa một thông báo cụ thể của người dùng
     * Đường dẫn: DELETE /api/notifications/me/{id}
     */
    @DeleteMapping("/me/{id}")
    public ResponseEntity<Void> deleteMyNotification(@PathVariable Long id, Authentication auth) {
        Long userId = userRepository.findByUsername(auth.getName()).map(u -> u.getId()).orElse(null);
        if (userId != null) {
            notificationService.findById(id).ifPresent(n -> {
                if (n.getUser() != null && n.getUser().getId().equals(userId)) {
                    notificationService.deleteById(id);
                }
            });
        }
        return ResponseEntity.noContent().build();
    }

    /**
     * API: Tạo mới một thông báo gửi tới người dùng
     * Đường dẫn: POST /api/notifications
     * Quyền hạn: ADMIN
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<NotificationDto> create(@Valid @RequestBody NotificationDto dto) {
        NotificationDto result = NotificationMapper.toDto(notificationService.save(NotificationMapper.toEntity(dto)));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * API: Cập nhật thông báo
     * Đường dẫn: PUT /api/notifications/{id}
     * Quyền hạn: ADMIN
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<NotificationDto> update(@PathVariable Long id, @Valid @RequestBody NotificationDto dto) {
        if (!notificationService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        dto.setId(id);
        NotificationDto result = NotificationMapper.toDto(notificationService.save(NotificationMapper.toEntity(dto)));
        return ResponseEntity.ok(result);
    }

    /**
     * API: Xóa thông báo khỏi hệ thống
     * Đường dẫn: DELETE /api/notifications/{id}
     * Quyền hạn: ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!notificationService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        notificationService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
