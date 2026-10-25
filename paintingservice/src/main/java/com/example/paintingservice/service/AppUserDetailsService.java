package com.example.paintingservice.service;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.jspecify.annotations.NonNull;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.paintingservice.repository.UserRepository;

import java.util.Collections;

/**
 * Service cầu nối giữa Spring Security và Cơ sở dữ liệu ứng dụng
 * Thực thi interface chuẩn UserDetailsService để tải thông tin tài khoản người dùng khi đăng nhập
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AppUserDetailsService implements UserDetailsService {

    UserRepository userRepository;

    /**
     * Tìm kiếm và nạp thông tin người dùng theo tên đăng nhập hoặc email
     * @param usernameOrEmail Chuỗi đầu vào từ form đăng nhập (có thể là email hoặc username)
     * @return Đối tượng UserDetails chuẩn của Spring Security (chứa username, password đã mã hóa, trạng thái kích hoạt, quyền hạn)
     * @throws UsernameNotFoundException khi không tìm thấy tài khoản
     */
    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(@NonNull String usernameOrEmail) throws UsernameNotFoundException {
        // Hỗ trợ đăng nhập linh hoạt: Tìm theo Email trước, nếu không có thì tìm theo Username
        com.example.paintingservice.entity.User user = userRepository.findByEmailIgnoreCase(usernameOrEmail)
                .or(() -> userRepository.findByUsername(usernameOrEmail))
                .orElseThrow(() -> new UsernameNotFoundException(
                        "Không tìm thấy người dùng với email hoặc tài khoản: " + usernameOrEmail));

        // Kiểm tra xem tài khoản có đang ở trạng thái ACTIVE hay không
        boolean isEnabled = user.getStatus() == com.example.paintingservice.enums.UserStatus.ACTIVE;

        // Trả về UserDetails của Spring Security
        return org.springframework.security.core.userdetails.User.builder()
                .username(user.getUsername())
                .password(user.getPassword())
                .disabled(!isEnabled) // Nếu tài khoản không ACTIVE thì Spring Security sẽ ném DisabledException
                .authorities(Collections.singletonList(new SimpleGrantedAuthority(user.getRole().getName())))
                .build();
    }
}
