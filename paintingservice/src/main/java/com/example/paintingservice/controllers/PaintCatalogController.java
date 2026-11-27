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

    /**
     * API: Khởi tạo lại dữ liệu mẫu cho danh mục sơn & mã màu nếu bị xóa nhầm
     * Hỗ trợ cả GET & POST (Public để dễ dàng gọi từ giao diện hoặc trình duyệt)
     * Đường dẫn: /api/paint-catalogs/reseed?force=true
     */
    @RequestMapping(value = "/reseed", method = {RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<?> reseed(@RequestParam(required = false, defaultValue = "false") Boolean force) {
        List<PaintCatalog> seedItems = com.example.paintingservice.config.DataInitializer.getSamplePaints();
        if (Boolean.TRUE.equals(force) || paintCatalogRepository.count() == 0) {
            if (paintCatalogRepository.count() == 0) {
                paintCatalogRepository.saveAll(seedItems);
            } else {
                for (PaintCatalog item : seedItems) {
                    if (paintCatalogRepository.findByColorCode(item.getColorCode()).isEmpty()) {
                        paintCatalogRepository.save(item);
                    }
                }
            }
            return ResponseEntity.ok(java.util.Map.of(
                    "status", 200,
                    "message", "Đã khởi tạo lại thành công toàn bộ dữ liệu mẫu vật tư sơn PaintCatalog!",
                    "total", paintCatalogRepository.count()
            ));
        }
        return ResponseEntity.ok(java.util.Map.of(
                "status", 200,
                "message", "Danh mục sơn hiện đã có sẵn " + paintCatalogRepository.count() + " sản phẩm. Thêm ?force=true nếu muốn bổ sung đủ 12 mẫu.",
                "total", paintCatalogRepository.count()
        ));
    }
}
