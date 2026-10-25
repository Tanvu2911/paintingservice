package com.example.paintingservice.controllers;

import com.example.paintingservice.dto.AuthRequest;
import com.example.paintingservice.dto.AuthResponse;
import com.example.paintingservice.dto.RegisterRequest;
import com.example.paintingservice.entity.Role;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.repository.RoleRepository;
import com.example.paintingservice.repository.UserRepository;
import com.example.paintingservice.utils.JWTUtil;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import com.example.paintingservice.repository.StaffProfileRepository;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JWTUtil jwtUtil;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
            AuthenticationManager authenticationManager,
            JWTUtil jwtUtil,
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            StaffProfileRepository staffProfileRepository) {

        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {
        try {
            String loginInput = req != null && req.getEmail() != null && !req.getEmail().isBlank()
                    ? req.getEmail().trim()
                    : (req != null && req.getUsername() != null ? req.getUsername().trim() : "");

            if (loginInput.isBlank() || req == null || req.getPassword() == null || req.getPassword().isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Vui lòng nhập tài khoản/email và mật khẩu."));
            }

            // Hỗ trợ đăng nhập linh hoạt bằng Email hoặc Tên tài khoản
            User user = userRepository.findByEmailIgnoreCase(loginInput)
                    .or(() -> userRepository.findByUsername(loginInput))
                    .orElseThrow(() -> new org.springframework.security.authentication.BadCredentialsException(
                            "Tài khoản/Email hoặc mật khẩu không chính xác."));

            String inputPassword = req.getPassword().trim();

            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            user.getUsername(),
                            inputPassword));

            String token = jwtUtil.generateToken(user.getUsername());
            String refreshToken = jwtUtil.generateRefreshToken(user.getUsername());

            AuthResponse res = new AuthResponse(token, refreshToken);
            res.setUsername(user.getUsername());
            res.setEmail(user.getEmail());
            String userRole = user.getRole() != null ? user.getRole().getName() : "ROLE_CUSTOMER";
            res.setRole(userRole);

            return ResponseEntity.ok(res);
        } catch (org.springframework.security.authentication.DisabledException e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Tài khoản của bạn đã bị vô hiệu hóa hoặc chưa được kích hoạt."));
        } catch (org.springframework.security.authentication.LockedException e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."));
        } catch (org.springframework.security.authentication.BadCredentialsException e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Email hoặc mật khẩu không chính xác."));
        } catch (Exception e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Đăng nhập không thành công: " + e.getMessage()));
        }
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<?> refreshToken(@RequestBody Map<String, String> body) {
        String refreshToken = body != null ? body.get("refreshToken") : null;
        if (refreshToken == null || refreshToken.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thiếu refreshToken."));
        }

        if (!jwtUtil.validateRefreshToken(refreshToken)) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Refresh token không hợp lệ hoặc đã hết hạn."));
        }

        String username = jwtUtil.getUsernameFromJWT(refreshToken);
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null || user.getStatus() != com.example.paintingservice.enums.UserStatus.ACTIVE) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Tài khoản không tồn tại hoặc đã bị vô hiệu hóa."));
        }

        // Thu hồi refresh token cũ và cấp cặp token mới (Token Rotation)
        jwtUtil.invalidateToken(refreshToken);

        String newAccessToken = jwtUtil.generateToken(username);
        String newRefreshToken = jwtUtil.generateRefreshToken(username);

        String userRole = user.getRole() != null ? user.getRole().getName() : "ROLE_CUSTOMER";

        AuthResponse res = new AuthResponse(newAccessToken, newRefreshToken);
        res.setUsername(user.getUsername());
        res.setEmail(user.getEmail());
        res.setRole(userRole);

        return ResponseEntity.ok(res);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, String> body) {

        // 1. Thu hồi Access Token
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            jwtUtil.invalidateToken(token);
        }

        // 2. Thu hồi Refresh Token nếu có
        if (body != null && body.containsKey("refreshToken")) {
            String refreshToken = body.get("refreshToken");
            jwtUtil.invalidateToken(refreshToken);
        }

        return ResponseEntity.ok(Map.of("message", "Đăng xuất và thu hồi phiên thành công"));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        if (req == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thông tin đăng ký không hợp lệ."));
        }

        String username = req.getUsername() != null ? req.getUsername().trim() : "";
        String email = req.getEmail() != null ? req.getEmail().trim() : "";
        String password = req.getPassword() != null ? req.getPassword().trim() : "";
        String phone = req.getEffectivePhoneNumber();

        if (username.isBlank() || email.isBlank() || password.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Vui lòng điền đầy đủ tên đăng nhập, email và mật khẩu."));
        }

        // 1. Bắt buộc nhập số điện thoại
        if (phone == null || phone.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Số điện thoại là bắt buộc. Vui lòng nhập số điện thoại."));
        }

        // 2. Validate định dạng số điện thoại Việt Nam (10 chữ số, bắt đầu bằng 0 hoặc
        // +84)
        if (!phone.matches("^(0|\\+84)[35789][0-9]{8}$") && !phone.matches("^0[0-9]{9}$")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Số điện thoại không đúng định dạng (ví dụ: 0912345678)."));
        }

        // 3. Kiểm tra email hợp lệ
        if (!email.contains("@") || !email.contains(".")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Địa chỉ email không đúng định dạng."));
        }

        // 4. Kiểm tra trùng lặp
        if (userRepository.existsByUsername(username)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Tên đăng nhập này đã được sử dụng."));
        }

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Địa chỉ email này đã được sử dụng."));
        }

        if (userRepository.existsByPhoneNumber(phone)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Số điện thoại này đã được sử dụng bởi tài khoản khác."));
        }

        // Mặc định đăng ký là Khách hàng
        Role role = roleRepository.findByName("ROLE_CUSTOMER").orElseGet(() -> {
            Role r = new Role();
            r.setName("ROLE_CUSTOMER");
            return roleRepository.save(r);
        });

        User u = User.builder()
                .username(username)
                .password(passwordEncoder.encode(password))
                .email(email)
                .phoneNumber(phone)
                .role(role)
                .build();

        userRepository.save(u);
        return ResponseEntity.ok(Map.of("message", "Đăng ký tài khoản thành công!"));
    }
}
