package com.example.paintingservice.config;

import com.example.paintingservice.entity.Role;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.enums.UserStatus;
import com.example.paintingservice.repository.RoleRepository;
import com.example.paintingservice.repository.UserRepository;
import com.example.paintingservice.security.JwtRequestFilter;
import com.example.paintingservice.service.AppUserDetailsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletResponse;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Cấu hình bảo mật hệ thống toàn diện với Spring Security 6 & JWT
 * - Quản lý phân quyền endpoint (Authorize HTTP Requests)
 * - Tắt CSRF (vì kiến trúc RESTful Stateless với JWT)
 * - Cấu hình CORS cho phép Frontend truy cập
 * - Khởi tạo tự động dữ liệu ban đầu (Role mặc định & Admin tài khoản gốc)
 */
@Configuration
@EnableMethodSecurity // Cho phép sử dụng @PreAuthorize("hasRole(...)") tại các Controller
@RequiredArgsConstructor
@Slf4j
public class SecurityConfig {

    private final AppUserDetailsService userDetailsService;
    private final JwtRequestFilter jwtRequestFilter;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;

    // Danh sách domain Frontend được phép gọi API (CORS)
    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000}")
    private String allowedOriginsStr;

    // Cấu hình tài khoản Quản trị viên (Admin) mặc định hệ thống
    @Value("${app.default-admin.username:admin}")
    private String defaultAdminUsername;

    @Value("${app.default-admin.password:123456}")
    private String defaultAdminPassword;

    @Value("${app.default-admin.email:admin@suachua247.com}")
    private String defaultAdminEmail;

    @Value("${app.default-admin.phone:0987654321}")
    private String defaultAdminPhone;

    @Value("${app.default-admin.address:Hà Nội}")
    private String defaultAdminAddress;

    /**
     * Chuỗi bộ lọc bảo mật chính (Security Filter Chain)
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) {
        httpSecurity.cors(Customizer.withDefaults()) // Áp dụng cấu hình CORS từ corsConfigurationSource()
                .csrf(AbstractHttpConfigurer::disable) // Tắt CSRF vì sử dụng JWT token (Stateless API)
                .authorizeHttpRequests(auth -> auth
                        // 1. Các endpoint công khai (Public) không yêu cầu đăng nhập:
                        .requestMatchers(
                                "/api/login",
                                "/api/register",
                                "/api/refresh-token",
                                "/error",
                                "/api/payments/vnpay/**") // Endpoint IPN & return URL của VNPay
                        .permitAll()
                        // Cho phép xem danh sách dịch vụ, đánh giá, danh sách nhân viên và bảng màu sơn công khai
                        .requestMatchers(HttpMethod.GET, "/api/services", "/api/services/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/reviews", "/api/reviews/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/staff", "/api/staff/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/paint-catalogs", "/api/paint-catalogs/**").permitAll()
                        // 2. Tất cả các request còn lại bắt buộc phải xác thực (Authenticated)
                        .anyRequest().authenticated())
                // Xử lý khi xác thực thất bại (401 Unauthorized) trả về JSON chuẩn
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write(
                                    "{\"status\":401,\"message\":\"Phiên đăng nhập đã hết hạn hoặc không hợp lệ.\"}");
                        }))
                // Chế độ quản lý Session: STATELESS (không tạo HttpSession phía server, dựa hoàn toàn vào JWT)
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Chèn bộ lọc kiểm tra JWT Token trước UsernamePasswordAuthenticationFilter
                .addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);
        return httpSecurity.build();
    }

    /**
     * Tự động khởi tạo dữ liệu mẫu khi ứng dụng khởi chạy lần đầu:
     * 1. Đảm bảo cấu trúc cột service_id có thể nhận giá trị null (phục vụ khảo sát trước).
     * 2. Khởi tạo danh sách các vai trò (ROLE_ADMIN, ROLE_STAFF, ROLE_CUSTOMER, ROLE_TECHNICIAN, ROLE_SUPERVISOR).
     * 3. Khởi tạo tài khoản quản trị mặc định (admin/123456) nếu chưa tồn tại.
     */
    @Bean
    public CommandLineRunner initData(org.springframework.jdbc.core.JdbcTemplate jdbcTemplate) {
        return args -> {
            try {
                jdbcTemplate.execute("ALTER TABLE bookings MODIFY COLUMN service_id BIGINT NULL");
            } catch (Exception e) {
                log.debug("Auto alter service_id ignored: {}", e.getMessage());
            }

            // 1. Tự động đồng bộ chuẩn hóa vai trò cũ trong CSDL (ROLE_SUPERVISOR -> ROLE_SURVEYOR)
            try {
                // Nếu ROLE_SURVEYOR chưa tồn tại mà ROLE_SUPERVISOR có thì đổi tên trực tiếp
                if (roleRepository.findByName(Role.ROLE_SURVEYOR).isEmpty()) {
                    jdbcTemplate.update("UPDATE roles SET name = ? WHERE name = 'ROLE_SUPERVISOR'", Role.ROLE_SURVEYOR);
                } else {
                    // Nếu cả hai cùng tồn tại, cập nhật users trỏ về ROLE_SURVEYOR
                    jdbcTemplate.update("UPDATE users u JOIN roles r_old ON u.role_id = r_old.id " +
                            "JOIN roles r_new ON r_new.name = ? " +
                            "SET u.role_id = r_new.id WHERE r_old.name = 'ROLE_SUPERVISOR'", Role.ROLE_SURVEYOR);
                }
            } catch (Exception e) {
                log.debug("Auto migrate role warning: {}", e.getMessage());
            }

            // 2. Kiểm tra và tạo 4 Role chuẩn duy nhất của hệ thống
            List<String> requiredRoles = List.of(
                    Role.ROLE_ADMIN,
                    Role.ROLE_CUSTOMER,
                    Role.ROLE_SURVEYOR,
                    Role.ROLE_TECHNICIAN
            );
            for (String roleName : requiredRoles) {
                if (roleRepository.findByName(roleName).isEmpty()) {
                    Role r = new Role();
                    r.setName(roleName);
                    roleRepository.save(r);
                }
            }

            Role adminRole = roleRepository.findByName("ROLE_ADMIN").orElse(null);

            // 2. Khởi tạo tài khoản admin mặc định từ cấu hình nếu chưa có
            if (userRepository.findByUsername(defaultAdminUsername).isEmpty()) {
                User admin = new User();
                admin.setUsername(defaultAdminUsername);
                admin.setPassword(passwordEncoder().encode(defaultAdminPassword));
                admin.setEmail(defaultAdminEmail);
                admin.setPhoneNumber(defaultAdminPhone);
                admin.setAddress(defaultAdminAddress);
                admin.setStatus(UserStatus.ACTIVE);
                admin.setRole(adminRole);

                userRepository.save(admin);
                log.info(">>> Đã khởi tạo thành công tài khoản quản trị mặc định: {}", defaultAdminUsername);
            }
        };
    }

    /**
     * Cơ chế mã hóa mật khẩu sử dụng thuật toán BCrypt với độ muối (salt) tự sinh an toàn
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * Cấu hình Cross-Origin Resource Sharing (CORS) cho phép Single Page App (React/Vite) gọi API
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> origins = Arrays.stream(allowedOriginsStr.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());

        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        configuration
                .setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "X-Requested-With", "Origin"));
        configuration.setAllowCredentials(true); // Cho phép truyền cookie / auth headers
        configuration.setMaxAge(3600L); // Cache kết quả kiểm tra Preflight CORS trong 1 giờ

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    /**
     * Khởi tạo AuthenticationManager để xác thực username/password lúc đăng nhập
     */
    @Bean
    public AuthenticationManager authenticationManager() {
        DaoAuthenticationProvider authenticationProvider = new DaoAuthenticationProvider(userDetailsService);
        authenticationProvider.setPasswordEncoder(passwordEncoder());

        return new ProviderManager(authenticationProvider);
    }
}
