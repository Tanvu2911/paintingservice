package com.example.paintingservice.mapper;

import com.example.paintingservice.dto.BookingDto;
import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.enums.BookingStatus;
import com.example.paintingservice.enums.PaymentStatus;

import java.math.BigDecimal;

public class BookingMapper {

    public static BookingDto toDto(Booking booking) {
        if (booking == null) {
            return null;
        }

        PaymentStatus paymentStatus = booking.getPaymentStatus();
        boolean depositPaid = paymentStatus == PaymentStatus.DEPOSIT_PAID
                || paymentStatus == PaymentStatus.FULLY_PAID;
        boolean finalPaid = paymentStatus == PaymentStatus.FULLY_PAID;

        boolean customerAccepted = booking.getStatus() == BookingStatus.WAITING_FINAL_PAYMENT
                || booking.getStatus() == BookingStatus.COMPLETED
                || booking.getStatus() == BookingStatus.PAID_TO_STAFF;

        boolean supervisorAccepted = customerAccepted;
        if (!supervisorAccepted && booking.getBookingServices() != null && !booking.getBookingServices().isEmpty()) {
            supervisorAccepted = booking.getBookingServices().stream()
                    .allMatch(item -> Boolean.TRUE.equals(item.getSupervisorAccepted()));
        }

        BookingDto dto = BookingDto.builder()
                .id(booking.getId())
                .appointmentDate(booking.getAppointmentDate())
                .appointmentTime(booking.getAppointmentTime())
                .status(booking.getStatus())
                .surveyFee(booking.getSurveyFee())
                .totalAmount(booking.getTotalAmount())
                .depositAmount(booking.getDepositAmount())
                .remainingAmount(booking.getRemainingAmount())
                .estimatedDays(booking.getEstimatedDays())
                .warrantyYears(booking.getWarrantyYears())
                .expectedStartDate(booking.getExpectedStartDate())
                .paymentStatus(paymentStatus)
                .depositPaid(depositPaid)
                .finalPaid(finalPaid)
                .customerAccepted(customerAccepted)
                .supervisorAccepted(supervisorAccepted)
                .depositPaidAt(booking.getDepositPaidAt())
                .finalPaidAt(booking.getFinalPaidAt())
                .completedAt(booking.getCompletedAt())
                .suggestedTotalPrice(booking.getSuggestedTotalPrice())
                .quoteExpiresAt(booking.getQuoteExpiresAt())
                .address(booking.getAddress())
                .description(booking.getDescription())
                .createdAt(booking.getCreatedAt())
                .build();

        if (booking.getCustomer() != null) {
            User customer = booking.getCustomer();
            dto.setCustomerId(customer.getId());
            dto.setCustomerName(getUserDisplayName(customer));
            dto.setCustomerPhone(customer.getPhoneNumber());
            dto.setCustomerEmail(customer.getEmail());
            dto.setCustomerAddress(customer.getAddress());
        }

        if (booking.getSurveyor() != null) {
            Long surveyorId = booking.getSurveyor().getId();
            String surveyorName = getUserDisplayName(booking.getSurveyor());
            String surveyorPhone = booking.getSurveyor().getPhoneNumber();
            String surveyorAvatar = booking.getSurveyor().getAvatar();
            dto.setSurveyorId(surveyorId);
            dto.setSurveyorName(surveyorName);
            dto.setSurveyorPhone(surveyorPhone);
            dto.setSurveyorAvatar(surveyorAvatar);
            dto.setSupervisorId(surveyorId);
            dto.setSupervisorName(surveyorName);
            dto.setSupervisorPhone(surveyorPhone);
            dto.setSupervisorAvatar(surveyorAvatar);
        }

        if (booking.getTechnician() != null) {
            dto.setTechnicianId(booking.getTechnician().getId());
            dto.setTechnicianName(getUserDisplayName(booking.getTechnician()));
            dto.setTechnicianPhone(booking.getTechnician().getPhoneNumber());
            dto.setTechnicianAvatar(booking.getTechnician().getAvatar());
        }

        if (booking.getPreferredTechnician() != null) {
            dto.setPreferredTechnicianId(booking.getPreferredTechnician().getId());
            dto.setPreferredTechnicianName(getUserDisplayName(booking.getPreferredTechnician()));
            dto.setPreferredTechnicianPhone(booking.getPreferredTechnician().getPhoneNumber());
            dto.setPreferredTechnicianAvatar(booking.getPreferredTechnician().getAvatar());
        }

        if (booking.getPreferredSupervisor() != null) {
            dto.setPreferredSupervisorId(booking.getPreferredSupervisor().getId());
            dto.setPreferredSupervisorName(getUserDisplayName(booking.getPreferredSupervisor()));
            dto.setPreferredSupervisorPhone(booking.getPreferredSupervisor().getPhoneNumber());
            dto.setPreferredSupervisorAvatar(booking.getPreferredSupervisor().getAvatar());
        }

        if (booking.getBookingServices() != null && !booking.getBookingServices().isEmpty()) {
            java.util.List<com.example.paintingservice.dto.BookingServiceItemDto> serviceItemDtos = booking.getBookingServices().stream()
                    .map(item -> com.example.paintingservice.dto.BookingServiceItemDto.builder()
                            .id(item.getId())
                            .bookingId(booking.getId())
                            .serviceId(item.getService() != null ? item.getService().getId() : null)
                            .serviceName(item.getService() != null ? item.getService().getName() : null)
                            .servicePrice(item.getService() != null ? item.getService().getBasePrice() : null)
                            .serviceDescription(item.getService() != null ? item.getService().getDescription() : null)
                            .technicianId(item.getTechnician() != null ? item.getTechnician().getId() : (booking.getTechnician() != null ? booking.getTechnician().getId() : null))
                            .technicianName(item.getTechnician() != null ? getUserDisplayName(item.getTechnician()) : (booking.getTechnician() != null ? getUserDisplayName(booking.getTechnician()) : null))
                            .technicianPhone(item.getTechnician() != null ? item.getTechnician().getPhoneNumber() : (booking.getTechnician() != null ? booking.getTechnician().getPhoneNumber() : null))
                            .technicianAvatar(item.getTechnician() != null ? item.getTechnician().getAvatar() : (booking.getTechnician() != null ? booking.getTechnician().getAvatar() : null))
                            .technicianEmail(item.getTechnician() != null ? item.getTechnician().getEmail() : (booking.getTechnician() != null ? booking.getTechnician().getEmail() : null))
                            .technicianAddress(item.getTechnician() != null ? item.getTechnician().getAddress() : (booking.getTechnician() != null ? booking.getTechnician().getAddress() : null))
                            .estimatedArea(item.getEstimatedArea())
                            .actualArea(item.getActualArea())
                            .price(item.getPrice())
                            .note(item.getNote())
                            .technicianAccepted(item.getTechnicianAccepted())
                            .technicianAcceptedAt(item.getTechnicianAcceptedAt())
                            .technicianStarted(item.getTechnicianStarted())
                            .technicianStartedAt(item.getTechnicianStartedAt())
                            .technicianCompleted(item.getTechnicianCompleted())
                            .technicianCompletedAt(item.getTechnicianCompletedAt())
                            .technicianNote(item.getTechnicianNote())
                            .supervisorAccepted(item.getSupervisorAccepted())
                            .supervisorAcceptedAt(item.getSupervisorAcceptedAt())
                            .supervisorNote(item.getSupervisorNote())
                            .cancelled(item.getCancelled())
                            .cancelledAt(item.getCancelledAt())
                            .build())
                    .collect(java.util.stream.Collectors.toList());
            dto.setBookingServices(serviceItemDtos);
            java.util.List<com.example.paintingservice.dto.BookingServiceItemDto> activeItemDtos = serviceItemDtos.stream()
                    .filter(item -> !Boolean.TRUE.equals(item.getCancelled()))
                    .collect(java.util.stream.Collectors.toList());

            dto.setServiceIds(activeItemDtos.stream()
                    .map(com.example.paintingservice.dto.BookingServiceItemDto::getServiceId)
                    .filter(java.util.Objects::nonNull)
                    .collect(java.util.stream.Collectors.toList()));

            String combinedServiceName = activeItemDtos.stream()
                    .map(com.example.paintingservice.dto.BookingServiceItemDto::getServiceName)
                    .filter(java.util.Objects::nonNull)
                    .filter(s -> !s.isBlank())
                    .distinct()
                    .collect(java.util.stream.Collectors.joining(", "));
            if (!combinedServiceName.isEmpty()) {
                dto.setServiceName(combinedServiceName);
            }
            if (!dto.getServiceIds().isEmpty()) {
                dto.setServiceId(dto.getServiceIds().get(0));
            }
        }

        try {
            if (booking.getDetails() != null && !booking.getDetails().isEmpty()) {
                java.util.List<com.example.paintingservice.dto.BookingDetailDto> detailDtos = booking.getDetails().stream()
                        .map(BookingDetailMapper::toDto)
                        .collect(java.util.stream.Collectors.toList());
                dto.setBookingDetails(detailDtos);
                com.example.paintingservice.dto.BookingDetailDto latest = detailDtos.get(detailDtos.size() - 1);
                if (booking.getBookingServices() != null) {
                    double totalActualArea = booking.getBookingServices().stream()
                            .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                            .mapToDouble(i -> i.getActualArea() != null ? i.getActualArea() : 0.0)
                            .sum();
                    if (totalActualArea > 0 && (latest.getActualArea() == null || latest.getActualArea() <= 0)) {
                        latest.setActualArea(totalActualArea);
                    }
                }
                dto.setLatestDetail(latest);
                if (latest != null) {
                    dto.setSurveyMaterialsJson(latest.getSurveyMaterialsJson());
                    dto.setBaseMaterialCost(latest.getBaseMaterialCost());
                }
            }
        } catch (Exception ignored) {
            // Phòng hờ LazyInitializationException
        }

        return dto;
    }

