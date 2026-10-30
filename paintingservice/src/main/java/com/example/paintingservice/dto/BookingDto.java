package com.example.paintingservice.dto;

import com.example.paintingservice.enums.BookingStatus;
import com.example.paintingservice.enums.PaymentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingDto {
    private Long id;

    @NotNull(message = "customerId is required")
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String customerAddress;

    private Long surveyorId;
    private String surveyorName;
    private String surveyorPhone;
    private String surveyorAvatar;

    private Long supervisorId;
    private String supervisorName;
    private String supervisorPhone;
    private String supervisorAvatar;

    private Long technicianId;
    private String technicianName;
    private String technicianPhone;
    private String technicianAvatar;

    private Long preferredTechnicianId;
    private String preferredTechnicianName;
    private String preferredTechnicianPhone;
    private String preferredTechnicianAvatar;

    private Long preferredSupervisorId;
    private String preferredSupervisorName;
    private String preferredSupervisorPhone;
    private String preferredSupervisorAvatar;

    private Long serviceId;
    private String serviceName;
    private java.util.List<Long> serviceIds;
    private java.util.List<BookingServiceItemDto> bookingServices;

    private BookingDetailDto latestDetail;
    private java.util.List<BookingDetailDto> bookingDetails;

    @NotNull(message = "appointmentDate is required")
    private LocalDate appointmentDate;

    @NotBlank(message = "appointmentTime is required")
    private String appointmentTime;

    private BookingStatus status;
    private BigDecimal surveyFee;
    private BigDecimal totalAmount;
    private String address;
    private String description;

    // ========== THANH TOÁN ==========
    private BigDecimal depositAmount;
    private BigDecimal remainingAmount;
    private PaymentStatus paymentStatus;

    private Integer estimatedDays;
    private Integer warrantyYears;
    private LocalDate expectedStartDate;

    /** Tiện cho frontend BookingDetail */
    private Boolean depositPaid;
    private Boolean finalPaid;
    private Boolean customerAccepted;
    private Boolean supervisorAccepted;
    private LocalDateTime depositPaidAt;
    private LocalDateTime finalPaidAt;
    private LocalDateTime completedAt;

    private BigDecimal suggestedTotalPrice;
    private LocalDateTime quoteExpiresAt;
    private String surveyMaterialsJson;
    private Double baseMaterialCost;
    // ================================

    private LocalDateTime createdAt;
}
