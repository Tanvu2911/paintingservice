package com.example.paintingservice.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

/**
 * Service xử lý tải lên (upload) và xóa hình ảnh trên Cloudinary CDN
 * - Hỗ trợ upload file nhị phân (MultipartFile)
 * - Hỗ trợ upload ảnh vẽ trực tiếp dạng Base64 Data URL (Chữ ký điện tử)
 * - Tự động tạo thư mục phân loại theo ID đơn hàng
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CloudinaryService {

    private final Cloudinary cloudinary;

    /**
     * Upload 1 ảnh từ file tải lên máy chủ, trả về URL truy cập an toàn (HTTPS secure_url)
     * @param file File ảnh được gửi từ trình duyệt (MultipartFile)
     * @param folder Thư mục lưu trữ trên Cloudinary (VD: "survey/12" hoặc "progress/12")
     * @return Đường link HTTPS CDN của hình ảnh
     */
    public String uploadImage(MultipartFile file, String folder) throws IOException {
        Map<?, ?> uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                "folder", folder,
                "resource_type", "image",
                "overwrite", false));
        return (String) uploadResult.get("secure_url");
    }

    /**
     * Upload ảnh dạng Base64 Data URI (Ví dụ: data:image/png;base64,iVBORw0KGgo...)
     * Thường dùng cho chữ ký điện tử khách hàng vẽ trên HTML5 Canvas.
     * Cơ chế an toàn: Nếu chuỗi đã là link HTTP(S) thì giữ nguyên; nếu Cloudinary lỗi thì dùng Base64 làm fallback.
     * @param base64Data Chuỗi mã hóa Base64 của ảnh
     * @param folder Thư mục đích lưu trữ
     * @return Đường dẫn ảnh vĩnh viễn trên CDN
     */
    public String uploadBase64(String base64Data, String folder) {
        if (base64Data == null || base64Data.isBlank()) {
            return null;
        }

        // Nếu đã là link Cloudinary hoặc URL http/https thì không cần upload lại
        if (base64Data.startsWith("http://") || base64Data.startsWith("https://")) {
            return base64Data;
        }

        try {
            Map<?, ?> uploadResult = cloudinary.uploader().upload(base64Data, ObjectUtils.asMap(
                    "folder", folder,
                    "resource_type", "image",
                    "overwrite", false));
            return (String) uploadResult.get("secure_url");
        } catch (Exception e) {
            log.warn("Không thể tải ảnh Base64 lên Cloudinary: {}. Sử dụng dữ liệu gốc làm fallback.", e.getMessage());
            return base64Data;
        }
    }

    /**
     * Xóa ảnh khỏi Cloudinary theo public_id
     * @param publicId Mã định danh ảnh trên Cloudinary
     */
    public void deleteImage(String publicId) throws IOException {
        cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
    }
}