package com.example.paintingservice.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "roles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Role {
    // ==================== HẰNG SỐ VAI TRÒ CHUẨN ====================
    public static final String ROLE_ADMIN = "ROLE_ADMIN";
    public static final String ROLE_CUSTOMER = "ROLE_CUSTOMER";
    public static final String ROLE_SURVEYOR = "ROLE_SURVEYOR";
    public static final String ROLE_TECHNICIAN = "ROLE_TECHNICIAN";

    // Dạng ngắn gọn (cho Spring Security hasRole hoặc UI)
    public static final String ADMIN = "ADMIN";
    public static final String CUSTOMER = "CUSTOMER";
    public static final String SURVEYOR = "SURVEYOR";
    public static final String TECHNICIAN = "TECHNICIAN";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 50)
    private String name; // ROLE_ADMIN, ROLE_CUSTOMER, ROLE_SURVEYOR, ROLE_TECHNICIAN

    public static String getRoleLabel(String roleName) {
        if (roleName == null) return "Chưa xác định";
        String clean = roleName.trim().toUpperCase();
        if (clean.equals(ROLE_ADMIN) || clean.equals(ADMIN)) return "Quản trị viên";
        if (clean.equals(ROLE_CUSTOMER) || clean.equals(CUSTOMER) || clean.equals("ROLE_USER") || clean.equals("USER")) return "Khách hàng";
        if (clean.equals(ROLE_SURVEYOR) || clean.equals(SURVEYOR) || clean.equals("ROLE_SUPERVISOR") || clean.equals("SUPERVISOR")) return "Nhân viên Giám sát / Khảo sát";
        if (clean.equals(ROLE_TECHNICIAN) || clean.equals(TECHNICIAN) || clean.equals("ROLE_WORKER") || clean.equals("WORKER") || clean.equals("ROLE_PAINTER") || clean.equals("ROLE_STAFF") || clean.equals("STAFF")) return "Đội thợ Kỹ thuật";
        return roleName;
    }
}