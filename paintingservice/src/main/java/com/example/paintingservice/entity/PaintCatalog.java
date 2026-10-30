package com.example.paintingservice.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

/**
 * Entity PaintCatalog quản lý danh mục sơn và bảng màu sơn tham khảo
 */
@Entity
@Table(name = "paint_catalogs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class PaintCatalog extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "brand_name", nullable = false, length = 100)
    private String brandName;

    @Column(name = "product_name", nullable = false, length = 200)
    private String productName;

    @Column(name = "color_code", nullable = false, length = 50)
    private String colorCode;

    @Column(name = "color_name", nullable = false, length = 100)
    private String colorName;

    @Column(name = "hex_code", nullable = false, length = 20)
    private String hexCode;

    @Column(name = "unit", nullable = false, length = 50)
    private String unit;

    @Column(name = "unit_price", nullable = false)
    private Double unitPrice;

    @Column(name = "coverage_per_unit")
    private Double coveragePerUnit;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @PrePersist
    void onCreate() {
        if (active == null) {
            active = true;
        }
    }
}
