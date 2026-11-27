package com.example.paintingservice.config;

import com.example.paintingservice.entity.PaintCatalog;
import com.example.paintingservice.repository.PaintCatalogRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * DataInitializer: Khởi tạo sẵn 12 sản phẩm sơn và mã màu phổ biến nếu bảng paint_catalogs đang trống
 */
@Component
@Order(10)
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private final PaintCatalogRepository paintCatalogRepository;

    @Override
    public void run(String... args) {
        if (paintCatalogRepository.count() == 0) {
            log.info(">>> Khởi tạo dữ liệu mẫu cho danh mục sơn PaintCatalog...");
            List<PaintCatalog> seedItems = getSamplePaints();
            paintCatalogRepository.saveAll(seedItems);
            log.info(">>> Đã khởi tạo thành công {} sản phẩm sơn và mã màu mẫu vào PaintCatalog.", seedItems.size());
        }
    }

    private static PaintCatalog createCatalog(String brandName, String productName, String colorCode,
                                              String colorName, String hexCode, String unit,
                                              Double unitPrice, Double coveragePerUnit) {
        PaintCatalog item = new PaintCatalog();
        item.setBrandName(brandName);
        item.setProductName(productName);
        item.setColorCode(colorCode);
        item.setColorName(colorName);
        item.setHexCode(hexCode);
        item.setUnit(unit);
        item.setUnitPrice(unitPrice);
        item.setCoveragePerUnit(coveragePerUnit);
        item.setActive(true);
        return item;
    }

    public static List<PaintCatalog> getSamplePaints() {
        List<PaintCatalog> list = new ArrayList<>();
        list.add(createCatalog("Dulux", "Sơn nội thất Dulux EasyClean lau chùi hiệu quả", "DLX-101",
                "Trắng Sứ", "#F8FAFC", "Thùng 18L", 1450000.0, 85.0));
        list.add(createCatalog("Dulux", "Sơn nội thất siêu cao cấp Dulux Ambiance 5in1", "DLX-204",
                "Vàng Kem Nhạt", "#FEF3C7", "Thùng 18L", 1850000.0, 80.0));
        list.add(createCatalog("Dulux", "Sơn lót chống kiềm nội thất Dulux SuperSealer", "DLX-PR01",
                "Trắng Lót", "#FFFFFF", "Thùng 18L", 1200000.0, 90.0));
        list.add(createCatalog("Jotun", "Sơn ngoại thất bền màu Jotun Jotashield Extreme", "JT-501",
                "Xanh Ghi Hiện Đại", "#E2E8F0", "Thùng 18L", 2150000.0, 75.0));
        list.add(createCatalog("Jotun", "Sơn nội thất cao cấp Jotun Majestic Đẹp Hoàn Hảo", "JT-205",
                "Xanh Ngọc Pastel", "#E0F2FE", "Thùng 18L", 1750000.0, 80.0));
        list.add(createCatalog("Jotun", "Sơn lót kháng kiềm ngoại thất Jotun Tough Shield", "JT-PR02",
                "Trắng Mờ", "#F1F5F9", "Thùng 18L", 1350000.0, 85.0));
        list.add(createCatalog("Kova", "Sơn chống thấm cao cấp pha xi măng Kova CT-11A", "KV-301",
                "Xám Xi Măng", "#94A3B8", "Thùng 18L", 1650000.0, 70.0));
        list.add(createCatalog("Kova", "Sơn nước nội thất cao cấp Kova K-5500", "KV-102",
                "Trắng Ánh Hồng", "#FFF1F2", "Lon 5L", 480000.0, 25.0));
        list.add(createCatalog("Kova", "Bột trét mastic tường ngoại thất Kova", "KV-PUTTY",
                "Trắng Bột Mastic", "#FDFDFD", "Bao 40kg", 380000.0, 35.0));
        list.add(createCatalog("Nippon", "Sơn nội thất Nippon Odour-less All-in-one", "NP-601",
                "Vàng Nắng Nhạt", "#FEF9C3", "Thùng 18L", 1550000.0, 80.0));
        list.add(createCatalog("Nippon", "Sơn ngoại thất siêu bền Nippon WeatherGard", "NP-702",
                "Xanh Mint Dịu Mát", "#DCFCE7", "Thùng 18L", 1980000.0, 75.0));
        list.add(createCatalog("Dulux", "Sơn nội thất chống nấm mốc Dulux Inspire", "DLX-305",
                "Xám Tro Ấm", "#F3F4F6", "Thùng 18L", 1150000.0, 85.0));
        return list;
    }
}
