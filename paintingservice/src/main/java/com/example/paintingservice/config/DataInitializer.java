package com.example.paintingservice.config;

import com.example.paintingservice.entity.PaintCatalog;
import com.example.paintingservice.repository.PaintCatalogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * DataInitializer: Khởi tạo sẵn 10-12 sản phẩm sơn và mã màu phổ biến nếu bảng paint_catalogs đang trống
 */
@Component
@Order(10)
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final PaintCatalogRepository paintCatalogRepository;

    @Override
    public void run(String... args) {
        if (paintCatalogRepository.count() == 0) {
            log.info(">>> Khởi tạo dữ liệu mẫu cho danh mục sơn PaintCatalog...");
            List<PaintCatalog> seedItems = List.of(
                    PaintCatalog.builder()
                            .brandName("Dulux")
                            .productName("Sơn nội thất Dulux EasyClean lau chùi hiệu quả")
                            .colorCode("DLX-101")
                            .colorName("Trắng Sứ")
                            .hexCode("#F8FAFC")
                            .unit("Thùng 18L")
                            .unitPrice(1450000.0)
                            .coveragePerUnit(85.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Dulux")
                            .productName("Sơn nội thất siêu cao cấp Dulux Ambiance 5in1")
                            .colorCode("DLX-204")
                            .colorName("Vàng Kem Nhạt")
                            .hexCode("#FEF3C7")
                            .unit("Thùng 18L")
                            .unitPrice(1850000.0)
                            .coveragePerUnit(80.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Dulux")
                            .productName("Sơn lót chống kiềm nội thất Dulux SuperSealer")
                            .colorCode("DLX-PR01")
                            .colorName("Trắng Lót")
                            .hexCode("#FFFFFF")
                            .unit("Thùng 18L")
                            .unitPrice(1200000.0)
                            .coveragePerUnit(90.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Jotun")
                            .productName("Sơn ngoại thất bền màu Jotun Jotashield Extreme")
                            .colorCode("JT-501")
                            .colorName("Xanh Ghi Hiện Đại")
                            .hexCode("#E2E8F0")
                            .unit("Thùng 18L")
                            .unitPrice(2150000.0)
                            .coveragePerUnit(75.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Jotun")
                            .productName("Sơn nội thất cao cấp Jotun Majestic Đẹp Hoàn Hảo")
                            .colorCode("JT-205")
                            .colorName("Xanh Ngọc Pastel")
                            .hexCode("#E0F2FE")
                            .unit("Thùng 18L")
                            .unitPrice(1750000.0)
                            .coveragePerUnit(80.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Jotun")
                            .productName("Sơn lót kháng kiềm ngoại thất Jotun Tough Shield")
                            .colorCode("JT-PR02")
                            .colorName("Trắng Mờ")
                            .hexCode("#F1F5F9")
                            .unit("Thùng 18L")
                            .unitPrice(1350000.0)
                            .coveragePerUnit(85.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Kova")
                            .productName("Sơn chống thấm cao cấp pha xi măng Kova CT-11A")
                            .colorCode("KV-301")
                            .colorName("Xám Xi Măng")
                            .hexCode("#94A3B8")
                            .unit("Thùng 18L")
                            .unitPrice(1650000.0)
                            .coveragePerUnit(70.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Kova")
                            .productName("Sơn nước nội thất cao cấp Kova K-5500")
                            .colorCode("KV-102")
                            .colorName("Trắng Ánh Hồng")
                            .hexCode("#FFF1F2")
                            .unit("Lon 5L")
                            .unitPrice(480000.0)
                            .coveragePerUnit(25.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Kova")
                            .productName("Bột trét mastic tường ngoại thất Kova")
                            .colorCode("KV-PUTTY")
                            .colorName("Trắng Bột Mastic")
                            .hexCode("#FDFDFD")
                            .unit("Bao 40kg")
                            .unitPrice(380000.0)
                            .coveragePerUnit(35.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Nippon")
                            .productName("Sơn nội thất Nippon Odour-less All-in-one")
                            .colorCode("NP-601")
                            .colorName("Vàng Nắng Nhạt")
                            .hexCode("#FEF9C3")
                            .unit("Thùng 18L")
                            .unitPrice(1550000.0)
                            .coveragePerUnit(80.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Nippon")
                            .productName("Sơn ngoại thất siêu bền Nippon WeatherGard")
                            .colorCode("NP-702")
                            .colorName("Xanh Mint Dịu Mát")
                            .hexCode("#DCFCE7")
                            .unit("Thùng 18L")
                            .unitPrice(1980000.0)
                            .coveragePerUnit(75.0)
                            .active(true)
                            .build(),
                    PaintCatalog.builder()
                            .brandName("Dulux")
                            .productName("Sơn nội thất chống nấm mốc Dulux Inspire")
                            .colorCode("DLX-305")
                            .colorName("Xám Tro Ấm")
                            .hexCode("#F3F4F6")
                            .unit("Thùng 18L")
                            .unitPrice(1150000.0)
                            .coveragePerUnit(85.0)
                            .active(true)
                            .build()
            );

            paintCatalogRepository.saveAll(seedItems);
            log.info(">>> Đã khởi tạo thành công {} sản phẩm sơn và mã màu mẫu vào PaintCatalog.", seedItems.size());
        }
    }
}