    public static Booking toEntity(BookingDto dto) {
        if (dto == null) {
            return null;
        }

        Booking booking = Booking.builder()
                .id(dto.getId())
                .appointmentDate(dto.getAppointmentDate())
                .appointmentTime(dto.getAppointmentTime())
                .status(dto.getStatus())
                .surveyFee(dto.getSurveyFee() != null ? dto.getSurveyFee() : BigDecimal.ZERO)
                .totalAmount(dto.getTotalAmount() != null ? dto.getTotalAmount() : BigDecimal.ZERO)
                .depositAmount(dto.getDepositAmount())
                .remainingAmount(dto.getRemainingAmount())
                .estimatedDays(dto.getEstimatedDays())
                .warrantyYears(dto.getWarrantyYears())
                .expectedStartDate(dto.getExpectedStartDate())
                .depositPaidAt(dto.getDepositPaidAt())
                .finalPaidAt(dto.getFinalPaidAt())
                .completedAt(dto.getCompletedAt())
                .address(dto.getAddress())
                .description(dto.getDescription())
                .suggestedTotalPrice(dto.getSuggestedTotalPrice())
                .quoteExpiresAt(dto.getQuoteExpiresAt())
                .createdAt(dto.getCreatedAt())
                .build();

        if (dto.getCustomerId() != null) {
            booking.setCustomer(User.builder().id(dto.getCustomerId()).build());
        }

        Long surveyorId = dto.getSurveyorId() != null ? dto.getSurveyorId() : dto.getSupervisorId();
        if (surveyorId != null) {
            booking.setSurveyor(User.builder().id(surveyorId).build());
        }

        if (dto.getTechnicianId() != null) {
            booking.setTechnician(User.builder().id(dto.getTechnicianId()).build());
        }

        if (dto.getPreferredTechnicianId() != null) {
            booking.setPreferredTechnician(User.builder().id(dto.getPreferredTechnicianId()).build());
        }

        if (dto.getPreferredSupervisorId() != null) {
            booking.setPreferredSupervisor(User.builder().id(dto.getPreferredSupervisorId()).build());
        }



        return booking;
    }

