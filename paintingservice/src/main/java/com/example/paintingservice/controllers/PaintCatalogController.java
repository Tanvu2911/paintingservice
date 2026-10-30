package com.example.paintingservice.controllers;

import com.example.paintingservice.entity.PaintCatalog;
import com.example.paintingservice.repository.PaintCatalogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/paint-catalogs")
@RequiredArgsConstructor
public class PaintCatalogController {

    private final PaintCatalogRepository paintCatalogRepository;

    /**
     * API: Lấy danh sách danh mục sơn & mã màu tham khảo
     * Public cho Khách hàng, Giám sát viên, Admin
     * Đường dẫn: GET /api/paint-catalogs
     */
    @GetMapping
    public ResponseEntity<List<PaintCatalog>> getAll(
            @RequestParam(required = false) String brand,
            @RequestParam(required = false, defaultValue = "true") Boolean activeOnly) {
        if (brand != null && !brand.isBlank()) {
            return ResponseEntity.ok(paintCatalogRepository.findByBrandNameIgnoreCaseAndActiveTrue(brand.trim()));
        }
        if (Boolean.TRUE.equals(activeOnly)) {
            return ResponseEntity.ok(paintCatalogRepository.findByActiveTrueOrderByIdAsc());
        }
        return ResponseEntity.ok(paintCatalogRepository.findAll());
    }

    /**
     * API: Lấy chi tiết một sản phẩm sơn theo ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<PaintCatalog> getById(@PathVariable Long id) {
        return paintCatalogRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
