package com.example.paintingservice.service.impl;

import com.example.paintingservice.constant.AppConstants;
import com.example.paintingservice.dto.BookingDto;
import com.example.paintingservice.entity.*;
import com.example.paintingservice.enums.BookingStatus;
import com.example.paintingservice.enums.PaymentStatus;
import com.example.paintingservice.mapper.BookingMapper;
import com.example.paintingservice.repository.BookingRepository;
import com.example.paintingservice.repository.UserRepository;
import com.example.paintingservice.repository.ContractRepository;
import com.example.paintingservice.repository.BookingDetailRepository;
import com.example.paintingservice.repository.PaymentRepository;
import com.example.paintingservice.repository.BookingServiceItemRepository;
import com.example.paintingservice.repository.ServiceEntityRepository;
import com.example.paintingservice.repository.StaffProfileRepository;
import com.example.paintingservice.service.BaseServiceImpl;
import com.example.paintingservice.service.BookingService;
import com.example.paintingservice.service.BookingDispatchService;
import com.example.paintingservice.service.BookingNotificationService;
import com.example.paintingservice.service.ContractGenerationService;
import com.example.paintingservice.service.CloudinaryService;
import com.example.paintingservice.service.NotificationService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Điều phối viên chính cho thực thể Đơn hàng (Booking Orchestration Facade).
 * Tuân thủ Single Responsibility Principle:
 * - Điều phối vòng đời Đơn hàng & Quản lý giao dịch (@Transactional).
 * - Ủy thác thuật toán phân công nhân sự sang {@link BookingDispatchService}.
 * - Ủy thác thông báo đa kênh sang {@link BookingNotificationService}.
 * - Ủy thác sinh văn bản hợp đồng sang {@link ContractGenerationService}.
 */