    /**
     * Updates booking-owned fields without replacing its details, contract, or
     * managed JPA associations. Detail-owned survey data is deliberately absent.
     */
    public static void updateEntity(BookingDto dto, Booking booking) {
        booking.setAppointmentDate(dto.getAppointmentDate());
        booking.setAppointmentTime(dto.getAppointmentTime());
        booking.setStatus(dto.getStatus());
        booking.setSurveyFee(dto.getSurveyFee());
        booking.setTotalAmount(dto.getTotalAmount());
        booking.setDepositAmount(dto.getDepositAmount());
        booking.setRemainingAmount(dto.getRemainingAmount());
        if (dto.getEstimatedDays() != null) booking.setEstimatedDays(dto.getEstimatedDays());
        if (dto.getWarrantyYears() != null) booking.setWarrantyYears(dto.getWarrantyYears());
        if (dto.getExpectedStartDate() != null) booking.setExpectedStartDate(dto.getExpectedStartDate());
        if (dto.getCompletedAt() != null) booking.setCompletedAt(dto.getCompletedAt());
        booking.setPaymentStatus(dto.getPaymentStatus());
        booking.setAddress(dto.getAddress());
        booking.setDescription(dto.getDescription());
        if (dto.getSuggestedTotalPrice() != null) booking.setSuggestedTotalPrice(dto.getSuggestedTotalPrice());
        if (dto.getQuoteExpiresAt() != null) booking.setQuoteExpiresAt(dto.getQuoteExpiresAt());

        if (dto.getCustomerId() != null) booking.setCustomer(User.builder().id(dto.getCustomerId()).build());
        Long surveyorId = dto.getSurveyorId() != null ? dto.getSurveyorId() : dto.getSupervisorId();
        booking.setSurveyor(surveyorId == null ? null : User.builder().id(surveyorId).build());
        booking.setTechnician(dto.getTechnicianId() == null ? null : User.builder().id(dto.getTechnicianId()).build());
        booking.setPreferredTechnician(dto.getPreferredTechnicianId() == null ? null : User.builder().id(dto.getPreferredTechnicianId()).build());
        if (dto.getPreferredSupervisorId() != null) {
            booking.setPreferredSupervisor(User.builder().id(dto.getPreferredSupervisorId()).build());
        }

    }

    private static String getUserDisplayName(User user) {
        if (user == null) return null;
        return user.getUsername();
    }
}
