package com.example.paintingservice.config;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình tích hợp dịch vụ lưu trữ đám mây Cloudinary
 * Dùng để upload và quản lý hình ảnh: ảnh khảo sát, ảnh chữ ký hợp đồng, ảnh báo cáo thi công, v.v.
 */
@Configuration
public class CloudinaryConfig {

    // Tên Cloud (Cloud Name) được cấu hình trong application.properties/yml
    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    // API Key của tài khoản Cloudinary
    @Value("${cloudinary.api-key}")
    private String apiKey;

    // API Secret dùng để xác thực bảo mật khi gọi API Cloudinary
    @Value("${cloudinary.api-secret}")
    private String apiSecret;

    /**
     * Khởi tạo Bean Cloudinary để Spring quản lý và tiêm vào CloudinaryService
     * @return Đối tượng Cloudinary đã cấu hình thông tin xác thực
     */
    @Bean
    public Cloudinary cloudinary() {
        return new Cloudinary(ObjectUtils.asMap(
                "cloud_name", cloudName,
                "api_key", apiKey,
                "api_secret", apiSecret,
                "secure", true // Bắt buộc sử dụng giao thức HTTPS an toàn khi trả về URL ảnh
        ));
    }
}