@Service
@Slf4j
public class BookingServiceImpl extends BaseServiceImpl<Booking, Long> implements BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final ContractRepository contractRepository;
    private final BookingDetailRepository bookingDetailRepository;
    private final PaymentRepository paymentRepository;
    private final BookingDispatchService bookingDispatchService;
    private final BookingNotificationService bookingNotificationService;
    private final ContractGenerationService contractGenerationService;
    private final CloudinaryService cloudinaryService;
    private final BookingServiceItemRepository bookingServiceItemRepository;
    private final ServiceEntityRepository serviceEntityRepository;
    private final StaffProfileRepository staffProfileRepository;
    private final NotificationService notificationService;

    public BookingServiceImpl(
            BookingRepository bookingRepository,
            UserRepository userRepository,
            ContractRepository contractRepository,
            BookingDetailRepository bookingDetailRepository,
            PaymentRepository paymentRepository,
            BookingDispatchService bookingDispatchService,
            BookingNotificationService bookingNotificationService,
            ContractGenerationService contractGenerationService,
            CloudinaryService cloudinaryService,
            BookingServiceItemRepository bookingServiceItemRepository,
            ServiceEntityRepository serviceEntityRepository,
            StaffProfileRepository staffProfileRepository,
            NotificationService notificationService) {
        super(bookingRepository);
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.contractRepository = contractRepository;
        this.bookingDetailRepository = bookingDetailRepository;
        this.paymentRepository = paymentRepository;
        this.bookingDispatchService = bookingDispatchService;
        this.bookingNotificationService = bookingNotificationService;
        this.contractGenerationService = contractGenerationService;
        this.cloudinaryService = cloudinaryService;
        this.bookingServiceItemRepository = bookingServiceItemRepository;
        this.serviceEntityRepository = serviceEntityRepository;
        this.staffProfileRepository = staffProfileRepository;
        this.notificationService = notificationService;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto createBooking(BookingDto dto, String currentUsername) {
        User currentUser = userRepository.findByUsername(currentUsername).orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));

        if (!isAdmin && currentUser != null && !currentUser.getId().equals(dto.getCustomerId())) {
            throw new RuntimeException("Bạn không có quyền tạo đơn hàng cho tài khoản khác");
        }

        Booking entity = BookingMapper.toEntity(dto);
        // Đảm bảo miễn phí khảo sát 0đ
        entity.setSurveyFee(BigDecimal.ZERO);
        if (entity.getTotalAmount() == null) {
            entity.setTotalAmount(BigDecimal.ZERO);
        }

        // Lưu danh sách các dịch vụ chọn trong đơn & thợ phân công tương ứng (Quan hệ N
        // - N)
        List<BookingServiceItem> items = new ArrayList<>();
        if (dto.getBookingServices() != null && !dto.getBookingServices().isEmpty()) {
            for (com.example.paintingservice.dto.BookingServiceItemDto itemDto : dto.getBookingServices()) {
                if (itemDto.getServiceId() != null) {
                    ServiceEntity se = serviceEntityRepository.findById(itemDto.getServiceId()).orElse(null);
                    if (se != null) {
                        User tech = null;
                        if (itemDto.getTechnicianId() != null) {
                            tech = userRepository.findById(itemDto.getTechnicianId()).orElse(null);
                        }
                        BookingServiceItem item = BookingServiceItem.builder()
                                .booking(entity)
                                .service(se)
                                .technician(tech)
                                .price(se.getBasePrice() != null ? se.getBasePrice() : BigDecimal.ZERO)
                                .estimatedArea(itemDto.getEstimatedArea())
                                .note(itemDto.getNote())
                                .build();
                        items.add(item);
                    }
                }
            }
        } else {
            List<Long> sIds = dto.getServiceIds();
            if (sIds == null || sIds.isEmpty()) {
                if (dto.getServiceId() != null) {
                    sIds = List.of(dto.getServiceId());
                }
            }
            if (sIds != null && !sIds.isEmpty()) {
                List<ServiceEntity> services = serviceEntityRepository.findAllById(sIds);
                User prefTech = dto.getPreferredTechnicianId() != null
                        ? userRepository.findById(dto.getPreferredTechnicianId()).orElse(null)
                        : null;
                boolean isFirstItem = true;
                for (ServiceEntity se : services) {
                    User itemTech = (isFirstItem && prefTech != null) ? prefTech : null;
                    BookingServiceItem item = BookingServiceItem.builder()
                            .booking(entity)
                            .service(se)
                            .technician(itemTech)
                            .price(se.getBasePrice() != null ? se.getBasePrice() : BigDecimal.ZERO)
                            .build();
                    items.add(item);
                    isFirstItem = false;
                }
            }
        }

        if (!items.isEmpty()) {
            // Gán preferredTechnician hoặc technician cho đơn nếu có thợ được chọn
            User firstTech = items.stream().map(BookingServiceItem::getTechnician).filter(Objects::nonNull).findFirst()
                    .orElse(null);
            if (firstTech != null) {
                if (entity.getTechnician() == null) {
                    entity.setTechnician(firstTech);
                }
                if (entity.getPreferredTechnician() == null) {
                    entity.setPreferredTechnician(firstTech);
                }
            }
            entity.setBookingServices(items);
        }

        // Tự động phân công Giám sát viên phù hợp nhất (Smart Auto-Dispatch)
        User autoSupervisor = bookingDispatchService.autoAssignSupervisor(entity);

        if (autoSupervisor != null) {
            entity.setSurveyor(autoSupervisor);
            entity.setStatus(BookingStatus.SURVEY_ASSIGNED);
        } else {
            if (entity.getSurveyor() != null) {
                User s = userRepository.findById(entity.getSurveyor().getId()).orElse(null);
                boolean validSup = s != null && s.getRole() != null &&
                        (Role.ROLE_SURVEYOR.equalsIgnoreCase(s.getRole().getName())
                                || "ROLE_SUPERVISOR".equalsIgnoreCase(s.getRole().getName()));
                if (!validSup) {
                    entity.setSurveyor(null);
                }
            }
            if (entity.getSurveyor() != null) {
                entity.setStatus(BookingStatus.SURVEY_ASSIGNED);
            } else if (entity.getStatus() == null) {
                entity.setStatus(BookingStatus.PENDING);
            }
        }

        Booking saved = bookingRepository.save(entity);
        if (!items.isEmpty()) {
            for (BookingServiceItem item : items) {
                item.setBooking(saved);
            }
            List<BookingServiceItem> savedItems = bookingServiceItemRepository.saveAll(items);
            // Cập nhật collection in-place để tránh orphanRemoval error
            saved.getBookingServices().clear();
            saved.getBookingServices().addAll(savedItems);
        }

        // Gửi thông báo sự kiện tạo đơn
        bookingNotificationService.notifyBookingCreated(saved, autoSupervisor);

        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto updateBooking(Long id, BookingDto dto, String currentUsername) {
        Booking old = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));

        User currentUser = userRepository.findByUsername(currentUsername)
                .or(() -> userRepository.findByEmailIgnoreCase(currentUsername))
                .orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));

        boolean isCustomer = currentUser != null && old.getCustomer() != null
                && (old.getCustomer().getId().equals(currentUser.getId())
                        || (old.getCustomer().getUsername() != null
                                && old.getCustomer().getUsername().equalsIgnoreCase(currentUser.getUsername()))
                        || (old.getCustomer().getEmail() != null
                                && old.getCustomer().getEmail().equalsIgnoreCase(currentUser.getEmail())));

        boolean isSurveyor = currentUser != null && old.getSurveyor() != null
                && (old.getSurveyor().getId().equals(currentUser.getId())
                        || (old.getSurveyor().getUsername() != null
                                && old.getSurveyor().getUsername().equalsIgnoreCase(currentUser.getUsername()))
                        || (old.getSurveyor().getEmail() != null
                                && old.getSurveyor().getEmail().equalsIgnoreCase(currentUser.getEmail())));

        if (!isAdmin) {
            if (!isCustomer && !isSurveyor) {
                throw new SecurityException("Bạn không có quyền cập nhật đơn hàng này");
            }

            // Bảo vệ các trường tài chính: phi-Admin không được sửa
            dto.setTotalAmount(old.getTotalAmount());
            dto.setDepositAmount(old.getDepositAmount());
            dto.setRemainingAmount(old.getRemainingAmount());
            dto.setSurveyFee(old.getSurveyFee());
            dto.setPaymentStatus(old.getPaymentStatus());

            // Bảo vệ thông tin phân công nhân sự
            dto.setCustomerId(old.getCustomer() != null ? old.getCustomer().getId() : null);
            dto.setSurveyorId(old.getSurveyor() != null ? old.getSurveyor().getId() : null);
            dto.setSupervisorId(old.getSurveyor() != null ? old.getSurveyor().getId() : null);
            dto.setTechnicianId(old.getTechnician() != null ? old.getTechnician().getId() : null);
            dto.setPreferredSupervisorId(
                    old.getPreferredSupervisor() != null ? old.getPreferredSupervisor().getId() : null);

            // Cho phép khách hàng chọn Đội thợ ưu tiên khi duyệt báo giá (khi thợ chưa được
            // gán chính thức)
            if (isCustomer && old.getTechnician() == null) {
                // Giữ nguyên dto.getPreferredTechnicianId() do khách chọn
            } else {
                dto.setPreferredTechnicianId(
                        old.getPreferredTechnician() != null ? old.getPreferredTechnician().getId() : null);
            }

            // Kiểm soát chuyển trạng thái: chỉ cho phép hủy đơn hợp lệ
            if (dto.getStatus() != null && dto.getStatus() != old.getStatus()) {
                if (dto.getStatus() == BookingStatus.CANCELLED) {
                    boolean customerCanCancel = isCustomer && (old.getStatus() == BookingStatus.PENDING
                            || old.getStatus() == BookingStatus.SURVEY_ASSIGNED
                            || old.getStatus() == BookingStatus.SURVEY_REJECTED
                            || old.getStatus() == BookingStatus.ACCEPTED);
                    boolean surveyorCanCancel = isSurveyor && old.getStatus() == BookingStatus.SURVEY_ASSIGNED;
                    if (!customerCanCancel && !surveyorCanCancel) {
                        throw new RuntimeException(
                                "Không thể hủy đơn hàng ở trạng thái hiện tại (" + old.getStatus() + ")");
                    }
                } else {
                    dto.setStatus(old.getStatus());
                }
            } else {
                dto.setStatus(old.getStatus());
            }
        }

        boolean statusChanged = old.getStatus() != dto.getStatus();
        boolean technicianChanged = (old.getTechnician() == null && dto.getTechnicianId() != null) ||
                (old.getTechnician() != null && dto.getTechnicianId() == null) ||
                (old.getTechnician() != null && dto.getTechnicianId() != null
                        && !old.getTechnician().getId().equals(dto.getTechnicianId()));

        boolean detailsChanged = !Objects.equals(old.getAppointmentDate(), dto.getAppointmentDate()) ||
                !Objects.equals(old.getAppointmentTime(), dto.getAppointmentTime()) ||
                !Objects.equals(old.getAddress(), dto.getAddress()) ||
                !Objects.equals(old.getDescription(), dto.getDescription());

        dto.setId(id);
        BookingMapper.updateEntity(dto, old);

        // Cập nhật phân công đội thợ cho từng gói dịch vụ nếu có truyền kèm
        if (dto.getBookingServices() != null && !dto.getBookingServices().isEmpty()) {
            for (com.example.paintingservice.dto.BookingServiceItemDto itemDto : dto.getBookingServices()) {
                if (itemDto.getId() != null) {
                    BookingServiceItem existing = bookingServiceItemRepository.findById(itemDto.getId()).orElse(null);
                    if (existing != null && existing.getBooking() != null && existing.getBooking().getId().equals(id)) {
                        if (itemDto.getTechnicianId() != null) {
                            User tech = userRepository.findById(itemDto.getTechnicianId()).orElse(null);
                            existing.setTechnician(tech);
                        }
                        if (itemDto.getEstimatedArea() != null)
                            existing.setEstimatedArea(itemDto.getEstimatedArea());
                        if (itemDto.getPrice() != null)
                            existing.setPrice(itemDto.getPrice());
                        if (itemDto.getNote() != null)
                            existing.setNote(itemDto.getNote());
                        bookingServiceItemRepository.save(existing);
                    }
                } else if (itemDto.getServiceId() != null && old.getBookingServices() != null) {
                    for (BookingServiceItem existing : old.getBookingServices()) {
                        if (existing.getService() != null
                                && existing.getService().getId().equals(itemDto.getServiceId())) {
                            if (itemDto.getTechnicianId() != null) {
                                User tech = userRepository.findById(itemDto.getTechnicianId()).orElse(null);
                                existing.setTechnician(tech);
                            }
                            bookingServiceItemRepository.save(existing);
                            break;
                        }
                    }
                }
            }
        }

        Booking updated = bookingRepository.save(old);

        // Gửi thông báo cập nhật đơn hàng
        bookingNotificationService.notifyBookingUpdated(old, dto, currentUsername, statusChanged, detailsChanged,
                technicianChanged);

        return BookingMapper.toDto(updated);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteBooking(Long id, String currentUsername) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));

        User currentUser = userRepository.findByUsername(currentUsername).orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));

        if (!isAdmin) {
            throw new SecurityException("Chỉ Quản trị viên (Admin) mới có quyền xóa đơn hàng");
        }

        bookingNotificationService.notifyBookingDeleted(booking, currentUsername);

        bookingRepository.deleteById(id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto assignSupervisor(Long bookingId, Long supervisorUserId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        boolean canChangeSupervisor = booking.getStatus() == BookingStatus.PENDING
                || booking.getStatus() == BookingStatus.SURVEY_ASSIGNED
                || booking.getStatus() == BookingStatus.ACCEPTED;

        if (!canChangeSupervisor) {
            throw new RuntimeException(
                    "Giám sát đã hoàn thành khảo sát và gửi báo cáo cho Admin. Không thể thay đổi giám sát viên nữa.");
        }

        User supervisor = userRepository.findById(supervisorUserId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy giám sát viên #" + supervisorUserId));

        // Kiểm tra chặt chẽ: Phải là Giám sát viên (ROLE_SURVEYOR)
        boolean isSupervisor = supervisor.getRole() != null &&
                (Role.ROLE_SURVEYOR.equalsIgnoreCase(supervisor.getRole().getName())
                        || "ROLE_SUPERVISOR".equalsIgnoreCase(supervisor.getRole().getName()));
        if (!isSupervisor) {
            throw new RuntimeException("Nhân viên @" + supervisor.getUsername()
                    + " không phải là Giám sát viên (ROLE_SURVEYOR), không thể phân công khảo sát!");
        }

        User previousSupervisor = booking.getSurveyor();

        booking.setSurveyor(supervisor);
        booking.setStatus(BookingStatus.SURVEY_ASSIGNED);
        Booking saved = bookingRepository.save(booking);

        bookingNotificationService.notifySupervisorAssigned(booking, supervisor, previousSupervisor);

        return BookingMapper.toDto(saved);
    }

    @Override
    public List<Booking> findAllBySurveyor_Id(Long surveyorId) {
        return bookingRepository.findAllBySurveyor_Id(surveyorId);
    }

    @Override
    public List<Booking> findSurveyJobsForStaff(Long staffId) {
        return bookingRepository.findSurveyJobsForStaff(staffId);
    }

    @Override
    public List<Booking> findAllOrderByIdDesc() {
        return bookingRepository.findAllOrderByIdDesc();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> sendQuote(Long id, Map<String, Object> payload) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));

        boolean isFirstQuote = booking.getStatus() == BookingStatus.WAITING_ADMIN_QUOTE;
        boolean isReQuote = booking.getStatus() == BookingStatus.WAITING_CUSTOMER_SIGNATURE;

        if (!isFirstQuote && !isReQuote) {
            throw new RuntimeException("Đơn hàng không ở trạng thái có thể gửi/cập nhật báo giá");
        }

        BigDecimal total = null;
        if (payload.get("totalAmount") != null && !payload.get("totalAmount").toString().isBlank()) {
            total = new BigDecimal(payload.get("totalAmount").toString());
        } else if (booking.getSuggestedTotalPrice() != null
                && booking.getSuggestedTotalPrice().compareTo(BigDecimal.ZERO) > 0) {
            total = booking.getSuggestedTotalPrice();
        } else {
            // Lấy tổng giá của các hạng mục active
            List<BookingServiceItem> activeItems = booking.getBookingServices() != null
                    ? booking.getBookingServices().stream().filter(i -> !Boolean.TRUE.equals(i.getCancelled())).toList()
                    : List.of();
            BigDecimal sum = activeItems.stream()
                    .map(i -> i.getPrice() != null ? i.getPrice() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (sum.compareTo(BigDecimal.ZERO) > 0) {
                total = sum;
            } else {
                throw new RuntimeException(
                        "Thiếu thông tin tổng báo giá và chưa có giá trị dự toán đề xuất từ Giám sát");
            }
        }

        // Hỗ trợ Admin duyệt hoặc chỉnh chiết khấu (%) hoặc số tiền giảm trực tiếp
        BigDecimal discountPct = null;
        if (payload.get("discountPercentage") != null && !payload.get("discountPercentage").toString().isBlank()) {
            discountPct = new BigDecimal(payload.get("discountPercentage").toString());
        } else if (payload.get("discountRate") != null && !payload.get("discountRate").toString().isBlank()) {
            discountPct = new BigDecimal(payload.get("discountRate").toString());
        } else if (payload.get("discount") != null && !payload.get("discount").toString().isBlank()) {
            discountPct = new BigDecimal(payload.get("discount").toString());
        }

        if (discountPct != null && discountPct.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal discountVal = total.multiply(discountPct).divide(BigDecimal.valueOf(100), 0,
                    RoundingMode.HALF_UP);
            total = total.subtract(discountVal);
        } else if (payload.get("discountAmount") != null && !payload.get("discountAmount").toString().isBlank()) {
            BigDecimal discountVal = new BigDecimal(payload.get("discountAmount").toString());
            if (discountVal.compareTo(BigDecimal.ZERO) > 0) {
                total = total.subtract(discountVal);
            }
        }

        BigDecimal deposit;
        if (payload.get("depositAmount") != null && !payload.get("depositAmount").toString().isBlank()) {
            deposit = new BigDecimal(payload.get("depositAmount").toString());
        } else {
            deposit = com.example.paintingservice.util.FinancialCalculationHelper.calculateDepositAmount(total);
        }

        if (total.compareTo(BigDecimal.ZERO) <= 0 || deposit.compareTo(BigDecimal.ZERO) < 0
                || deposit.compareTo(total) > 0) {
            throw new RuntimeException("Số tiền báo giá không hợp lệ");
        }

        Integer estimatedDays = 3;
        if (payload.get("estimatedDays") != null && !payload.get("estimatedDays").toString().isBlank()) {
            try {
                estimatedDays = Integer.parseInt(payload.get("estimatedDays").toString());
            } catch (Exception ignored) {
            }
        }
        Integer warrantyYears = 2;
        if (payload.get("warrantyYears") != null && !payload.get("warrantyYears").toString().isBlank()) {
            try {
                warrantyYears = Integer.parseInt(payload.get("warrantyYears").toString());
            } catch (Exception ignored) {
            }
        }

        booking.setTotalAmount(total);
        booking.setDepositAmount(deposit);
        booking.setRemainingAmount(total.subtract(deposit));
        booking.setEstimatedDays(estimatedDays);
        booking.setWarrantyYears(warrantyYears);
        booking.setPaymentStatus(PaymentStatus.UNPAID);
        booking.setStatus(BookingStatus.WAITING_CUSTOMER_SIGNATURE);
        booking.setQuoteExpiresAt(LocalDateTime.now().plusDays(AppConstants.QUOTE_EXPIRY_DAYS));

        // Cập nhật chi tiết dự toán cho từng loại dịch vụ nếu có
        Object serviceItemsObj = payload.get("serviceItems");
        if (serviceItemsObj instanceof List<?> itemList && !itemList.isEmpty()) {
            for (Object obj : itemList) {
                if (obj instanceof Map<?, ?> itemMap) {
                    Object itemIdObj = itemMap.get("id");
                    if (itemIdObj != null) {
                        Long itemId = Long.valueOf(itemIdObj.toString());
                        BigDecimal itemPrice = null;
                        if (itemMap.get("price") != null && !itemMap.get("price").toString().isBlank()) {
                            itemPrice = new BigDecimal(itemMap.get("price").toString());
                        }

                        // Cập nhật trực tiếp trên items trong collection bookingServices của booking
                        if (booking.getBookingServices() != null) {
                            for (BookingServiceItem bi : booking.getBookingServices()) {
                                if (bi.getId() != null && bi.getId().equals(itemId)) {
                                    if (itemPrice != null) {
                                        bi.setPrice(itemPrice);
                                    }
                                }
                            }
                        }

                        // Cập nhật qua repository (bỏ qua item đã bị hủy)
                        BookingServiceItem item = bookingServiceItemRepository.findById(itemId).orElse(null);
                        if (item != null && item.getBooking().getId().equals(id)
                                && !Boolean.TRUE.equals(item.getCancelled())) {
                            if (itemPrice != null) {
                                item.setPrice(itemPrice);
                            }
                            bookingServiceItemRepository.save(item);
                        }
                    }
                }
            }
        }

        // Nếu chỉ còn 1 dịch vụ chưa hủy và chưa có giá, gán giá bằng total
        List<BookingServiceItem> activeServiceItems = booking.getBookingServices() != null
                ? booking.getBookingServices().stream()
                        .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                        .collect(java.util.stream.Collectors.toList())
                : java.util.List.of();

        if (activeServiceItems.size() == 1) {
            BookingServiceItem onlyItem = activeServiceItems.get(0);
            if (onlyItem.getPrice() == null || onlyItem.getPrice().compareTo(BigDecimal.ZERO) == 0) {
                onlyItem.setPrice(total);
            }
        }

        // Lưu vết lịch sử thương lượng qua ContractGenerationService
        String updatedDescription = contractGenerationService.archiveNegotiationToDescription(booking.getDescription(),
                total);
        booking.setDescription(updatedDescription);

        bookingRepository.save(booking);

        List<BookingDetail> details = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(id);

        // Tạo văn bản hợp đồng thông qua ContractGenerationService
        String contractText = contractGenerationService.generateContractContent(booking, total, deposit, estimatedDays,
                warrantyYears, details);

        Contract contract = contractRepository.findByBookingId(id).orElseGet(() -> Contract.builder()
                .booking(booking)
                .contractCode("HD-" + id + "-" + System.currentTimeMillis())
                .createdAt(LocalDateTime.now())
                .customerSigned(false)
                .adminSigned(false)
                .build());

        // Reset customer signature if re-quoting after negotiation
        if (isReQuote) {
            contract.setCustomerSigned(false);
            contract.setCustomerSignedAt(null);
            contract.setCustomerSignatureImg(null);
        }

        // Hướng 3: Admin ký duyệt hợp đồng trước khi gửi báo giá cho khách (Pre-signed
        // contract)
        String adminSignature = payload.get("adminSignatureImg") != null
                ? payload.get("adminSignatureImg").toString()
                : (payload.get("adminSignature") != null ? payload.get("adminSignature").toString() : null);

        if (adminSignature != null && !adminSignature.isBlank()) {
            String uploadedUrl;
            if (adminSignature.startsWith("http://") || adminSignature.startsWith("https://")) {
                uploadedUrl = adminSignature;
            } else {
                String folder = AppConstants.FOLDER_CONTRACT_SIGNATURES + "/" + booking.getId();
                uploadedUrl = cloudinaryService.uploadBase64(adminSignature, folder);
            }
            contract.setAdminSignatureImg(uploadedUrl);
            contract.setAdminSigned(true);
            contract.setAdminSignedAt(LocalDateTime.now());
        } else if (contract.getAdminSignatureImg() != null && !contract.getAdminSignatureImg().isBlank()) {
            contract.setAdminSigned(true);
            if (contract.getAdminSignedAt() == null) {
                contract.setAdminSignedAt(LocalDateTime.now());
            }
        }

        contract.setContent(contractText);
        contractRepository.save(contract);

        bookingNotificationService.notifyQuoteSent(booking, total, isReQuote);

        String msg = isReQuote ? "Đã cập nhật báo giá mới và thông báo cho khách hàng"
                : "Đã gửi báo giá và tạo hợp đồng cho khách ký";
        return Map.of("message", msg);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> confirmDeposit(Long id, Map<String, String> payload) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));

        if (booking.getQuoteExpiresAt() != null && java.time.LocalDateTime.now().isAfter(booking.getQuoteExpiresAt())) {
            throw new RuntimeException(
                    "Báo giá đã hết hạn hiệu lực (quá 7 ngày kể từ khi Admin gửi báo giá). Không thể xác nhận đặt cọc!");
        }

        Contract contract = contractRepository.findByBookingId(id).orElseGet(() -> Contract.builder()
                .booking(booking)
                .contractCode("HD-" + id + "-" + System.currentTimeMillis())
                .createdAt(LocalDateTime.now())
                .customerSigned(true)
                .build());

        String signature = payload != null
                ? (payload.get("adminSignatureImg") != null ? payload.get("adminSignatureImg")
                        : payload.get("adminSignature"))
                : null;
        contract.setAdminSigned(true);
        if (contract.getAdminSignedAt() == null) {
            contract.setAdminSignedAt(LocalDateTime.now());
        }
        if (signature != null && !signature.isBlank()) {
            String signatureUrl;
            if (signature.startsWith("http://") || signature.startsWith("https://")) {
                signatureUrl = signature;
            } else {
                signatureUrl = cloudinaryService.uploadBase64(
                        signature,
                        AppConstants.FOLDER_CONTRACT_SIGNATURES + "/" + booking.getId());
            }
            contract.setAdminSignatureImg(signatureUrl);
        }
        contractRepository.save(contract);

        booking.setStatus(BookingStatus.DEPOSIT_CONFIRMED);
        booking.setPaymentStatus(PaymentStatus.DEPOSIT_PAID);
        // Khởi tạo lazy collection bookingServices trước khi save để tránh
        // orphanRemoval error
        if (booking.getBookingServices() != null) {
            booking.getBookingServices().size(); // force init PersistentBag
        }
        bookingRepository.save(booking);

        List<Payment> payments = paymentRepository.findAllByBooking_IdOrderByIdDesc(booking.getId());
        boolean hasDepositPayment = false;
        for (Payment p : payments) {
            if ("DEPOSIT".equalsIgnoreCase(p.getPaymentType())) {
                p.setPaymentStatus(PaymentStatus.DEPOSIT_PAID);
                p.setPaidAt(LocalDateTime.now());
                paymentRepository.save(p);
                hasDepositPayment = true;
            }
        }

        if (!hasDepositPayment) {
            BigDecimal depositAmount = booking.getDepositAmount() != null
                    && booking.getDepositAmount().compareTo(BigDecimal.ZERO) > 0
                            ? booking.getDepositAmount()
                            : (booking.getTotalAmount() != null
                                    ? booking.getTotalAmount().multiply(AppConstants.DEPOSIT_RATE)
                                    : BigDecimal.ZERO);
            Payment newPayment = Payment.builder()
                    .booking(booking)
                    .amount(depositAmount)
                    .paymentMethod("VNPAY_SANDBOX")
                    .paymentType("DEPOSIT")
                    .paymentStatus(PaymentStatus.DEPOSIT_PAID)
                    .transactionCode("VNPAY-CONFIRMED-" + booking.getId() + "-" + System.currentTimeMillis())
                    .paidAt(LocalDateTime.now())
                    .build();
            paymentRepository.save(newPayment);
        }

        // Tự động phân công thợ thi công thông minh qua BookingDispatchService
        User autoWorker = bookingDispatchService.handleWorkerAutoAssignmentAfterDeposit(booking);

        bookingNotificationService.notifyDepositConfirmed(booking, autoWorker);

        String successMessage = autoWorker != null
                ? String.format("Đã xác nhận tiền cọc, Admin ký hợp đồng & tự động phân công đội thợ @%s thành công!",
                        autoWorker.getUsername())
                : "Đã xác nhận tiền cọc và Admin đã ký duyệt hợp đồng thành công!";

        return Map.of(
                "message", successMessage,
                "bookingStatus", booking.getStatus(),
                "adminSigned", true);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> assignTeam(Long id, Long technicianId) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));

        if (booking.getStatus() == BookingStatus.PROCESSING ||
                booking.getStatus() == BookingStatus.WORKER_COMPLETED ||
                booking.getStatus() == BookingStatus.WAITING_FINAL_PAYMENT ||
                booking.getStatus() == BookingStatus.COMPLETED ||
                booking.getStatus() == BookingStatus.PAID_TO_STAFF) {
            throw new RuntimeException(
                    "Công trình đã bắt đầu thi công hoặc đã hoàn thành, không thể thay đổi đội thợ!");
        }

        Contract contract = contractRepository.findByBookingId(id).orElse(null);
        if (contract == null || !Boolean.TRUE.equals(contract.getAdminSigned())) {
            throw new RuntimeException(
                    "Admin chưa ký hợp đồng! Vui lòng ký duyệt hợp đồng và xác nhận cọc trước khi phân công đội thợ thi công.");
        }

        if (!Boolean.TRUE.equals(contract.getCustomerSigned())) {
            throw new RuntimeException("Khách hàng chưa ký hợp đồng! Chưa thể phân công thợ thi công.");
        }

        User technician = userRepository.findById(technicianId)
                .orElseThrow(() -> new RuntimeException("Kỹ thuật viên không tồn tại #" + technicianId));

        // Kiểm tra chặt chẽ: Không được gán Giám sát viên vào vai trò Thợ kỹ thuật thi
        // công
        boolean isSupervisor = technician.getRole() != null &&
                (Role.ROLE_SURVEYOR.equalsIgnoreCase(technician.getRole().getName())
                        || "ROLE_SUPERVISOR".equalsIgnoreCase(technician.getRole().getName()));
        if (isSupervisor) {
            throw new RuntimeException("Nhân sự @" + technician.getUsername()
                    + " là Giám sát viên, không thể phân công vào vai trò Thợ kỹ thuật thi công!");
        }

        booking.setTechnician(technician);
        booking.setStatus(BookingStatus.ASSIGNED);
        bookingRepository.save(booking);

        // Đồng bộ luôn cho các hạng mục dịch vụ chưa có thợ thi công
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findAllByBookingIdWithDetails(id);
        if (serviceItems != null && !serviceItems.isEmpty()) {
            boolean hasChanged = false;
            for (BookingServiceItem item : serviceItems) {
                // Bỏ qua dịch vụ đã bị hủy
                if (Boolean.TRUE.equals(item.getCancelled())) {
                    continue;
                }
                if (item.getTechnician() == null) {
                    item.setTechnician(technician);
                    hasChanged = true;
                }
            }
            if (hasChanged) {
                bookingServiceItemRepository.saveAll(serviceItems);
            }
        }

        BigDecimal total = booking.getTotalAmount() != null ? booking.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal workerFee = total.multiply(AppConstants.TECHNICIAN_COMMISSION_RATE);

        bookingNotificationService.notifyTeamAssigned(booking, technician, workerFee);

        return Map.of("message", "Phân công đội thợ thành công");
    }

    private boolean isAssignedTechnician(Booking booking, String username) {
        User currentUser = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElse(null);
        Long currentUserId = currentUser != null ? currentUser.getId() : null;

        java.util.function.Predicate<User> matchesUser = u -> {
            if (u == null)
                return false;
            if (currentUserId != null && currentUserId.equals(u.getId()))
                return true;
            if (u.getUsername() != null && u.getUsername().equalsIgnoreCase(username))
                return true;
            if (u.getEmail() != null && u.getEmail().equalsIgnoreCase(username))
                return true;
            return false;
        };

        if (matchesUser.test(booking.getTechnician())) {
            // Kiểm tra xem thợ này có ít nhất 1 dịch vụ active không (nếu đơn có items)
            List<BookingServiceItem> items = bookingServiceItemRepository.findByBookingId(booking.getId());
            if (items != null && !items.isEmpty()) {
                boolean hasActiveItem = items.stream()
                        .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                        .anyMatch(i -> i.getTechnician() == null || matchesUser.test(i.getTechnician()));
                if (hasActiveItem)
                    return true;
            } else {
                return true;
            }
        }
        if (matchesUser.test(booking.getPreferredTechnician())) {
            return true;
        }
        List<BookingServiceItem> items = bookingServiceItemRepository.findByBookingId(booking.getId());
        if (items != null) {
            for (BookingServiceItem item : items) {
                if (!Boolean.TRUE.equals(item.getCancelled())
                        && matchesUser.test(item.getTechnician())) {
                    return true;
                }
            }
        }
        return false;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto acceptJob(Long bookingId, String username) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));

        if (!isAssignedTechnician(booking, username)) {
            throw new RuntimeException("Bạn không có quyền nhận đơn này");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED
                || booking.getStatus() == BookingStatus.COMPLETED
                || booking.getStatus() == BookingStatus.WORKER_REJECTED
                || booking.getStatus() == BookingStatus.PAID_TO_STAFF) {
            throw new RuntimeException(
                    "Đơn không ở trạng thái có thể nhận việc (hiện tại: " + booking.getStatus() + ")");
        }

        // Quy tắc 1: Chỉ xét các BookingServiceItem có cancelled == false
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(bookingId);
        List<BookingServiceItem> activeItems = serviceItems.stream()
                .filter(item -> !Boolean.TRUE.equals(item.getCancelled()))
                .collect(Collectors.toList());

        // Quy tắc 2: Cập nhật trạng thái của BookingServiceItem đó
        boolean hasSpecificMatch = false;
        if (!activeItems.isEmpty()) {
            for (BookingServiceItem item : activeItems) {
                if (item.getTechnician() != null && item.getTechnician().getUsername() != null
                        && item.getTechnician().getUsername().equalsIgnoreCase(username)) {
                    item.setTechnicianAccepted(true);
                    if (item.getTechnicianAcceptedAt() == null) {
                        item.setTechnicianAcceptedAt(LocalDateTime.now());
                    }
                    bookingServiceItemRepository.save(item);
                    hasSpecificMatch = true;
                }
            }
            if (!hasSpecificMatch) {
                for (BookingServiceItem item : activeItems) {
                    if (item.getTechnician() == null) {
                        item.setTechnicianAccepted(true);
                        if (item.getTechnicianAcceptedAt() == null) {
                            item.setTechnicianAcceptedAt(LocalDateTime.now());
                        }
                        bookingServiceItemRepository.save(item);
                    }
                }
            }
        }

        // Quy tắc 2 & 4: Kiểm tra Aggregator
        boolean anyStarted = activeItems.stream().anyMatch(i -> Boolean.TRUE.equals(i.getTechnicianStarted()));
        // Kiểm tra nếu TẤT CẢ các item trong đơn đều đã được thợ accept thì mới chuyển
        // BookingStatus sang ACCEPTED
        boolean allAccepted = !activeItems.isEmpty() && activeItems.stream()
                .allMatch(i -> Boolean.TRUE.equals(i.getTechnicianAccepted()));

        if (anyStarted) {
            booking.setStatus(BookingStatus.PROCESSING);
        } else if (allAccepted) {
            booking.setStatus(BookingStatus.ACCEPTED);
        } else {
            // Nếu còn thợ khác chưa accept, giữ trạng thái ASSIGNED
            if (booking.getStatus() == BookingStatus.CONTRACT_APPROVED
                    || booking.getStatus() == BookingStatus.DEPOSIT_CONFIRMED) {
                booking.setStatus(BookingStatus.ASSIGNED);
            }
        }

        Booking saved = bookingRepository.save(booking);
        bookingNotificationService.notifyJobAccepted(booking, username);
        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto rejectJob(Long bookingId, String username, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn"));

        User currentUser = userRepository.findByUsername(username).orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));

        boolean isAssigned = isAssignedTechnician(booking, username);

        if (!isAdmin && !isAssigned) {
            throw new RuntimeException("Bạn không có quyền từ chối đơn này");
        }

        if (booking.getStatus() == BookingStatus.COMPLETED
                || booking.getStatus() == BookingStatus.WAITING_FINAL_PAYMENT
                || booking.getStatus() == BookingStatus.PAID_TO_STAFF
                || booking.getStatus() == BookingStatus.CANCELLED) {
            throw new RuntimeException("Không thể từ chối đơn ở trạng thái " + booking.getStatus());
        }

        String rejectReason = (reason != null && !reason.isBlank()) ? reason.trim() : "Không ghi rõ lý do";
        String description = booking.getDescription() == null ? "" : booking.getDescription();
        booking.setDescription(description + "\n[Thợ từ chối - "
                + (currentUser != null ? currentUser.getUsername() : username) + "]: " + rejectReason);

        // Quy tắc 1 & 3: Chỉ xét các item có cancelled == false.
        // Chỉ gỡ thợ khỏi BookingServiceItem đó và đưa item đó về trạng thái chờ phân
        // công lại, giữ nguyên các item mà thợ khác đã nhận.
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(bookingId);
        List<BookingServiceItem> activeItems = serviceItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(Collectors.toList());

        boolean hasItemRejected = false;
        for (BookingServiceItem item : activeItems) {
            if (item.getTechnician() != null && item.getTechnician().getUsername() != null
                    && item.getTechnician().getUsername().equalsIgnoreCase(username)) {
                item.setTechnician(null);
                item.setTechnicianAccepted(false);
                item.setTechnicianAcceptedAt(null);
                item.setTechnicianStarted(false);
                item.setTechnicianStartedAt(null);
                item.setTechnicianCompleted(false);
                item.setTechnicianCompletedAt(null);
                item.setTechnicianNote(null);
                bookingServiceItemRepository.save(item);
                hasItemRejected = true;
            }
        }

        // Trường hợp đơn cũ không gắn thợ theo từng item mà chỉ gắn
        // booking.getTechnician()
        if (!hasItemRejected) {
            if (booking.getTechnician() != null && booking.getTechnician().getUsername() != null
                    && booking.getTechnician().getUsername().equalsIgnoreCase(username)) {
                for (BookingServiceItem item : activeItems) {
                    if (item.getTechnician() == null) {
                        item.setTechnicianAccepted(false);
                        item.setTechnicianAcceptedAt(null);
                        bookingServiceItemRepository.save(item);
                    }
                }
            }
        }

        // Nếu booking.getTechnician() là thợ vừa từ chối, tìm thợ khác đang phụ trách
        // hạng mục còn lại (nếu có)
        if (booking.getTechnician() != null && booking.getTechnician().getUsername() != null
                && booking.getTechnician().getUsername().equalsIgnoreCase(username)) {
            User otherTech = activeItems.stream()
                    .map(BookingServiceItem::getTechnician)
                    .filter(Objects::nonNull)
                    .filter(t -> t.getUsername() != null && !t.getUsername().equalsIgnoreCase(username))
                    .findFirst()
                    .orElse(null);
            booking.setTechnician(otherTech);
        }

        // Quy tắc Aggregator cập nhật trạng thái đơn:
        boolean anyStarted = activeItems.stream().anyMatch(i -> Boolean.TRUE.equals(i.getTechnicianStarted()));
        boolean allAccepted = !activeItems.isEmpty() && activeItems.stream()
                .allMatch(i -> i.getTechnician() != null && Boolean.TRUE.equals(i.getTechnicianAccepted()));
        boolean anyTechAssigned = activeItems.stream().anyMatch(i -> i.getTechnician() != null);

        if (anyStarted) {
            // Nếu đã có hạng mục khác đang thi công, giữ nguyên PROCESSING
            booking.setStatus(BookingStatus.PROCESSING);
        } else if (allAccepted) {
            booking.setStatus(BookingStatus.ACCEPTED);
        } else if (anyTechAssigned) {
            // Còn thợ khác ở hạng mục khác, đơn chuyển về ASSIGNED để chờ phân công lại
            // hạng mục bị từ chối
            booking.setStatus(BookingStatus.ASSIGNED);
        } else {
            // Tất cả các hạng mục đều chưa có thợ
            booking.setStatus(BookingStatus.WORKER_REJECTED);
        }

        Booking saved = bookingRepository.save(booking);

        final String fUsername = currentUser != null ? currentUser.getUsername() : username;
        userRepository.findAllByRole_Name(AppConstants.ROLE_ADMIN).forEach(admin -> {
            notificationService.save(Notification.builder()
                    .user(admin)
                    .title("Thợ từ chối nhận việc #" + bookingId)
                    .content(String.format(
                            "Thợ @%s đã từ chối nhận hạng mục trong đơn hàng #%d (Lý do: %s). Vui lòng phân công lại thợ cho hạng mục này.",
                            fUsername, bookingId, rejectReason))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build());
        });

        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto startJob(Long id, String username) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn"));

        if (!isAssignedTechnician(booking, username)) {
            throw new RuntimeException("Bạn không được phép thao tác");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED
                || booking.getStatus() == BookingStatus.COMPLETED
                || booking.getStatus() == BookingStatus.WORKER_REJECTED
                || booking.getStatus() == BookingStatus.PAID_TO_STAFF) {
            throw new RuntimeException(
                    "Đơn không ở trạng thái có thể bắt đầu thi công (hiện tại: " + booking.getStatus() + ")");
        }

        // Quy tắc 1: Chỉ xét các BookingServiceItem có cancelled == false
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(id);
        List<BookingServiceItem> activeItems = serviceItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(Collectors.toList());

        boolean hasSpecificMatch = false;
        if (!activeItems.isEmpty()) {
            for (BookingServiceItem item : activeItems) {
                if (item.getTechnician() != null && item.getTechnician().getUsername() != null
                        && item.getTechnician().getUsername().equalsIgnoreCase(username)) {
                    item.setTechnicianAccepted(true);
                    if (item.getTechnicianAcceptedAt() == null) {
                        item.setTechnicianAcceptedAt(LocalDateTime.now());
                    }
                    item.setTechnicianStarted(true);
                    if (item.getTechnicianStartedAt() == null) {
                        item.setTechnicianStartedAt(LocalDateTime.now());
                    }
                    bookingServiceItemRepository.save(item);
                    hasSpecificMatch = true;
                }
            }
            if (!hasSpecificMatch) {
                for (BookingServiceItem item : activeItems) {
                    if (item.getTechnician() == null) {
                        item.setTechnicianAccepted(true);
                        if (item.getTechnicianAcceptedAt() == null) {
                            item.setTechnicianAcceptedAt(LocalDateTime.now());
                        }
                        item.setTechnicianStarted(true);
                        if (item.getTechnicianStartedAt() == null) {
                            item.setTechnicianStartedAt(LocalDateTime.now());
                        }
                        bookingServiceItemRepository.save(item);
                    }
                }
            }
        }

        // Quy tắc 4: Chuyển BookingStatus sang PROCESSING ngay khi có ÍT NHẤT 1 item
        // bắt đầu làm
        boolean anyStarted = activeItems.stream().anyMatch(i -> Boolean.TRUE.equals(i.getTechnicianStarted()));
        if (anyStarted || activeItems.isEmpty()) {
            booking.setStatus(BookingStatus.PROCESSING);
        }
        Booking savedBooking = bookingRepository.save(booking);

        bookingNotificationService.notifyJobStarted(booking, username);

        return BookingMapper.toDto(savedBooking);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto completeJob(Long id, String username) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn"));

        if (!isAssignedTechnician(booking, username)) {
            throw new RuntimeException("Bạn không được phép thao tác");
        }

        if (booking.getStatus() != BookingStatus.PROCESSING && booking.getStatus() != BookingStatus.ACCEPTED) {
            throw new RuntimeException("Đơn chưa ở trạng thái đang thi công");
        }

        // Quy tắc 1: Chỉ xét các BookingServiceItem có cancelled == false
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(id);
        List<BookingServiceItem> activeItems = serviceItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(Collectors.toList());

        if (!activeItems.isEmpty()) {
            boolean hasSpecificMatch = false;
            for (BookingServiceItem item : activeItems) {
                if (item.getTechnician() != null && item.getTechnician().getUsername() != null
                        && item.getTechnician().getUsername().equalsIgnoreCase(username)) {
                    item.setTechnicianCompleted(true);
                    item.setTechnicianCompletedAt(LocalDateTime.now());
                    bookingServiceItemRepository.save(item);
                    hasSpecificMatch = true;
                }
            }
            if (!hasSpecificMatch) {
                for (BookingServiceItem item : activeItems) {
                    if (item.getTechnician() == null) {
                        item.setTechnicianCompleted(true);
                        item.setTechnicianCompletedAt(LocalDateTime.now());
                        bookingServiceItemRepository.save(item);
                    }
                }
            }

            // Quy tắc 5: Chỉ chuyển BookingStatus sang WORKER_COMPLETED khi TẤT CẢ các item
            // (không bị cancel) đều đã hoàn thành
            boolean allCompleted = !activeItems.isEmpty() && activeItems.stream()
                    .allMatch(i -> Boolean.TRUE.equals(i.getTechnicianCompleted()));

            if (allCompleted) {
                booking.setStatus(BookingStatus.WORKER_COMPLETED);
            } else {
                booking.setStatus(BookingStatus.PROCESSING);
            }
            Booking savedBooking = bookingRepository.save(booking);
            bookingNotificationService.notifyJobCompleted(savedBooking, username);
            return BookingMapper.toDto(savedBooking);
        }

        booking.setStatus(BookingStatus.WORKER_COMPLETED);
        Booking savedBooking = bookingRepository.save(booking);
        bookingNotificationService.notifyJobCompleted(savedBooking, username);
        return BookingMapper.toDto(savedBooking);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto completeServiceItem(Long bookingId, Long serviceItemId, String username, String note) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        BookingServiceItem item = bookingServiceItemRepository.findById(serviceItemId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hạng mục dịch vụ #" + serviceItemId));

        if (!item.getBooking().getId().equals(bookingId)) {
            throw new RuntimeException("Hạng mục không thuộc đơn hàng này");
        }

        User currentUser = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));
        boolean isStaff = currentUser != null && currentUser.getRole() != null &&
                (Role.ROLE_TECHNICIAN.equalsIgnoreCase(currentUser.getRole().getName())
                        || "ROLE_STAFF".equalsIgnoreCase(currentUser.getRole().getName())
                        || "STAFF".equalsIgnoreCase(currentUser.getRole().getName()));

        boolean isAssignedWorker = item.getTechnician() != null
                && ((currentUser != null && item.getTechnician().getId().equals(currentUser.getId()))
                        || (item.getTechnician().getUsername() != null
                                && item.getTechnician().getUsername().equalsIgnoreCase(username))
                        || (item.getTechnician().getEmail() != null
                                && item.getTechnician().getEmail().equalsIgnoreCase(username)));
        boolean isMainWorker = booking.getTechnician() != null
                && ((currentUser != null && booking.getTechnician().getId().equals(currentUser.getId()))
                        || (booking.getTechnician().getUsername() != null
                                && booking.getTechnician().getUsername().equalsIgnoreCase(username))
                        || (booking.getTechnician().getEmail() != null
                                && booking.getTechnician().getEmail().equalsIgnoreCase(username)));

        if (!isAdmin && !isStaff && !isAssignedWorker && !isMainWorker) {
            throw new RuntimeException("Bạn không có quyền báo hoàn thành cho hạng mục này");
        }

        // Quy tắc 1: Chỉ xét các item có cancelled == false
        if (Boolean.TRUE.equals(item.getCancelled())) {
            throw new RuntimeException("Hạng mục dịch vụ này đã bị hủy, không thể thao tác!");
        }

        if (booking.getStatus() != BookingStatus.PROCESSING && booking.getStatus() != BookingStatus.ACCEPTED) {
            throw new RuntimeException("Đơn hàng chưa ở giai đoạn thi công (hiện tại: " + booking.getStatus() + ")");
        }

        item.setTechnicianCompleted(true);
        item.setTechnicianCompletedAt(LocalDateTime.now());
        if (note != null && !note.isBlank()) {
            item.setTechnicianNote(note.trim());
        }
        bookingServiceItemRepository.save(item);

        List<BookingServiceItem> allItems = bookingServiceItemRepository.findByBookingId(bookingId);
        List<BookingServiceItem> activeItems = allItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(Collectors.toList());

        // Quy tắc 5: Chỉ chuyển BookingStatus sang WORKER_COMPLETED khi TẤT CẢ các item
        // (không bị cancel) đều đã hoàn thành
        boolean allCompleted = !activeItems.isEmpty() && activeItems.stream()
                .allMatch(i -> Boolean.TRUE.equals(i.getTechnicianCompleted()));

        if (allCompleted) {
            booking.setStatus(BookingStatus.WORKER_COMPLETED);
            Booking saved = bookingRepository.save(booking);
            bookingNotificationService.notifyJobCompleted(saved, username);
            return BookingMapper.toDto(saved);
        } else {
            // Còn hạng mục khác chưa hoàn thành -> Giữ nguyên PROCESSING
            booking.setStatus(BookingStatus.PROCESSING);
            Booking saved = bookingRepository.save(booking);
            String serviceName = item.getService() != null ? item.getService().getName() : "Hạng mục";
            bookingNotificationService.notifyServiceItemCompleted(saved, username, serviceName);
            return BookingMapper.toDto(saved);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto supervisorAcceptServiceItem(Long bookingId, Long serviceItemId, String username, String note) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        BookingServiceItem item = bookingServiceItemRepository.findById(serviceItemId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hạng mục dịch vụ #" + serviceItemId));

        if (!item.getBooking().getId().equals(bookingId)) {
            throw new RuntimeException("Hạng mục không thuộc đơn hàng này");
        }

        User currentUser = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));
        boolean isStaff = currentUser != null && currentUser.getRole() != null &&
                (Role.ROLE_SURVEYOR.equalsIgnoreCase(currentUser.getRole().getName())
                        || "ROLE_SUPERVISOR".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ROLE_STAFF".equalsIgnoreCase(currentUser.getRole().getName())
                        || "STAFF".equalsIgnoreCase(currentUser.getRole().getName()));

        boolean isAssignedSupervisor = booking.getSurveyor() != null
                && ((currentUser != null && booking.getSurveyor().getId().equals(currentUser.getId()))
                        || (booking.getSurveyor().getUsername() != null
                                && booking.getSurveyor().getUsername().equalsIgnoreCase(username))
                        || (booking.getSurveyor().getEmail() != null
                                && booking.getSurveyor().getEmail().equalsIgnoreCase(username)));

        if (!isAdmin && !isStaff && !isAssignedSupervisor) {
            throw new RuntimeException(
                    "Chỉ Giám sát viên phụ trách hoặc Quản trị viên mới được nghiệm thu hạng mục này");
        }

        if (Boolean.TRUE.equals(item.getCancelled())) {
            throw new RuntimeException("Hạng mục dịch vụ này đã bị hủy, không thể thao tác nghiệm thu!");
        }

        if (!Boolean.TRUE.equals(item.getTechnicianCompleted())) {
            // Khi Giám sát viên phụ trách hoặc Admin nghiệm thu thực tế, tự động xác nhận
            // hoàn thành cho thợ
            item.setTechnicianCompleted(true);
            if (item.getTechnicianCompletedAt() == null) {
                item.setTechnicianCompletedAt(java.time.LocalDateTime.now());
            }
        }

        item.setSupervisorAccepted(true);
        item.setSupervisorAcceptedAt(java.time.LocalDateTime.now());
        if (note != null && !note.isBlank()) {
            item.setSupervisorNote(note.trim());
        }
        bookingServiceItemRepository.save(item);

        // Kiểm tra xem tất cả các hạng mục (chưa bị hủy) đã được Giám sát nghiệm thu
        // chưa
        List<BookingServiceItem> allItems = bookingServiceItemRepository.findByBookingId(bookingId);
        List<BookingServiceItem> activeItems = allItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(java.util.stream.Collectors.toList());
        boolean allAccepted = !activeItems.isEmpty()
                && activeItems.stream().allMatch(i -> Boolean.TRUE.equals(i.getSupervisorAccepted()));

        if (allAccepted) {
            List<BookingDetail> details = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(bookingId);
            if (details.isEmpty()) {
                BookingDetail newDetail = BookingDetail.builder()
                        .booking(booking)
                        .supervisorAccepted(true)
                        .customerAccepted(false)
                        .build();
                bookingDetailRepository.save(newDetail);
            } else {
                for (BookingDetail d : details) {
                    d.setSupervisorAccepted(true);
                    bookingDetailRepository.save(d);
                }
            }
            bookingNotificationService.notifyAllServiceItemsAccepted(booking, username);
        }

        Booking saved = bookingRepository.save(booking);
        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto rejectSurveyJob(Long bookingId, String username, String reason) {
        if (reason == null || reason.isBlank()) {
            throw new RuntimeException("Vui lòng nhập lý do từ chối");
        }

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));

        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User không tồn tại"));

        if (booking.getSurveyor() == null || !booking.getSurveyor().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền từ chối đơn này");
        }

        if (booking.getStatus() != BookingStatus.SURVEY_ASSIGNED) {
            throw new RuntimeException(
                    "Đơn không ở trạng thái có thể từ chối nhận khảo sát (hiện tại: " + booking.getStatus() + ")");
        }

        String rejectNote = String.format(
                "\n[Từ chối nhận khảo sát - %s bởi %s]: %s",
                LocalDateTime.now().toLocalDate(),
                currentUser.getUsername(),
                reason.trim());
        String currentDesc = booking.getDescription() != null ? booking.getDescription() : "";
        booking.setDescription(currentDesc + rejectNote);

        // Tự động phân công lại cho Giám sát viên khác (Smart Auto-Redispatch)
        bookingDispatchService.reassignSupervisorAfterRejection(booking, currentUser, reason.trim());

        Booking saved = bookingRepository.findById(bookingId).orElse(booking);
        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto rejectQuote(Long bookingId, String username, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User không tồn tại"));

        boolean isAdmin = currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));
        boolean isCustomer = booking.getCustomer() != null
                && booking.getCustomer().getId().equals(currentUser.getId());

        if (!isAdmin && !isCustomer) {
            throw new RuntimeException("Bạn không có quyền từ chối báo giá cho đơn hàng này");
        }

        if (booking.getStatus() != BookingStatus.WAITING_CUSTOMER_SIGNATURE
                && booking.getStatus() != BookingStatus.WAITING_ADMIN_QUOTE
                && booking.getStatus() != BookingStatus.WAITING_CUSTOMER_QUOTE_APPROVAL
                && booking.getStatus() != BookingStatus.CUSTOMER_ACCEPTED_QUOTE
                && booking.getStatus() != BookingStatus.WAITING_DEPOSIT) {
            throw new RuntimeException(
                    "Đơn không ở trạng thái có thể từ chối báo giá (Trạng thái hiện tại: " + booking.getStatus() + ")");
        }

        String finalReason = (reason != null && !reason.isBlank()) ? reason.trim()
                : "Khách hàng không đồng ý với phương án/báo giá";

        String rejectNote = String.format(
                "\n[Khách hàng từ chối báo giá - %s bởi %s]: %s",
                DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").format(LocalDateTime.now()),
                currentUser.getUsername(),
                finalReason);

        String currentDesc = booking.getDescription() != null ? booking.getDescription() : "";
        booking.setDescription(currentDesc + rejectNote);
        booking.setStatus(BookingStatus.CANCELLED);

        Booking saved = bookingRepository.save(booking);

        bookingNotificationService.notifyQuoteRejected(saved, username, reason, isAdmin);

        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto cancelSurvey(Long bookingId, String username, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        User currentUser = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElseThrow(() -> new RuntimeException("User không tồn tại: " + username));

        boolean isAdmin = currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));

        boolean isCustomer = booking.getCustomer() != null && (booking.getCustomer().getId().equals(currentUser.getId())
                || (booking.getCustomer().getUsername() != null
                        && booking.getCustomer().getUsername().equalsIgnoreCase(currentUser.getUsername()))
                || (booking.getCustomer().getEmail() != null
                        && booking.getCustomer().getEmail().equalsIgnoreCase(currentUser.getEmail())));

        if (!isAdmin && !isCustomer) {
            throw new RuntimeException("Bạn không có quyền hủy yêu cầu khảo sát cho đơn hàng này");
        }

        // Chỉ cho phép hủy khi chuyên viên khảo sát chưa nộp báo cáo
        // Các trạng thái trước khi nộp báo cáo: PENDING, SURVEY_ASSIGNED,
        // SURVEY_REJECTED, ACCEPTED
        if (booking.getStatus() != BookingStatus.PENDING
                && booking.getStatus() != BookingStatus.SURVEY_ASSIGNED
                && booking.getStatus() != BookingStatus.SURVEY_REJECTED
                && booking.getStatus() != BookingStatus.ACCEPTED) {
            throw new RuntimeException(
                    "Không thể hủy yêu cầu do chuyên viên khảo sát đã hoàn tất nộp báo cáo hiện trường. Bạn có thể kiểm tra dự toán và từ chối báo giá sau khi nhận được thông báo.");
        }

        String finalReason = (reason != null && !reason.isBlank()) ? reason.trim()
                : "Khách hàng không còn nhu cầu khảo sát";

        String cancelNote = String.format(
                "\n[Khách hàng hủy khảo sát - %s bởi %s]: %s",
                DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").format(LocalDateTime.now()),
                currentUser.getUsername(),
                finalReason);

        String currentDesc = booking.getDescription() != null ? booking.getDescription() : "";
        booking.setDescription(currentDesc + cancelNote);
        booking.setStatus(BookingStatus.CANCELLED);

        Booking saved = bookingRepository.save(booking);

        bookingNotificationService.notifySurveyCancelled(saved, username, finalReason);

        return BookingMapper.toDto(saved);
    }

    @Override
    public User autoAssignTechnician(Booking booking) {
        return bookingDispatchService.autoAssignTechnician(booking);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public User handleWorkerAutoAssignmentAfterDeposit(Booking booking) {
        return bookingDispatchService.handleWorkerAutoAssignmentAfterDeposit(booking);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto assignTechnicianToService(Long bookingId, Long serviceItemId, Long technicianId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        User tech = userRepository.findById(technicianId)
                .orElseThrow(() -> new RuntimeException("Kỹ thuật viên không tồn tại #" + technicianId));

        boolean isSupervisor = tech.getRole() != null &&
                (Role.ROLE_SURVEYOR.equalsIgnoreCase(tech.getRole().getName())
                        || "ROLE_SUPERVISOR".equalsIgnoreCase(tech.getRole().getName()));
        if (isSupervisor) {
            throw new RuntimeException("Nhân sự @" + tech.getUsername()
                    + " là Giám sát viên, không thể phân công vào vai trò Thợ kỹ thuật thi công!");
        }

        BookingServiceItem item = bookingServiceItemRepository.findById(serviceItemId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hạng mục dịch vụ #" + serviceItemId));

        if (!item.getBooking().getId().equals(bookingId)) {
            throw new RuntimeException("Hạng mục dịch vụ không thuộc về đơn hàng này");
        }

        // Quy tắc 1: Chỉ xét các BookingServiceItem có cancelled == false
        if (Boolean.TRUE.equals(item.getCancelled())) {
            throw new RuntimeException("Dịch vụ này đã bị hủy, không thể phân công thợ thi công!");
        }

        item.setTechnician(tech);
        item.setTechnicianAccepted(false);
        item.setTechnicianAcceptedAt(null);
        item.setTechnicianStarted(false);
        item.setTechnicianStartedAt(null);
        item.setTechnicianCompleted(false);
        item.setTechnicianCompletedAt(null);
        bookingServiceItemRepository.save(item);

        // Nếu booking chưa có technician chính đại diện, đồng bộ luôn
        if (booking.getTechnician() == null) {
            booking.setTechnician(tech);
        }

        // Quy tắc Aggregator: Cập nhật trạng thái Booking
        List<BookingServiceItem> allItems = bookingServiceItemRepository.findByBookingId(bookingId);
        List<BookingServiceItem> activeItems = allItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(Collectors.toList());

        boolean anyStarted = activeItems.stream().anyMatch(i -> Boolean.TRUE.equals(i.getTechnicianStarted()));
        boolean allCompleted = !activeItems.isEmpty()
                && activeItems.stream().allMatch(i -> Boolean.TRUE.equals(i.getTechnicianCompleted()));
        boolean allAccepted = !activeItems.isEmpty()
                && activeItems.stream().allMatch(i -> Boolean.TRUE.equals(i.getTechnicianAccepted()));

        if (allCompleted) {
            booking.setStatus(BookingStatus.WORKER_COMPLETED);
        } else if (anyStarted) {
            booking.setStatus(BookingStatus.PROCESSING);
        } else if (allAccepted) {
            booking.setStatus(BookingStatus.ACCEPTED);
        } else {
            // Còn item chưa được thợ accept -> Chuyển về ASSIGNED (chờ thợ nhận việc)
            if (booking.getStatus() == BookingStatus.CONTRACT_APPROVED
                    || booking.getStatus() == BookingStatus.DEPOSIT_CONFIRMED
                    || booking.getStatus() == BookingStatus.WORKER_REJECTED
                    || booking.getStatus() == BookingStatus.ACCEPTED) {
                booking.setStatus(BookingStatus.ASSIGNED);
            }
        }
        bookingRepository.save(booking);

        BigDecimal total = booking.getTotalAmount() != null ? booking.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal workerFee = total.multiply(AppConstants.TECHNICIAN_COMMISSION_RATE);
        bookingNotificationService.notifyTeamAssigned(booking, tech, workerFee);

        return BookingMapper.toDto(bookingRepository.findById(bookingId).orElse(booking));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto assignTechnician(Long bookingId, Long serviceItemId, Long technicianId) {
        return assignTechnicianToService(bookingId, serviceItemId, technicianId);
    }

    @Override
    @Transactional
    public BookingDto customerAcceptBooking(Long bookingId, String username) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        User currentUser = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElse(null);
        boolean isAdmin = currentUser != null && currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));
        boolean isCustomer = booking.getCustomer() != null
                && ((currentUser != null && booking.getCustomer().getId().equals(currentUser.getId()))
                        || (booking.getCustomer().getUsername() != null
                                && booking.getCustomer().getUsername().equalsIgnoreCase(username))
                        || (booking.getCustomer().getEmail() != null
                                && booking.getCustomer().getEmail().equalsIgnoreCase(username)));

        if (!isAdmin && !isCustomer) {
            throw new SecurityException("Bạn không phải khách hàng của đơn hàng này!");
        }

        // Kiểm tra xem tất cả các gói dịch vụ (chưa bị hủy) đã hoàn thành và được giám
        // sát nghiệm thu chưa
        List<BookingServiceItem> serviceItems = bookingServiceItemRepository.findByBookingId(bookingId);
        List<BookingServiceItem> activeItems = serviceItems.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(java.util.stream.Collectors.toList());
        if (!activeItems.isEmpty()) {
            boolean anyWorkerNotDone = activeItems.stream()
                    .anyMatch(i -> !Boolean.TRUE.equals(i.getTechnicianCompleted()));
            if (anyWorkerNotDone) {
                throw new IllegalStateException("Còn gói dịch vụ chưa được đội thợ báo hoàn thành!");
            }
            boolean anySupervisorNotAccepted = activeItems.stream()
                    .anyMatch(i -> !Boolean.TRUE.equals(i.getSupervisorAccepted()));
            if (anySupervisorNotAccepted) {
                throw new IllegalStateException("Giám sát viên chưa nghiệm thu đạt chuẩn cho tất cả các dịch vụ!");
            }
        }

        // Cập nhật tất cả BookingDetail liên quan sang supervisorAccepted = true và
        // customerAccepted = true
        List<BookingDetail> details = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(bookingId);
        if (details.isEmpty()) {
            BookingDetail newDetail = BookingDetail.builder()
                    .booking(booking)
                    .supervisorAccepted(true)
                    .customerAccepted(true)
                    .build();
            bookingDetailRepository.save(newDetail);
        } else {
            for (BookingDetail d : details) {
                d.setSupervisorAccepted(true);
                d.setCustomerAccepted(true);
                bookingDetailRepository.save(d);
            }
        }

        // Cập nhật trạng thái Booking sang WAITING_FINAL_PAYMENT (hoặc COMPLETED nếu đã
        // thanh toán đủ)
        if (booking.getPaymentStatus() == PaymentStatus.FULLY_PAID) {
            booking.setStatus(BookingStatus.COMPLETED);
            if (booking.getCompletedAt() == null) {
                booking.setCompletedAt(LocalDateTime.now());
            }
        } else {
            booking.setStatus(BookingStatus.WAITING_FINAL_PAYMENT);
        }
        Booking saved = bookingRepository.save(booking);

        // Thông báo cho Admin và Thợ
        bookingNotificationService.notifyCustomerAccepted(saved, username);

        return BookingMapper.toDto(saved);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BookingDto customerRejectServiceItem(Long bookingId, Long serviceItemId, String username) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + bookingId));

        User currentUser = userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmailIgnoreCase(username))
                .orElseThrow(() -> new RuntimeException("User không tồn tại: " + username));

        boolean isAdmin = currentUser.getRole() != null &&
                ("ROLE_ADMIN".equalsIgnoreCase(currentUser.getRole().getName())
                        || "ADMIN".equalsIgnoreCase(currentUser.getRole().getName()));

        boolean isCustomer = booking.getCustomer() != null && (booking.getCustomer().getId().equals(currentUser.getId())
                || (booking.getCustomer().getUsername() != null
                        && booking.getCustomer().getUsername().equalsIgnoreCase(currentUser.getUsername()))
                || (booking.getCustomer().getEmail() != null
                        && booking.getCustomer().getEmail().equalsIgnoreCase(currentUser.getEmail())));

        if (!isAdmin && !isCustomer) {
            throw new RuntimeException("Bạn không có quyền từ chối dịch vụ của đơn hàng này!");
        }

        // Cho phép từ chối/hủy gói dịch vụ ở mọi giai đoạn trước khi đặt cọc
        java.util.Set<BookingStatus> allowedStatuses = java.util.EnumSet.of(
                BookingStatus.PENDING,
                BookingStatus.SURVEY_ASSIGNED,
                BookingStatus.SURVEY_REJECTED,
                BookingStatus.ACCEPTED,
                BookingStatus.WAITING_CUSTOMER_SIGNATURE,
                BookingStatus.WAITING_ADMIN_QUOTE,
                BookingStatus.WAITING_CUSTOMER_QUOTE_APPROVAL,
                BookingStatus.CUSTOMER_ACCEPTED_QUOTE,
                BookingStatus.WAITING_DEPOSIT);
        if (!allowedStatuses.contains(booking.getStatus())) {
            throw new RuntimeException(
                    "Chỉ có thể hủy gói dịch vụ trước khi đặt cọc (Trạng thái hiện tại: " + booking.getStatus() + ")");
        }

        List<BookingServiceItem> serviceItems = booking.getBookingServices();
        if (serviceItems == null || serviceItems.isEmpty()) {
            serviceItems = bookingServiceItemRepository.findByBookingId(bookingId);
            // KHÔNG dùng setBookingServices(new List) vì orphanRemoval=true - thêm vào
            // collection hiện có
            if (booking.getBookingServices() == null) {
                // Trường hợp hiếm: collection chưa được init, để Hibernate tự quản lý
                // chỉ làm việc trực tiếp trên serviceItems đã load
            } else {
                booking.getBookingServices().addAll(
                        serviceItems.stream()
                                .filter(i -> !booking.getBookingServices().contains(i))
                                .collect(java.util.stream.Collectors.toList()));
                serviceItems = booking.getBookingServices();
            }
        }

        if (serviceItems == null || serviceItems.isEmpty()) {
            throw new RuntimeException("Đơn hàng không có gói dịch vụ nào để hủy!");
        }

        BookingServiceItem itemToRemove = serviceItems.stream()
                .filter(i -> i.getId().equals(serviceItemId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy hạng mục dịch vụ #" + serviceItemId + " trong đơn hàng"));

        String removedServiceName = itemToRemove.getService() != null ? itemToRemove.getService().getName()
                : "Dịch vụ #" + serviceItemId;

        // Đánh dấu là đã hủy thay vì xóa khỏi DB (để khách vẫn thấy lịch sử)
        itemToRemove.setCancelled(true);
        itemToRemove.setCancelledAt(LocalDateTime.now());
        // Xóa phân công thợ và reset các cờ tiến độ của dịch vụ bị hủy
        itemToRemove.setTechnician(null);
        itemToRemove.setTechnicianAccepted(false);
        itemToRemove.setTechnicianStarted(false);
        itemToRemove.setTechnicianCompleted(false);
        itemToRemove.setSupervisorAccepted(false);
        bookingServiceItemRepository.save(itemToRemove);

        // Lấy danh sách các gói chưa bị hủy để tính lại tổng tiền
        List<BookingServiceItem> activeItems = booking.getBookingServices().stream()
                .filter(i -> !Boolean.TRUE.equals(i.getCancelled()))
                .collect(java.util.stream.Collectors.toList());

        // Kiểm tra nếu không còn dịch vụ nào chưa hủy -> Đơn hàng bị hủy toàn bộ
        // (CANCELLED)
        if (activeItems.isEmpty()) {
            booking.setTechnician(null);
            booking.setPreferredTechnician(null);
            booking.setTotalAmount(BigDecimal.ZERO);
            booking.setSuggestedTotalPrice(BigDecimal.ZERO);
            booking.setDepositAmount(BigDecimal.ZERO);
            booking.setRemainingAmount(BigDecimal.ZERO);
            booking.setStatus(BookingStatus.CANCELLED);

            String logNote = String.format(
                    "\n[Khách hàng hủy gói cuối cùng '%s' - %s]: Toàn bộ dịch vụ đã được hủy, đơn hàng chuyển sang trạng thái ĐÃ HỦY",
                    removedServiceName,
                    DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").format(LocalDateTime.now()));
            String currentDesc = booking.getDescription() != null ? booking.getDescription() : "";
            booking.setDescription(currentDesc + logNote);

            Booking savedBooking = bookingRepository.save(booking);

            // Gửi thông báo hủy đơn
            bookingNotificationService.notifyQuoteRejected(savedBooking, username,
                    "Khách hàng đã hủy tất cả các gói dịch vụ", isAdmin);

            return BookingMapper.toDto(savedBooking);
        }

        // Cập nhật lại thợ chính đại diện cho đơn hàng từ các dịch vụ active còn lại
        User remainingTech = activeItems.stream()
                .map(BookingServiceItem::getTechnician)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
        booking.setTechnician(remainingTech);

        // Nếu vẫn còn dịch vụ khác chưa hủy, tính lại tổng tiền
        BigDecimal newTotal = BigDecimal.ZERO;
        for (BookingServiceItem item : activeItems) {
            if (item.getPrice() != null && item.getPrice().compareTo(BigDecimal.ZERO) > 0) {
                newTotal = newTotal.add(item.getPrice());
            } else if (item.getService() != null && item.getService().getBasePrice() != null) {
                newTotal = newTotal.add(item.getService().getBasePrice());
            }
        }

        // Bổ sung chi phí vật tư sơn còn lại (baseMaterialCost) của các gói dịch vụ
        // chưa hủy
        BigDecimal remainingMaterialCost = BigDecimal.ZERO;
        List<BookingDetail> bookingDetails = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(bookingId);
        if (bookingDetails != null && !bookingDetails.isEmpty()) {
            BookingDetail latestDetail = bookingDetails.get(bookingDetails.size() - 1);
            String materialsJson = latestDetail.getSurveyMaterialsJson();
            Double baseCost = latestDetail.getBaseMaterialCost();

            if (materialsJson != null && !materialsJson.isBlank()) {
                try {
                    java.util.Set<String> cancelledIds = booking.getBookingServices().stream()
                            .filter(s -> Boolean.TRUE.equals(s.getCancelled()))
                            .map(s -> String.valueOf(s.getId()))
                            .collect(java.util.stream.Collectors.toSet());
                    cancelledIds.add(String.valueOf(serviceItemId));

                    java.util.regex.Pattern objPattern = java.util.regex.Pattern.compile("\\{([^}]+)\\}");
                    java.util.regex.Matcher objMatcher = objPattern.matcher(materialsJson);
                    double sumValidMats = 0;
                    boolean hasMaterials = false;
                    while (objMatcher.find()) {
                        String objContent = objMatcher.group(1);
                        hasMaterials = true;

                        java.util.regex.Pattern pSrv = java.util.regex.Pattern
                                .compile("\"bookingServiceId\"\\s*:\\s*\"?([^\",}]+)\"?");
                        java.util.regex.Matcher mSrv = pSrv.matcher(objContent);
                        if (mSrv.find()) {
                            String bId = mSrv.group(1).trim();
                            if (cancelledIds.contains(bId)) {
                                continue;
                            }
                        }

                        Double itemTotal = null;
                        java.util.regex.Pattern pTotal = java.util.regex.Pattern
                                .compile("\"totalPrice\"\\s*:\\s*([0-9.]+)");
                        java.util.regex.Matcher mTotal = pTotal.matcher(objContent);
                        if (mTotal.find()) {
                            itemTotal = Double.parseDouble(mTotal.group(1));
                        } else {
                            java.util.regex.Pattern pPrice = java.util.regex.Pattern
                                    .compile("\"unitPrice\"\\s*:\\s*([0-9.]+)");
                            java.util.regex.Matcher mPrice = pPrice.matcher(objContent);
                            java.util.regex.Pattern pQty = java.util.regex.Pattern
                                    .compile("\"quantity\"\\s*:\\s*([0-9.]+)");
                            java.util.regex.Matcher mQty = pQty.matcher(objContent);
                            if (mPrice.find() && mQty.find()) {
                                itemTotal = Double.parseDouble(mPrice.group(1)) * Double.parseDouble(mQty.group(1));
                            }
                        }

                        if (itemTotal != null && itemTotal > 0) {
                            sumValidMats += itemTotal;
                        }
                    }

                    if (hasMaterials) {
                        remainingMaterialCost = BigDecimal.valueOf(sumValidMats);
                    }
                } catch (Exception e) {
                    log.warn("Lỗi tính vật tư còn lại khi hủy gói dịch vụ: {}", e.getMessage());
                }
            }

            if (remainingMaterialCost.compareTo(BigDecimal.ZERO) <= 0 && baseCost != null && baseCost > 0) {
                remainingMaterialCost = BigDecimal.valueOf(baseCost);
            }
        }

        newTotal = newTotal.add(remainingMaterialCost);

        BigDecimal newDeposit = com.example.paintingservice.util.FinancialCalculationHelper
                .calculateDepositAmount(newTotal);
        BigDecimal newRemaining = com.example.paintingservice.util.FinancialCalculationHelper
                .calculateRemainingAmount(newTotal);

        booking.setTotalAmount(newTotal);
        booking.setSuggestedTotalPrice(newTotal);
        booking.setDepositAmount(newDeposit);
        booking.setRemainingAmount(newRemaining);

        String logNote = String.format("\n[Khách hàng từ chối gói '%s' - %s]: Tổng tiền mới cập nhật còn %s VNĐ",
                removedServiceName,
                DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").format(LocalDateTime.now()),
                new java.text.DecimalFormat("#,###").format(newTotal));
        String currentDesc = booking.getDescription() != null ? booking.getDescription() : "";
        booking.setDescription(currentDesc + logNote);

        Booking savedBooking = bookingRepository.save(booking);

        // Cập nhật lại nội dung hợp đồng nếu đã có hợp đồng
        Contract contract = contractRepository.findByBookingId(bookingId).orElse(null);
        if (contract != null) {
            List<BookingDetail> details = bookingDetailRepository.findByBookingIdOrderByCreatedAtAsc(bookingId);
            int estimatedDays = savedBooking.getEstimatedDays() != null ? savedBooking.getEstimatedDays() : 3;
            int warrantyYears = savedBooking.getWarrantyYears() != null ? savedBooking.getWarrantyYears() : 2;
            String updatedContractText = contractGenerationService.generateContractContent(savedBooking, newTotal,
                    newDeposit, estimatedDays, warrantyYears, details);
            contract.setContent(updatedContractText);
            contract.setCustomerSigned(false);
            contract.setCustomerSignedAt(null);
            contract.setCustomerSignatureImg(null);
            contractRepository.save(contract);
        }

        // Gửi thông báo
        bookingNotificationService.notifyServiceItemRejected(savedBooking, username, removedServiceName, newTotal);

        return BookingMapper.toDto(savedBooking);
    }
}
