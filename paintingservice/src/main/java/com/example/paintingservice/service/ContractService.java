package com.example.paintingservice.service;

import com.example.paintingservice.dto.ContractDto;
import com.example.paintingservice.entity.Contract;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;

import java.util.Map;

/**
 * Interface định nghĩa các nghiệp vụ xử lý Hợp đồng dịch vụ sơn sửa
 */
public interface ContractService extends BaseService<Contract, Long> {

    /**
     * Thống kê số lượng hợp đồng ký kết theo các tháng trong năm
     */
    Map<String, Long> getMonthlyStats();

    /**
     * Tạo mới một hợp đồng kinh tế cho đơn đặt
     */
    ContractDto createContract(ContractDto dto, HttpServletRequest request);

    /**
     * Cập nhật điều khoản hoặc thông tin hợp đồng
     */
    ContractDto updateContract(Long id, ContractDto dto, Authentication auth, HttpServletRequest request);

    /**
     * Thực hiện ký điện tử (lưu ảnh chữ ký, thời điểm ký và IP client)
     */
    ContractDto signContract(Long id, Map<String, String> payload, Authentication auth, HttpServletRequest request);

    /**
     * Quản trị viên xác nhận khoản đặt cọc 30% và duyệt hợp đồng
     */
    ContractDto confirmDeposit(Long id, Map<String, String> payload);
}
