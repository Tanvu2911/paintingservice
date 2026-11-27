package com.example.paintingservice.mapper;

import com.example.paintingservice.dto.WarrantyClaimDto;
import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.SalaryHistory;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.entity.WarrantyClaim;
import com.example.paintingservice.entity.WarrantyReport;
import com.example.paintingservice.enums.SalaryStatus;

import java.util.List;

public class WarrantyClaimMapper {

    public static WarrantyClaimDto toDto(WarrantyClaim entity) {
        return toDto(entity, null);
    }

    public static WarrantyClaimDto toDto(WarrantyClaim entity, List<SalaryHistory> salaries) {
        if (entity == null)
            return null;

        WarrantyClaimDto.WarrantyClaimDtoBuilder builder = WarrantyClaimDto.builder()
                .id(entity.getId())
                .issueType(entity.getIssueType())
                .issueTitle(entity.getIssueTitle())
                .description(entity.getDescription())
                .imageUrls(entity.getImageUrls())
                .preferredDate(entity.getPreferredDate())
                .preferredTime(entity.getPreferredTime())
                .status(entity.getStatus())
                .createdAt(entity.getCreatedAt());

        // Lấy thông tin khảo sát & nghiệm thu từ bảng 1-1 WarrantyReport
        WarrantyReport report = entity.getReport();
        if (report != null) {
            builder.faultType(report.getFaultType())
                    .surveyNote(report.getSurveyNote())
                    .materialNote(report.getMaterialNote())
                    .surveyImages(report.getSurveyImages())
                    .suggestedPrice(report.getSuggestedPrice())
                    .finalSupportPrice(report.getFinalSupportPrice())
                    .adminNote(report.getAdminNote())
                    .resolvedImageUrls(report.getResolvedImageUrls())
                    .resolvedAt(report.getResolvedAt())
                    .supervisorAccepted(report.getSupervisorAccepted())
                    .customerAccepted(report.getCustomerAccepted())
                    .customerPaid(report.getCustomerAccepted());
        }

        // Lấy thông tin thù lao từ bảng SalaryHistory
        if (salaries != null && !salaries.isEmpty()) {
            for (SalaryHistory sh : salaries) {
                if ("SURVEYOR".equalsIgnoreCase(sh.getRoleInBooking())) {
                    builder.surveyorSalary(sh.getAmountEarned())
                            .surveyorPaid(sh.getPaymentStatus() == SalaryStatus.PAID)
                            .surveyorPaidAt(sh.getPaidAt());
                } else if ("TECHNICIAN".equalsIgnoreCase(sh.getRoleInBooking()) || "WORKER".equalsIgnoreCase(sh.getRoleInBooking())) {
                    builder.workerSalary(sh.getAmountEarned())
                            .workerPaid(sh.getPaymentStatus() == SalaryStatus.PAID)
                            .workerPaidAt(sh.getPaidAt());
                }
            }
        }

        WarrantyClaimDto dto = builder.build();

        if (entity.getBooking() != null) {
            Booking b = entity.getBooking();
            dto.setBookingId(b.getId());
            dto.setAddress(b.getAddress());
            dto.setWarrantyYears(b.getWarrantyYears() != null ? b.getWarrantyYears() : 2);
            if (b.getBookingServices() != null && !b.getBookingServices().isEmpty()) {
                String sNames = b.getBookingServices().stream()
                        .filter(bsi -> bsi != null && !Boolean.TRUE.equals(bsi.getCancelled()))
                        .map(bsi -> (bsi.getService() != null) ? bsi.getService().getName() : "")
                        .filter(s -> !s.isEmpty())
                        .distinct()
                        .collect(java.util.stream.Collectors.joining(", "));
                if (!sNames.isEmpty()) {
                    dto.setServiceName(sNames);
                }
            }

            java.util.List<java.util.Map<String, Object>> prevTechList = new java.util.ArrayList<>();
            if (b.getBookingServices() != null) {
                for (com.example.paintingservice.entity.BookingServiceItem bsi : b.getBookingServices()) {
                    // Tuyệt đối không lấy thợ của các gói khách đã hủy
                    if (bsi != null && !Boolean.TRUE.equals(bsi.getCancelled()) && bsi.getTechnician() != null) {
                        java.util.Map<String, Object> map = new java.util.HashMap<>();
                        map.put("technicianId", bsi.getTechnician().getId());
                        map.put("technicianName", bsi.getTechnician().getUsername());
                        map.put("technicianPhone", bsi.getTechnician().getPhoneNumber());
                        map.put("serviceName", bsi.getService() != null ? bsi.getService().getName() : "");
                        prevTechList.add(map);
                    }
                }
            }
            if (prevTechList.isEmpty() && b.getTechnician() != null) {
                boolean isTechnicianOnCancelledOnly = b.getBookingServices() != null && !b.getBookingServices().isEmpty() &&
                        b.getBookingServices().stream().allMatch(bsi -> Boolean.TRUE.equals(bsi.getCancelled()));
                if (!isTechnicianOnCancelledOnly) {
                    java.util.Map<String, Object> map = new java.util.HashMap<>();
                    map.put("technicianId", b.getTechnician().getId());
                    map.put("technicianName", b.getTechnician().getUsername());
                    map.put("technicianPhone", b.getTechnician().getPhoneNumber());
                    map.put("serviceName", "Toàn bộ công trình");
                    prevTechList.add(map);
                }
            }
            dto.setPreviousTechnicians(prevTechList);

            // Gán thợ cũ mặc định từ danh sách các gói dịch vụ active thực tế
            if (!prevTechList.isEmpty()) {
                Object tId = prevTechList.get(0).get("technicianId");
                Object tName = prevTechList.get(0).get("technicianName");
                Object tPhone = prevTechList.get(0).get("technicianPhone");
                if (tId instanceof Long) dto.setPreviousTechnicianId((Long) tId);
                if (tName instanceof String) dto.setPreviousTechnicianName((String) tName);
                if (tPhone instanceof String) dto.setPreviousTechnicianPhone((String) tPhone);
            } else if (b.getTechnician() != null) {
                User pt = b.getTechnician();
                dto.setPreviousTechnicianId(pt.getId());
                dto.setPreviousTechnicianName(pt.getUsername());
                dto.setPreviousTechnicianPhone(pt.getPhoneNumber());
            }
        }

        if (entity.getBookingService() != null) {
            dto.setBookingServiceId(entity.getBookingService().getId());
            boolean isCancelled = Boolean.TRUE.equals(entity.getBookingService().getCancelled());
            String sName = (entity.getBookingService().getService() != null)
                    ? entity.getBookingService().getService().getName()
                    : "";
            if (isCancelled) {
                dto.setBookingServiceName(sName.isEmpty() ? "Gói đã hủy" : sName + " (Đã hủy)");
                // Nếu gói liên kết trước đó đã bị hủy, không gán thợ gói đó làm thợ phụ trách bảo hành
            } else {
                if (!sName.isEmpty()) {
                    dto.setBookingServiceName(sName);
                    dto.setServiceName(sName);
                }
                if (entity.getBookingService().getTechnician() != null) {
                    User pt = entity.getBookingService().getTechnician();
                    dto.setPreviousTechnicianId(pt.getId());
                    dto.setPreviousTechnicianName(pt.getUsername());
                    dto.setPreviousTechnicianPhone(pt.getPhoneNumber());
                }
            }
        }

        if (entity.getCustomer() != null) {
            User c = entity.getCustomer();
            dto.setCustomerId(c.getId());
            dto.setCustomerName(c.getUsername());
            dto.setCustomerPhone(c.getPhoneNumber());
        }

        if (entity.getSurveyor() != null) {
            User s = entity.getSurveyor();
            dto.setSurveyorId(s.getId());
            dto.setSurveyorName(s.getUsername());
            dto.setSurveyorPhone(s.getPhoneNumber());
        }

        if (entity.getTechnician() != null) {
            User t = entity.getTechnician();
            dto.setTechnicianId(t.getId());
            dto.setTechnicianName(t.getUsername());
            dto.setTechnicianPhone(t.getPhoneNumber());
        }

        return dto;
    }
}
