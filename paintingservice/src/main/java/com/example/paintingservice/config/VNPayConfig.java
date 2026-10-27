package com.example.paintingservice.config;

import jakarta.servlet.http.HttpServletRequest;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Cấu hình cổng thanh toán điện tử VNPay (Sandbox / Production)
 * Cung cấp các hằng số, phương thức băm HMAC-SHA512 chữ ký số và trích xuất địa chỉ IP client.
 */
@Configuration
@Getter
public class VNPayConfig {

    // URL chuyển hướng người dùng đến giao diện thanh toán VNPay
    @Value("${vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String vnp_PayUrl;

    // URL callback phía Frontend để VNPay điều hướng khách hàng về sau khi thanh toán xong
    @Value("${vnpay.return-url:http://localhost:5173/customer/payment-callback}")
    private String vnp_ReturnUrl;

    // Mã định danh website/merchant của doanh nghiệp đăng ký với VNPay (Terminal ID)
    @Value("${vnpay.tmn-code:GMVORR6R}")
    private String vnp_TmnCode;

    // Chuỗi bí mật dùng để tạo chữ ký số kiểm tra toàn vẹn dữ liệu giao dịch (Checksum/Hash Secret)
    @Value("${vnpay.hash-secret:BJDYNDEQQIDCYXRWYVMNPDRVCMZVSPUK}")
    private String secretKey;

    // Phiên bản giao thức API của VNPay hiện tại
    public static final String vnp_Version = "2.1.0";
    // Mã lệnh thanh toán (mặc định là 'pay')
    public static final String vnp_Command = "pay";

    /**
     * Hàm băm thông điệp theo thuật toán MD5
     */
    public static String md5(String message) {
        String digest = null;
        try {
            java.security.MessageDigest md = java.security.MessageDigest.getInstance("MD5");
            byte[] hash = md.digest(message.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(2 * hash.length);
            for (byte b : hash) {
                sb.append(String.format("%02x", b & 0xff));
            }
            digest = sb.toString();
        } catch (Exception ex) {
            digest = "";
        }
        return digest;
    }

    /**
     * Hàm băm thông điệp theo thuật toán SHA-256
     */
    public static String Sha256(String message) {
        String digest = null;
        try {
            java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(message.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(2 * hash.length);
            for (byte b : hash) {
                sb.append(String.format("%02x", b & 0xff));
            }
            digest = sb.toString();
        } catch (Exception ex) {
            digest = "";
        }
        return digest;
    }

    /**
     * Thuật toán tạo chữ ký số HMAC-SHA512 với khóa bí mật secretKey.
     * VNPay sử dụng chữ ký này (vnp_SecureHash) để đảm bảo dữ liệu không bị thay đổi trên đường truyền.
     */
    public static String hmacSHA512(final String key, final String data) {
        try {
            if (key == null || data == null) {
                throw new NullPointerException();
            }
            final Mac hmac512 = Mac.getInstance("HmacSHA512");
            byte[] hmacKeyBytes = key.getBytes(StandardCharsets.UTF_8);
            final SecretKeySpec secretKey = new SecretKeySpec(hmacKeyBytes, "HmacSHA512");
            hmac512.init(secretKey);
            byte[] dataBytes = data.getBytes(StandardCharsets.UTF_8);
            byte[] result = hmac512.doFinal(dataBytes);
            StringBuilder sb = new StringBuilder(2 * result.length);
            for (byte b : result) {
                sb.append(String.format("%02x", b & 0xff));
            }
            return sb.toString();

        } catch (Exception ex) {
            return "";
        }
    }

    /**
     * Trích xuất địa chỉ IP chính xác của client gửi request (xử lý qua các Proxy/Load Balancer)
     */
    public static String getIpAddress(HttpServletRequest request) {
        String ipAddress;
        try {
            ipAddress = request.getHeader("X-FORWARDED-FOR");
            if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
                ipAddress = request.getHeader("Proxy-Client-IP");
            }
            if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
                ipAddress = request.getHeader("WL-Proxy-Client-IP");
            }
            if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
                ipAddress = request.getRemoteAddr();
                if ("127.0.0.1".equals(ipAddress) || "0:0:0:0:0:0:0:1".equals(ipAddress)) {
                    ipAddress = "127.0.0.1";
                }
            }
            if (ipAddress != null && ipAddress.length() > 15 && ipAddress.indexOf(",") > 0) {
                ipAddress = ipAddress.substring(0, ipAddress.indexOf(","));
            }
        } catch (Exception e) {
            ipAddress = "127.0.0.1";
        }
        return ipAddress;
    }

    /**
     * Sinh chuỗi số ngẫu nhiên phục vụ tạo mã giao dịch duy nhất (Transaction Reference)
     */
    public static String getRandomNumber(int len) {
        Random rnd = new Random();
        String chars = "0123456789";
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(chars.charAt(rnd.nextInt(chars.length())));
        }
        return sb.toString();
    }

    /**
     * Sắp xếp các tham số URL theo thứ tự alphabet (a-z) và tạo chuỗi hash HMAC-SHA512.
     * Đây là quy chuẩn bắt buộc của VNPay khi tạo vnp_SecureHash.
     */
    public static String hashAllFields(Map<String, String> fields, String secretKey) {
        List<String> fieldNames = new ArrayList<>(fields.keySet());
        Collections.sort(fieldNames);
        StringBuilder sb = new StringBuilder();
        boolean first = true;
        for (String fieldName : fieldNames) {
            String fieldValue = fields.get(fieldName);
            if (fieldValue != null && !fieldValue.isEmpty()) {
                if (!first) {
                    sb.append('&');
                }
                sb.append(fieldName);
                sb.append('=');
                sb.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII));
                first = false;
            }
        }
        return hmacSHA512(secretKey, sb.toString());
    }
}
