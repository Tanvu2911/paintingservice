package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.UserDto;
import com.example.paintingservice.entity.Role;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.enums.UserStatus;
import com.example.paintingservice.mapper.UserMapper;
import com.example.paintingservice.service.UserService;
import com.example.paintingservice.repository.UserRepository;
import com.example.paintingservice.repository.RoleRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Controller quản lý Tài khoản Người dùng (Users Management)
 * - Quản trị viên (Admin) xem danh sách, lọc theo role, khóa/mở khóa tài khoản
 * - Lấy thông tin cá nhân của người dùng đăng nhập (/me)
 * - Cập nhật thông tin hồ sơ và mật khẩu (phân quyền nghiêm ngặt giữa Admin và chính chủ)
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * API: Lấy danh sách toàn bộ người dùng, hỗ trợ lọc theo Role
     * Đường dẫn: GET /api/users?role=ROLE_TECHNICIAN
     * Quyền hạn: ADMIN
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDto> getAll(@RequestParam(required = false) String role) {
        List<User> users = userService.findAll();

        if (role != null && !role.trim().isEmpty()) {
            return users.stream()
                    .filter(u -> u.getRole() != null && role.equalsIgnoreCase(u.getRole().getName()))
                    .map(UserMapper::toDto)
                    .collect(Collectors.toList());
        }
        return users.stream().map(UserMapper::toDto).collect(Collectors.toList());
    }

    /**
     * API: Lấy danh sách tài khoản thuộc vai trò thợ kỹ thuật (ROLE_TECHNICIAN)
     * Đường dẫn: GET /api/users/technicians
     */
    @GetMapping("/technicians")
    public List<UserDto> getTechnicians() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && "ROLE_TECHNICIAN".equals(u.getRole().getName()))
                .map(UserMapper::toDto)
                .collect(Collectors.toList());
    }

    /**
     * API: Bật/Tắt trạng thái tài khoản (ACTIVE <-> INACTIVE / LOCKED)
     * Đường dẫn: PUT /api/users/{id}/status
     * Quyền hạn: ADMIN
     */
    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> toggleStatus(@PathVariable Long id, @RequestBody Map<String, String> statusRequest) {
        String statusStr = statusRequest.get("status");
        if (statusStr == null) {
            return ResponseEntity.badRequest().build();
        }

        Optional<User> userOptional = userRepository.findById(id);
        if (userOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        try {
            User user = userOptional.get();
            UserStatus newStatus = UserStatus.valueOf(statusStr.toUpperCase());
            user.setStatus(newStatus);
            userRepository.save(user);
            return ResponseEntity.ok().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * API: Lấy chi tiết thông tin một người dùng theo ID
     * Đường dẫn: GET /api/users/{id}
     * Quyền hạn: ADMIN
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserDto> getById(@PathVariable Long id) {
        Optional<User> userOptional = userService.findById(id);
        if (userOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User user = userOptional.get();

        UserDto dto = UserMapper.toDto(user);
        return ResponseEntity.ok(dto);
    }

    /**
     * API: Lấy thông tin hồ sơ của chính người dùng đang đăng nhập
     * Đường dẫn: GET /api/users/me
     */
    @GetMapping("/me")
    public ResponseEntity<UserDto> getMe(org.springframework.security.core.Authentication authentication) {
        String username = authentication.getName();
        Optional<User> userOptional = userRepository.findByUsername(username);
        if (userOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User user = userOptional.get();
        UserDto dto = UserMapper.toDto(user);
        return ResponseEntity.ok(dto);
    }

    /**
     * API: Admin tạo mới một tài khoản người dùng trực tiếp trên trang quản trị
     * Đường dẫn: POST /api/users
     * Quyền hạn: ADMIN
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserDto> create(@Valid @RequestBody UserDto dto) {
        User userEntity = UserMapper.toEntity(dto);

        // Tiến hành mã hóa mật khẩu trước khi lưu vào DB
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            userEntity.setPassword(passwordEncoder.encode(dto.getPassword()));
        }

        // Tự động tìm hoặc gán Role hợp lệ (mặc định ROLE_CUSTOMER nếu chưa có)
        if (dto.getRoleId() != null) {
            roleRepository.findById(dto.getRoleId()).ifPresent(userEntity::setRole);
        } else if (dto.getRole() != null && !dto.getRole().isBlank()) {
            roleRepository.findByName(dto.getRole().trim()).ifPresent(userEntity::setRole);
        }

        if (userEntity.getRole() == null || userEntity.getRole().getId() == null) {
            Role customerRole = roleRepository.findByName("ROLE_CUSTOMER").orElseGet(() -> {
                Role r = new Role();
                r.setName("ROLE_CUSTOMER");
                return roleRepository.save(r);
            });
            userEntity.setRole(customerRole);
        }

        UserDto result = UserMapper.toDto(userService.save(userEntity));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * API: Cập nhật thông tin người dùng
     * Đường dẫn: PUT /api/users/{id}
     * Quyền hạn: ADMIN hoặc chính chủ tài khoản
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('STAFF') or hasRole('SUPERVISOR') or hasRole('TECHNICIAN') or hasRole('CUSTOMER')")
    public ResponseEntity<UserDto> update(@PathVariable Long id, @Valid @RequestBody UserDto dto,
            org.springframework.security.core.Authentication authentication) {
        Optional<User> userOptional = userRepository.findById(id);
        if (userOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        User existingUser = userOptional.get();

        // Kiểm tra bảo mật: Chỉ Admin hoặc chính chủ tài khoản mới được quyền sửa
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !existingUser.getUsername().equals(authentication.getName())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Cập nhật thông tin hồ sơ
        if (dto.getEmail() != null)
            existingUser.setEmail(dto.getEmail());
        if (dto.getPhoneNumber() != null)
            existingUser.setPhoneNumber(dto.getPhoneNumber());
        if (dto.getAddress() != null)
            existingUser.setAddress(dto.getAddress());

        // Nếu người dùng nhập mật khẩu mới thì băm và lưu đè, nếu để trống thì giữ nguyên mật khẩu cũ
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            existingUser.setPassword(passwordEncoder.encode(dto.getPassword()));
        }

        // Chỉ Admin mới có quyền đổi trạng thái kích hoạt hoặc vai trò
        if (isAdmin && dto.getStatus() != null) {
            existingUser.setStatus(dto.getStatus());
        }

        User saved = userRepository.save(existingUser);
        return ResponseEntity.ok(UserMapper.toDto(saved));
    }

    /**
     * API: Xóa tài khoản người dùng
     * Đường dẫn: DELETE /api/users/{id}
     * Quyền hạn: ADMIN
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!userService.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        userService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}