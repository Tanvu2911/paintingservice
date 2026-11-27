package com.example.paintingservice.service.impl;

import com.example.paintingservice.dto.BookingDetailDto;
import com.example.paintingservice.entity.Booking;
import com.example.paintingservice.entity.BookingDetail;
import com.example.paintingservice.entity.Notification;
import com.example.paintingservice.entity.User;
import com.example.paintingservice.enums.BookingStatus;
import com.example.paintingservice.enums.PaymentStatus;
import com.example.paintingservice.mapper.BookingDetailMapper;
import com.example.paintingservice.repository.BookingDetailRepository;
import com.example.paintingservice.repository.BookingRepository;
import com.example.paintingservice.repository.UserRepository;
import com.example.paintingservice.service.BookingDetailService;
import com.example.paintingservice.service.CloudinaryService;
import com.example.paintingservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class BookingDetailServiceImpl implements BookingDetailService {
    private final BookingDetailRepository bookingDetailRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final CloudinaryService cloudinaryService;
    private final NotificationService notificationService;
    private final com.example.paintingservice.repository.BookingServiceItemRepository bookingServiceItemRepository;

    @Override
    public BookingDetailDto create(BookingDetailDto request, String username) {
        Booking booking = getBooking(requiredBookingId(request));
        ensureSurveyorOrAdmin(booking, username);
        return BookingDetailMapper.toDto(bookingDetailRepository.save(BookingDetailMapper.toEntity(request, booking)));
    }

    @Override
    @Transactional(readOnly = true)
    public BookingDetailDto getById(Long id, String username) {
        BookingDetail detail = getDetail(id);
        ensureCanView(detail.getBooking(), username);
        BookingDetailDto dto = BookingDetailMapper.toDto(detail);
        if (detail.getBooking() != null) {
            List<com.example.paintingservice.entity.BookingServiceItem> items = bookingServiceItemRepository.findByBookingId(detail.getBooking().getId());
            double totalActual = items.stream()
                    .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                    .mapToDouble(i -> (i.getActualArea() != null && i.getActualArea() > 0) ? i.getActualArea() : 0.0)
                    .sum();
            if (totalActual == 0.0) {
                totalActual = items.stream()
                        .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                        .mapToDouble(i -> (i.getEstimatedArea() != null && i.getEstimatedArea() > 0) ? i.getEstimatedArea() : 0.0)
                        .sum();
            }
            if (totalActual > 0) {
                dto.setActualArea(totalActual);
            }
        }
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingDetailDto> getByBookingId(Long bookingId, String username) {
        Booking booking = getBooking(bookingId);
        ensureCanView(booking, username);
        List<com.example.paintingservice.entity.BookingServiceItem> items = bookingServiceItemRepository.findByBookingId(bookingId);
        double totalActual = items.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .mapToDouble(i -> (i.getActualArea() != null && i.getActualArea() > 0) ? i.getActualArea() : 0.0)
                .sum();
        if (totalActual == 0.0) {
            totalActual = items.stream()
                    .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                    .mapToDouble(i -> (i.getEstimatedArea() != null && i.getEstimatedArea() > 0) ? i.getEstimatedArea() : 0.0)
                    .sum();
        }
        final Double finalArea = totalActual > 0 ? totalActual : null;

        return bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(bookingId).stream()
                .map(d -> {
                    BookingDetailDto dto = BookingDetailMapper.toDto(d);
                    dto.setActualArea(finalArea);
                    return dto;
                })
                .toList();
    }

    @Override
    public BookingDetailDto update(Long id, BookingDetailDto request, String username) {
        BookingDetail detail = getDetail(id);
        ensureSurveyorOrAdmin(detail.getBooking(), username);
        BookingDetailMapper.updateEntity(request, detail);
        return BookingDetailMapper.toDto(bookingDetailRepository.save(detail));
    }

    @Override
    public void delete(Long id) {
        bookingDetailRepository.delete(getDetail(id));
    }

    @Override
    public BookingDetailDto updateSurvey(Long id, BookingDetailDto request, List<MultipartFile> files, String actualAreas, Double actualArea, String username) {
        BookingDetail detail = bookingDetailRepository.findById(id).orElse(null);
        Booking booking;
        if (detail != null) {
            booking = detail.getBooking();
        } else {
            booking = bookingRepository.findById(id).orElseThrow(() ->
                    new IllegalArgumentException("Không tìm thấy đơn hàng hoặc biên bản khảo sát với ID: " + id));
            List<BookingDetail> details = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(booking.getId());
            if (!details.isEmpty()) {
                detail = details.get(0);
            } else {
                detail = BookingDetail.builder().booking(booking).build();
            }
        }

        ensureSurveyorOrAdmin(booking, username);

        if (request != null) {
            if (request.getSurveyNote() != null) detail.setSurveyNote(request.getSurveyNote());
            if (request.getMaterialNote() != null) detail.setMaterialNote(request.getMaterialNote());
            if (request.getSurveyMaterialsJson() != null) detail.setSurveyMaterialsJson(request.getSurveyMaterialsJson());
            if (request.getBaseMaterialCost() != null) detail.setBaseMaterialCost(request.getBaseMaterialCost());
            if (actualArea == null && request.getActualArea() != null) {
                actualArea = request.getActualArea();
            }
            if ((actualAreas == null || actualAreas.isBlank()) && request.getActualAreas() != null && !request.getActualAreas().isBlank()) {
                actualAreas = request.getActualAreas();
            }
        }
        detail.setSurveyImages(appendSurveyImages(detail, files));
        BookingDetail savedDetail = bookingDetailRepository.save(detail);

        // Cập nhật khối lượng/diện tích thực tế (actualArea) cho từng dịch vụ và tính giá trị dự toán đề xuất
        List<com.example.paintingservice.entity.BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(booking.getId());
        List<com.example.paintingservice.entity.BookingServiceItem> activeItems = serviceItems.stream()
                .filter(item -> !Boolean.TRUE.equals(item.getCancelled()))
                .collect(Collectors.toList());

        Map<Long, Double> areaByItemId = new HashMap<>();
        Map<Long, Double> areaByServiceId = new HashMap<>();

        if (actualAreas != null && !actualAreas.isBlank()) {
            parseActualAreas(actualAreas, activeItems, areaByItemId, areaByServiceId);
        }

        if (actualArea != null && actualArea > 0) {
            if (activeItems.size() == 1 && areaByItemId.isEmpty()) {
                areaByItemId.put(activeItems.get(0).getId(), actualArea);
            } else if (areaByItemId.isEmpty()) {
                for (com.example.paintingservice.entity.BookingServiceItem it : activeItems) {
                    areaByItemId.put(it.getId(), actualArea);
                }
            }
        }

        BigDecimal calculatedSuggestedTotal = BigDecimal.ZERO;
        for (com.example.paintingservice.entity.BookingServiceItem item : activeItems) {
            Double assignedArea = areaByItemId.get(item.getId());
            if (assignedArea == null && item.getService() != null) {
                assignedArea = areaByServiceId.get(item.getService().getId());
            }

            if (assignedArea != null && assignedArea > 0) {
                item.setActualArea(assignedArea);
            } else if (item.getActualArea() == null || item.getActualArea() <= 0) {
                if (item.getEstimatedArea() != null && item.getEstimatedArea() > 0) {
                    item.setActualArea(item.getEstimatedArea());
                }
            }

            BigDecimal unitPrice = (item.getService() != null && item.getService().getBasePrice() != null)
                    ? item.getService().getBasePrice()
                    : BigDecimal.ZERO;
            Double effectiveArea = item.getActualArea() != null && item.getActualArea() > 0
                    ? item.getActualArea()
                    : (item.getEstimatedArea() != null && item.getEstimatedArea() > 0 ? item.getEstimatedArea() : 1.0);

            BigDecimal itemPrice = unitPrice.multiply(BigDecimal.valueOf(effectiveArea)).setScale(0, RoundingMode.HALF_UP);
            item.setPrice(itemPrice);
            bookingServiceItemRepository.save(item);

            calculatedSuggestedTotal = calculatedSuggestedTotal.add(itemPrice);
        }

        // Bổ sung Tổng tiền vật tư sơn (baseMaterialCost) do Giám sát chọn vào Giá dự toán đề xuất
        if (savedDetail.getBaseMaterialCost() != null && savedDetail.getBaseMaterialCost() > 0) {
            calculatedSuggestedTotal = calculatedSuggestedTotal.add(BigDecimal.valueOf(savedDetail.getBaseMaterialCost()));
        }

        // Cập nhật giá trị dự toán đề xuất và chuyển trạng thái đơn sang WAITING_ADMIN_QUOTE
        booking.setSuggestedTotalPrice(calculatedSuggestedTotal);
        booking.setStatus(BookingStatus.WAITING_ADMIN_QUOTE);
        bookingRepository.save(booking);

        // Gửi thông báo cho Admin
        final BigDecimal finalSuggestedTotal = calculatedSuggestedTotal;
        userRepository.findAllByRole_Name("ROLE_ADMIN").forEach(admin -> {
            notificationService.save(Notification.builder()
                    .user(admin)
                    .title("Biên bản khảo sát đơn #" + booking.getId())
                    .content(String.format("Giám sát viên %s đã nộp biên bản khảo sát hiện trường đơn hàng #%d (Dự toán đề xuất: %,.0f VNĐ). Vui lòng duyệt báo giá gửi khách hàng.",
                            username, booking.getId(), finalSuggestedTotal.doubleValue()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build());
        });

        BookingDetailDto resultDto = BookingDetailMapper.toDto(savedDetail);
        double totalActual = activeItems.stream()
                .mapToDouble(it -> it.getActualArea() != null ? it.getActualArea() : 0.0)
                .sum();
        resultDto.setActualArea(totalActual > 0 ? totalActual : actualArea);
        return resultDto;
    }

    @Override
    public BookingDetailDto reportMaterialShortage(Long id, String materialShortage, String username) {
        if (materialShortage == null || materialShortage.isBlank()) throw new IllegalArgumentException("materialShortage must not be blank");
        BookingDetail detail = getDetail(id);
        Booking booking = detail.getBooking();
        if (!isAdmin(username) && !isSurveyor(booking, username) && !isTechnician(booking, username)) {
            throw new SecurityException("You are not assigned to this booking");
        }
        detail.setMaterialShortage(materialShortage.trim());
        return BookingDetailMapper.toDto(bookingDetailRepository.save(detail));
    }

    @Override
    public BookingDetailDto supervisorAccept(Long id, String username) {
        BookingDetail detail = getDetail(id);
        Booking booking = detail.getBooking();
        ensureSurveyorOrAdmin(booking, username);
        ensureReadyForAcceptance(booking);

        List<com.example.paintingservice.entity.BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(booking.getId());
        List<com.example.paintingservice.entity.BookingServiceItem> activeServiceItems = serviceItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(java.util.stream.Collectors.toList());

        if (!activeServiceItems.isEmpty()) {
            // Tự động hoàn thành thợ và đồng bộ supervisorAccepted cho tất cả các gói dịch vụ chưa hủy
            for (com.example.paintingservice.entity.BookingServiceItem item : activeServiceItems) {
                if (!Boolean.TRUE.equals(item.getTechnicianCompleted())) {
                    item.setTechnicianCompleted(true);
                    if (item.getTechnicianCompletedAt() == null) {
                        item.setTechnicianCompletedAt(LocalDateTime.now());
                    }
                }
                if (!Boolean.TRUE.equals(item.getSupervisorAccepted())) {
                    item.setSupervisorAccepted(true);
                    item.setSupervisorAcceptedAt(LocalDateTime.now());
                    if (item.getSupervisorNote() == null || item.getSupervisorNote().isBlank()) {
                        item.setSupervisorNote("Nghiệm thu đạt chuẩn kỹ thuật");
                    }
                }
                bookingServiceItemRepository.save(item);
            }
        }

        detail.setSupervisorAccepted(true);
        BookingDetail saved = bookingDetailRepository.save(detail);
        completeBookingWhenAllDetailsAccepted(booking);

        // Thông báo cho Admin
        userRepository.findAllByRole_Name("ROLE_ADMIN").forEach(admin -> {
            notificationService.save(Notification.builder()
                    .user(admin)
                    .title("Giám sát đã nghiệm thu đơn #" + booking.getId())
                    .content(String.format("Giám sát viên %s đã xác nhận nghiệm thu đạt chuẩn cho đơn hàng #%d.",
                            username, booking.getId()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build());
        });

        // Thông báo cho Khách hàng
        if (booking.getCustomer() != null) {
            notificationService.save(Notification.builder()
                    .user(booking.getCustomer())
                    .title("Giám sát đã nghiệm thu công trình #" + booking.getId())
                    .content(String.format("Giám sát viên %s đã hoàn tất nghiệm thu kỹ thuật cho toàn bộ công trình #%d. Kính mời quý khách kiểm tra thực tế và xác nhận nghiệm thu bàn giao.",
                            username, booking.getId()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build());
        }

        return BookingDetailMapper.toDto(saved);
    }

    @Override
    public BookingDetailDto customerAccept(Long id, String username) {
        BookingDetail detail = getDetail(id);
        Booking booking = detail.getBooking();
        if (!isAdmin(username) && !isCustomer(booking, username)) throw new SecurityException("You are not the customer of this booking");
        ensureReadyForAcceptance(booking);

        // BẮT BUỘC: Giám sát viên phải nghiệm thu đạt chuẩn xong thì khách hàng mới được nghiệm thu!
        if (!Boolean.TRUE.equals(detail.getSupervisorAccepted())) {
            throw new IllegalStateException("Giám sát viên chưa hoàn tất nghiệm thu kỹ thuật, khách hàng chưa thể nghiệm thu!");
        }

        List<com.example.paintingservice.entity.BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(booking.getId());
        List<com.example.paintingservice.entity.BookingServiceItem> activeServiceItems = serviceItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(java.util.stream.Collectors.toList());

        if (!activeServiceItems.isEmpty()) {
            boolean anySupervisorNotAccepted = activeServiceItems.stream().anyMatch(i -> !Boolean.TRUE.equals(i.getSupervisorAccepted()));
            if (anySupervisorNotAccepted) {
                throw new IllegalStateException("Giám sát viên chưa nghiệm thu đạt chuẩn cho tất cả các dịch vụ!");
            }
        }

        detail.setCustomerAccepted(true);
        BookingDetail saved = bookingDetailRepository.save(detail);
        completeBookingWhenAllDetailsAccepted(booking);

        // Thông báo cho Admin
        userRepository.findAllByRole_Name("ROLE_ADMIN").forEach(admin -> {
            notificationService.save(Notification.builder()
                    .user(admin)
                    .title("Khách hàng đã nghiệm thu đơn #" + booking.getId())
                    .content(String.format("Khách hàng %s đã xác nhận nghiệm thu hài lòng công trình #%d. Đơn chờ thanh toán tất toán 70%% còn lại.",
                            username, booking.getId()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build());
        });

        // Thông báo cho Thợ thi công
        if (booking.getTechnician() != null) {
            notificationService.save(Notification.builder()
                    .user(booking.getTechnician())
                    .title("Khách hàng đã nghiệm thu công trình #" + booking.getId())
                    .content(String.format("Khách hàng %s đã nghiệm thu hoàn tất công trình #%d của bạn. Chờ tất toán để nhận thù lao thi công.",
                            username, booking.getId()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build());
        }

        return BookingDetailMapper.toDto(saved);
    }

    private String appendSurveyImages(BookingDetail detail, List<MultipartFile> files) {
        List<String> urls = new ArrayList<>();
        if (detail.getSurveyImages() != null && !detail.getSurveyImages().isBlank()) urls.addAll(Arrays.asList(detail.getSurveyImages().split(",")));
        if (files == null || files.isEmpty()) return String.join(",", urls);
        try {
            for (MultipartFile file : files) {
                if (file != null && !file.isEmpty()) {
                    urls.add(cloudinaryService.uploadImage(file, "survey/booking-" + detail.getBooking().getId()));
                }
            }
            return String.join(",", urls);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not upload survey images", exception);
        }
    }

    private void completeBookingWhenAllDetailsAccepted(Booking booking) {
        List<BookingDetail> details = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(booking.getId());
        boolean anyBothAccepted = details.stream().anyMatch(detail -> Boolean.TRUE.equals(detail.getSupervisorAccepted()) && Boolean.TRUE.equals(detail.getCustomerAccepted()));
        if (anyBothAccepted) {
            if (booking.getPaymentStatus() == PaymentStatus.FULLY_PAID) {
                booking.setStatus(BookingStatus.COMPLETED);
                if (booking.getCompletedAt() == null) {
                    booking.setCompletedAt(LocalDateTime.now());
                }
            } else {
                booking.setStatus(BookingStatus.WAITING_FINAL_PAYMENT);
            }
            bookingRepository.save(booking);
        } else {
            // Khi Giám sát viên đã nghiệm thu đạt chuẩn nhưng khách chưa nghiệm thu
            boolean anySupervisorAccepted = details.stream().anyMatch(detail -> Boolean.TRUE.equals(detail.getSupervisorAccepted()));
            if (anySupervisorAccepted
                    && booking.getStatus() != BookingStatus.WORKER_COMPLETED
                    && booking.getStatus() != BookingStatus.COMPLETED
                    && booking.getStatus() != BookingStatus.WAITING_FINAL_PAYMENT) {
                booking.setStatus(BookingStatus.WORKER_COMPLETED);
                bookingRepository.save(booking);
            }
        }
    }

    private void ensureReadyForAcceptance(Booking booking) {
        if (booking.getStatus() == BookingStatus.WORKER_COMPLETED
                || booking.getStatus() == BookingStatus.PROCESSING
                || booking.getStatus() == BookingStatus.ASSIGNED
                || booking.getStatus() == BookingStatus.ACCEPTED
                || booking.getStatus() == BookingStatus.DEPOSIT_CONFIRMED
                || booking.getStatus() == BookingStatus.CONTRACT_APPROVED) {
            return;
        }
        throw new IllegalStateException("Đơn hàng chưa ở giai đoạn hoàn thành thi công để có thể nghiệm thu! (Trạng thái hiện tại: " + booking.getStatus() + ")");
    }

    private void ensureCanView(Booking booking, String username) {
        if (!isAdmin(username) && !isCustomer(booking, username) && !isSurveyor(booking, username) && !isTechnician(booking, username)) {
            throw new SecurityException("You do not have access to this booking detail");
        }
    }

    private void ensureSurveyorOrAdmin(Booking booking, String username) {
        if (!isAdmin(username) && !isSurveyor(booking, username)) {
            User user = userRepository.findByUsername(username).orElse(null);
            boolean isStaffOrSurveyor = user != null && user.getRole() != null &&
                    (user.getRole().getName().contains("SURVEYOR") || user.getRole().getName().contains("SUPERVISOR") || user.getRole().getName().contains("STAFF"));
            boolean isAssigned = isSurveyor(booking, username) ||
                    (booking.getPreferredSupervisor() != null && username.equals(booking.getPreferredSupervisor().getUsername()));
            if (!isStaffOrSurveyor && !isAssigned) {
                throw new SecurityException("Bạn không có quyền cập nhật biên bản khảo sát cho đơn hàng này");
            }
        }
    }

    private void parseActualAreas(String actualAreas, List<com.example.paintingservice.entity.BookingServiceItem> activeItems,
                                  Map<Long, Double> areaByItemId, Map<Long, Double> areaByServiceId) {
        String trimmed = actualAreas.trim();
        try {
            if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
                // Parse JSON array of objects: e.g. [{"serviceItemId": 1, "actualArea": 50}, ...]
                java.util.regex.Pattern objPattern = java.util.regex.Pattern.compile("\\{([^}]+)\\}");
                java.util.regex.Matcher objMatcher = objPattern.matcher(trimmed);
                int index = 0;
                while (objMatcher.find()) {
                    String objContent = objMatcher.group(1);
                    Long itemId = extractLongByPattern(objContent, "(?:serviceItemId|id)");
                    Long serviceId = extractLongByPattern(objContent, "serviceId");
                    Double areaVal = extractDoubleByPattern(objContent, "(?:actualArea|area|actual_area|estimatedArea)");

                    if (areaVal != null && areaVal > 0) {
                        if (itemId != null) {
                            areaByItemId.put(itemId, areaVal);
                        } else if (serviceId != null) {
                            areaByServiceId.put(serviceId, areaVal);
                        } else if (index < activeItems.size()) {
                            areaByItemId.put(activeItems.get(index).getId(), areaVal);
                        }
                    }
                    index++;
                }
            } else if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
                // Parse key-value map: e.g. {"42": 85.5, "43": "120", "single": 100}
                java.util.regex.Pattern kvPattern = java.util.regex.Pattern.compile("\"?([a-zA-Z0-9_]+)\"?\\s*:\\s*(?:\\{([^}]+)\\}|\"?([0-9.]+)\"?)");
                java.util.regex.Matcher kvMatcher = kvPattern.matcher(trimmed);
                while (kvMatcher.find()) {
                    String key = kvMatcher.group(1);
                    Double areaVal = null;
                    if (kvMatcher.group(3) != null) {
                        try {
                            areaVal = Double.valueOf(kvMatcher.group(3));
                        } catch (Exception ignored) {}
                    } else if (kvMatcher.group(2) != null) {
                        areaVal = extractDoubleByPattern(kvMatcher.group(2), "(?:actualArea|area|actual_area|estimatedArea)");
                    }
                    if (areaVal != null && areaVal > 0) {
                        if ("single".equalsIgnoreCase(key) || "total".equalsIgnoreCase(key)) {
                            if (activeItems.size() == 1) {
                                areaByItemId.put(activeItems.get(0).getId(), areaVal);
                            } else {
                                for (com.example.paintingservice.entity.BookingServiceItem it : activeItems) {
                                    areaByItemId.put(it.getId(), areaVal);
                                }
                            }
                        } else {
                            try {
                                Long keyId = Long.valueOf(key);
                                areaByItemId.put(keyId, areaVal);
                            } catch (Exception ignored) {}
                        }
                    }
                }
            } else if (trimmed.contains(",")) {
                String[] parts = trimmed.split(",");
                for (int i = 0; i < parts.length && i < activeItems.size(); i++) {
                    try {
                        areaByItemId.put(activeItems.get(i).getId(), Double.valueOf(parts[i].trim()));
                    } catch (Exception ignored) {}
                }
            } else {
                try {
                    Double val = Double.valueOf(trimmed);
                    if (activeItems.size() == 1) {
                        areaByItemId.put(activeItems.get(0).getId(), val);
                    }
                } catch (Exception ignored) {}
            }
        } catch (Exception e) {
            log.warn("Không thể parse actualAreas: {}", actualAreas, e);
        }
    }

    private Long extractLongByPattern(String text, String keyPattern) {
        java.util.regex.Pattern p = java.util.regex.Pattern.compile("\"?" + keyPattern + "\"??\\s*[:=]\\s*\"?(\\d+)\"?");
        java.util.regex.Matcher m = p.matcher(text);
        if (m.find()) {
            try {
                return Long.valueOf(m.group(1));
            } catch (Exception ignored) {}
        }
        return null;
    }

    private Double extractDoubleByPattern(String text, String keyPattern) {
        java.util.regex.Pattern p = java.util.regex.Pattern.compile("\"?" + keyPattern + "\"??\\s*[:=]\\s*\"?([0-9.]+)\"?");
        java.util.regex.Matcher m = p.matcher(text);
        if (m.find()) {
            try {
                return Double.valueOf(m.group(1));
            } catch (Exception ignored) {}
        }
        return null;
    }

    private boolean isAdmin(String username) {
        return userRepository.findByUsername(username)
                .map(User::getRole)
                .map(role -> role.getName() != null && role.getName().toUpperCase().contains("ADMIN"))
                .orElse(false);
    }

    private boolean isCustomer(Booking booking, String username) { return booking.getCustomer() != null && username.equals(booking.getCustomer().getUsername()); }
    private boolean isSurveyor(Booking booking, String username) { return booking.getSurveyor() != null && username.equals(booking.getSurveyor().getUsername()); }
    private boolean isTechnician(Booking booking, String username) {
        if (booking.getTechnician() != null && username.equals(booking.getTechnician().getUsername())) {
            return true;
        }
        if (booking.getPreferredTechnician() != null && username.equals(booking.getPreferredTechnician().getUsername())) {
            return true;
        }
        List<com.example.paintingservice.entity.BookingServiceItem> items = bookingServiceItemRepository.findByBookingId(booking.getId());
        return items != null && items.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()) && i.getTechnician() != null)
                .anyMatch(i -> username.equals(i.getTechnician().getUsername()));
    }
    private BookingDetail getDetail(Long id) { return bookingDetailRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Booking detail not found: " + id)); }
    private Booking getBooking(Long id) { return bookingRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Booking not found: " + id)); }
    private Long requiredBookingId(BookingDetailDto request) { if (request == null || request.getBookingId() == null) throw new IllegalArgumentException("bookingId is required"); return request.getBookingId(); }
}
