/**
 * pricingUtils.js
 * "Single Source of Truth" cho toàn bộ công thức tính toán tài chính,
 * giá trị hạng mục sau thương lượng, lọc gói đã hủy, phân bổ cọc/tất toán,
 * và thù lao nhân sự (Thợ 60%, Giám sát 10%) trên cả Frontend.
 */

// Tỷ lệ chuẩn hệ thống
export const FINANCIAL_RATES = {
  DEPOSIT_RATE: 0.3, // 30% Đặt cọc
  REMAINING_RATE: 0.7, // 70% Tất toán
  TECHNICIAN_RATE: 0.6, // 60% Quỹ nhân công cho Đội thợ
  SUPERVISOR_RATE: 0.1, // 10% Quỹ nhân công cho Giám sát
  PLATFORM_RATE: 0.3, // 30% Lợi nhuận sàn
};

/**
 * Định dạng tiền tệ VNĐ chuẩn hóa toàn hệ thống
 * @param {number|string} amount
 * @param {boolean} showSymbol Có hiển thị ký hiệu ₫ không
 * @returns {string} Ví dụ: "1.500.000 ₫"
 */
export function formatMoney(amount, showSymbol = true) {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return showSymbol ? "0 ₫" : "0";
  }
  const num = Math.round(Number(amount));
  const formatted = num.toLocaleString("vi-VN");
  return showSymbol ? `${formatted} ₫` : formatted;
}

export const formatCurrency = formatMoney;

/**
 * Lọc danh sách các hạng mục dịch vụ còn hiệu lực (chưa bị hủy / soft-cancel)
 * @param {Object|Array} bookingOrItems
 * @returns {Array}
 */
export function getActiveBookingServices(bookingOrItems) {
  if (!bookingOrItems) return [];
  const list = Array.isArray(bookingOrItems)
    ? bookingOrItems
    : bookingOrItems.bookingServices || [];
  return list.filter((item) => !Boolean(item?.cancelled));
}

/**
 * Lấy chi tiết thông tin giá và khối lượng chuẩn hóa cho từng BookingServiceItem:
 * - Loại trừ 100% tiền của gói đã hủy (cancelled = true -> finalPrice = 0)
 * - Ưu tiên giá sau thương lượng (actualArea * unitPrice hoặc negotiatedUnitPrice hoặc item.price)
 * - Nhận diện nếu có sự thay đổi giữa giá ước tính và giá sau thương lượng
 */
export function getItemPriceInfo(item, booking = null) {
  if (!item) {
    return {
      isCancelled: false,
      originalPrice: 0,
      finalPrice: 0,
      effectiveArea: 0,
      actualArea: null,
      estimatedArea: null,
      unitPrice: 0,
      isNegotiated: false,
    };
  }

  const isCancelled = Boolean(item.cancelled);
  const estimatedArea = Number(item.estimatedArea) || 0;
  const actualArea = Number(item.actualArea) || 0;
  const effectiveArea = actualArea > 0 ? actualArea : estimatedArea;

  // Đơn giá: ưu tiên negotiatedUnitPrice, fallback unitPrice, servicePrice
  const unitPrice =
    Number(item.negotiatedUnitPrice) ||
    Number(item.unitPrice) ||
    Number(item.servicePrice) ||
    (effectiveArea > 0 && Number(item.price) > 0
      ? Math.round(Number(item.price) / effectiveArea)
      : 0);

  // Giá ước tính ban đầu (khi khách mới đặt)
  const originalPrice =
    Number(item.estimatedPrice) > 0
      ? Number(item.estimatedPrice)
      : estimatedArea > 0 && unitPrice > 0
      ? Math.round(estimatedArea * unitPrice)
      : Number(item.price) || 0;

  // Giá sau thương lượng / giá chốt
  let finalPrice = 0;
  if (!isCancelled) {
    if (Number(item.finalPrice) > 0) {
      finalPrice = Number(item.finalPrice);
    } else if (Number(item.price) > 0) {
      finalPrice = Number(item.price);
    } else if (effectiveArea > 0 && unitPrice > 0) {
      finalPrice = Math.round(effectiveArea * unitPrice);
    } else {
      finalPrice = originalPrice;
    }
  }

  const isNegotiated =
    !isCancelled &&
    originalPrice > 0 &&
    finalPrice > 0 &&
    originalPrice !== finalPrice;

  return {
    isCancelled,
    originalPrice,
    finalPrice,
    effectiveArea,
    actualArea: actualArea > 0 ? actualArea : null,
    estimatedArea: estimatedArea > 0 ? estimatedArea : null,
    unitPrice,
    isNegotiated,
  };
}

/**
 * Tính tổng giá trị thực tế của các hạng mục còn hiệu lực trong đơn hàng
 * @param {Object} booking
 * @returns {number}
 */
export function calculateActiveTotal(booking) {
  if (!booking) return 0;
  const services = booking.bookingServices || [];
  const activeServices = services.filter((s) => !Boolean(s?.cancelled));

  let itemsTotal = 0;
  let hasValidItems = false;
  if (activeServices.length > 0) {
    itemsTotal = activeServices.reduce((sum, item) => {
      const { finalPrice } = getItemPriceInfo(item, booking);
      return sum + (finalPrice || 0);
    }, 0);
    hasValidItems = true;
  }

  // Phân tích vật tư sơn theo khảo sát thực tế (loại trừ vật tư của các dịch vụ đã bị hủy)
  const cancelledServiceIds = new Set(
    services.filter((s) => Boolean(s?.cancelled)).map((s) => String(s.id))
  );

  let materialCost = 0;
  if (Array.isArray(booking.surveyMaterials) && booking.surveyMaterials.length > 0) {
    materialCost = booking.surveyMaterials.reduce((sum, m) => {
      // Nếu vật tư thuộc về gói dịch vụ đã bị hủy -> loại bỏ hoàn toàn
      if (m.bookingServiceId && cancelledServiceIds.has(String(m.bookingServiceId))) {
        return sum;
      }
      const qty = Number(m.quantity || 1);
      const uPrice = Number(m.unitPrice || 0);
      return sum + (m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : qty * uPrice);
    }, 0);
  } else {
    const rawJson =
      booking.surveyMaterialsJson ||
      booking.latestDetail?.surveyMaterialsJson ||
      (booking.bookingDetails && booking.bookingDetails[0]?.surveyMaterialsJson);
    if (rawJson) {
      try {
        const parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
        if (Array.isArray(parsed) && parsed.length > 0) {
          materialCost = parsed.reduce((sum, m) => {
            if (m.bookingServiceId && cancelledServiceIds.has(String(m.bookingServiceId))) {
              return sum;
            }
            const qty = Number(m.quantity || 1);
            const uPrice = Number(m.unitPrice || 0);
            return sum + (m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : qty * uPrice);
          }, 0);
        }
      } catch (e) {
        // ignore
      }
    }
  }

  if (materialCost <= 0 && activeServices.length > 0) {
    materialCost = Number(
      booking.baseMaterialCost ||
        booking.latestDetail?.baseMaterialCost ||
        (booking.bookingDetails && booking.bookingDetails[0]?.baseMaterialCost) ||
        0
    );
  }

  const surveyCalculatedTotal = itemsTotal + materialCost;

  let total = Number(booking.totalAmount) || 0;

  // Nếu đang ở trạng thái khảo sát xong chờ admin báo giá (WAITING_ADMIN_QUOTE)
  // hoặc totalAmount chưa có/bằng 0: ưu tiên tổng tính từ khảo sát (nhân công + vật tư)
  if (booking.status === "WAITING_ADMIN_QUOTE") {
    if (surveyCalculatedTotal > 0) {
      total = surveyCalculatedTotal;
    } else if (Number(booking.suggestedTotalPrice) > 0) {
      total = Number(booking.suggestedTotalPrice);
    }
  } else if (services.some((s) => Boolean(s?.cancelled)) || total <= 0) {
    if (surveyCalculatedTotal > 0) {
      total = surveyCalculatedTotal;
    } else if (hasValidItems && itemsTotal > 0) {
      total = itemsTotal;
    } else if (Number(booking.suggestedTotalPrice) > 0) {
      total = Number(booking.suggestedTotalPrice);
    }
  }

  return Math.round(total);
}

/**
 * Tính tiền cọc 30%
 */
export function calculateDeposit(total) {
  const num = Number(total) || 0;
  return Math.round(num * FINANCIAL_RATES.DEPOSIT_RATE);
}

/**
 * Tính tiền tất toán 70% theo mô hình trọn gói Fixed-Price (Tuyệt đối không thu thêm tiền vật tư thiếu từ khách)
 */
export function calculateRemaining(total, materialCostTotal = 0) {
  const num = Number(total) || 0;
  const baseRemaining = Math.max(0, num - calculateDeposit(num));
  return Math.round(baseRemaining);
}

/**
 * Tính toán tài chính tổng hợp toàn bộ thông số của đơn hàng theo mô hình trọn gói
 * @param {Object} booking
 * @param {Array} dailyReports
 */
export function calculateFinancials(booking, dailyReports = []) {
  const total = calculateActiveTotal(booking);
  const hasCancelledServices = (booking?.bookingServices || []).some((s) => Boolean(s?.cancelled));
  const deposit =
    !hasCancelledServices && booking?.depositAmount && Number(booking.depositAmount) > 0
      ? Math.round(Number(booking.depositAmount))
      : calculateDeposit(total);

  const baseRemaining =
    !hasCancelledServices && booking?.remainingAmount && Number(booking.remainingAmount) > 0
      ? Math.round(Number(booking.remainingAmount))
      : Math.max(0, total - deposit);

  const materialCostTotal = Array.isArray(dailyReports)
    ? dailyReports.reduce((sum, r) => sum + (Number(r?.materialCost) || 0), 0)
    : 0;

  // Hợp đồng trọn gói: khách chỉ thanh toán đúng số tiền còn lại 70%, công ty tự chịu vật tư thiếu
  const finalPaymentRequired = baseRemaining;

  const isDepositPaid = Boolean(
    booking?.depositPaid ||
      booking?.paymentStatus === "DEPOSIT_PAID" ||
      booking?.paymentStatus === "FULLY_PAID" ||
      [
        "DEPOSIT_CONFIRMED",
        "CONTRACT_APPROVED",
        "ASSIGNED",
        "PROCESSING",
        "WORKER_COMPLETED",
        "WAITING_FINAL_PAYMENT",
        "COMPLETED",
        "PAID_TO_STAFF",
      ].includes(booking?.status)
  );

  const isFinalPaid = Boolean(
    booking?.finalPaid ||
      booking?.paymentStatus === "FULLY_PAID" ||
      booking?.status === "PAID_TO_STAFF" ||
      booking?.status === "COMPLETED"
  );

  let collected = 0;
  if (isFinalPaid) {
    collected = total;
  } else if (isDepositPaid) {
    collected = deposit;
  }

  const uncollected = Math.max(0, total - collected);

  // Chi phí vật tư gốc (baseMaterialCost): lấy từ booking hoặc bookingDetail hoặc surveyMaterials
  const bookingServicesList = booking?.bookingServices || [];
  const cancelledServiceIdsInFin = new Set(
    bookingServicesList.filter((s) => Boolean(s?.cancelled)).map((s) => String(s.id))
  );

  let baseMaterialCost = 0;
  if (Array.isArray(booking?.surveyMaterials) && booking.surveyMaterials.length > 0) {
    baseMaterialCost = booking.surveyMaterials.reduce((sum, m) => {
      if (m.bookingServiceId && cancelledServiceIdsInFin.has(String(m.bookingServiceId))) {
        return sum;
      }
      const qty = Number(m.quantity || 1);
      const uPrice = Number(m.unitPrice || 0);
      return sum + (m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : qty * uPrice);
    }, 0);
  } else {
    const rawJson =
      booking?.surveyMaterialsJson ||
      booking?.latestDetail?.surveyMaterialsJson ||
      (booking?.bookingDetails && booking?.bookingDetails[0]?.surveyMaterialsJson);
    if (rawJson) {
      try {
        const parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
        if (Array.isArray(parsed) && parsed.length > 0) {
          baseMaterialCost = parsed.reduce((sum, m) => {
            if (m.bookingServiceId && cancelledServiceIdsInFin.has(String(m.bookingServiceId))) {
              return sum;
            }
            const qty = Number(m.quantity || 1);
            const uPrice = Number(m.unitPrice || 0);
            return sum + (m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : qty * uPrice);
          }, 0);
        }
      } catch (e) {
        // ignore
      }
    }
  }

  const activeServicesInFin = bookingServicesList.filter((s) => !Boolean(s?.cancelled));
  if (baseMaterialCost <= 0 && activeServicesInFin.length > 0) {
    baseMaterialCost = Number(
      booking?.baseMaterialCost ||
        booking?.latestDetail?.baseMaterialCost ||
        (booking?.bookingDetails && booking.bookingDetails[0]?.baseMaterialCost) ||
        booking?.materialCost ||
        0
    );
  }

  // Quỹ nhân công thuần (NetLaborPool) = Math.max(0, totalPrice - baseMaterialCost)
  // Chỉ lấy phần tiền công dịch vụ để chia, không lẹm vào tiền thùng sơn
  const netLaborPool = Math.max(0, total - baseMaterialCost);

  // extraMaterialCost: chi phí vật tư phát sinh báo qua DailyReport (Hệ thống tự chịu, hoàn ứng 100% cho Giám sát)
  const extraMaterialCost = materialCostTotal;

  // Thù lao Thợ Kỹ thuật = NetLaborPool * 60%
  const workerPayout = Math.round(netLaborPool * FINANCIAL_RATES.TECHNICIAN_RATE);

  // Thù lao Giám sát viên = (NetLaborPool * 10%) + extraMaterialCost (Gồm 10% công giám sát + hoàn ứng 100% tiền mua vật tư thiếu)
  const supervisorPayout =
    Math.round(netLaborPool * FINANCIAL_RATES.SUPERVISOR_RATE) + extraMaterialCost;

  // Lợi nhuận ròng Công ty = (NetLaborPool * 30%) - extraMaterialCost (Trích từ 30% quản lý sàn để bù phần vật tư thiếu)
  const platformNetProfit =
    Math.round(netLaborPool * FINANCIAL_RATES.PLATFORM_RATE) - extraMaterialCost;

  const services = booking?.bookingServices || [];
  return {
    total,
    deposit,
    remaining: baseRemaining,
    materialCostTotal: extraMaterialCost,
    extraMaterialCost,
    origMaterialCost: baseMaterialCost,
    baseMaterialCost,
    netLaborPool,
    finalPaymentRequired,
    isDepositPaid,
    isFinalPaid,
    collected,
    uncollected,
    workerPayout,
    supervisorPayout,
    platformNetProfit,
    activeServicesCount: services.filter((s) => !Boolean(s?.cancelled)).length,
    cancelledServicesCount: services.filter((s) => Boolean(s?.cancelled)).length,
  };
}

/**
 * Tính thù lao chuẩn xác cho Nhân viên (Giám sát hoặc Thợ)
 * @param {Object} job Đơn công việc (Booking)
 * @param {Object} user Người dùng hiện tại
 * @param {string} role "ROLE_SURVEYOR" | "ROLE_TECHNICIAN"
 * @param {Array} dailyReports Danh sách báo cáo phát sinh
 */
export function calculateStaffWage(
  job,
  user,
  role = "ROLE_TECHNICIAN",
  dailyReports = []
) {
  if (!job) {
    return {
      amount: 0,
      isDraft: false,
      label: "0 ₫",
      formattedAmount: "0 ₫",
      totalContract: 0,
      netLaborPool: 0,
      myItems: [],
      activeItems: [],
    };
  }

  const isSurveyor =
    role === "ROLE_SURVEYOR" ||
    role === "SURVEYOR" ||
    role === "ROLE_SUPERVISOR" ||
    role === "SUPERVISOR";

  const financials = calculateFinancials(job, dailyReports);
  const { total, netLaborPool, materialCostTotal } = financials;

  // Nếu đơn hàng chưa chốt báo giá / chưa có tổng tiền hợp lệ
  const isPreQuoteStage = [
    "PENDING",
    "SURVEY_ASSIGNED",
    "SURVEYOR_ACCEPTED",
    "SURVEYING",
    "WAITING_ADMIN_QUOTE",
  ].includes(job.status);

  if (isPreQuoteStage && total <= 0) {
    return {
      amount: 0,
      isDraft: true,
      label: "Chưa chốt báo giá",
      formattedAmount: "Chưa chốt báo giá",
      totalContract: 0,
      netLaborPool: 0,
      myItems: [],
      activeItems: [],
    };
  }

  // 1. Giám sát: 10% Quỹ nhân công thuần + chi phí vật tư phát sinh
  if (isSurveyor) {
    const amount = financials.supervisorPayout;
    return {
      amount,
      isDraft: false,
      label: formatMoney(amount),
      formattedAmount: formatMoney(amount),
      totalContract: total,
      netLaborPool,
      materialCostTotal,
      myItems: [],
      activeItems: [],
    };
  }

  // 2. Thợ kỹ thuật: 60% Quỹ nhân công thuần theo tỷ lệ các gói phụ trách
  const allServices = job.bookingServices || [];
  const activeItems = allServices.filter((s) => !Boolean(s?.cancelled));

  const myItems = activeItems.filter(
    (s) =>
      (user?.id && s.technicianId && String(s.technicianId) === String(user.id)) ||
      (user?.username &&
        s.technicianName &&
        s.technicianName.toLowerCase() === user.username.toLowerCase())
  );

  const totalWorkerPool = netLaborPool * FINANCIAL_RATES.TECHNICIAN_RATE;

  // Tính tổng tiền các gói do thợ này phụ trách
  const myItemsTotal = myItems.reduce((sum, item) => {
    const { finalPrice } = getItemPriceInfo(item, job);
    return sum + finalPrice;
  }, 0);

  // Tính tổng tiền tất cả các gói active
  const allActiveItemsTotal = activeItems.reduce((sum, item) => {
    const { finalPrice } = getItemPriceInfo(item, job);
    return sum + finalPrice;
  }, 0);

  let techAmount = 0;
  if (myItems.length > 0 && allActiveItemsTotal > 0 && myItemsTotal > 0) {
    techAmount = Math.round((totalWorkerPool * myItemsTotal) / allActiveItemsTotal);
  } else {
    // Nếu đơn được gán trực tiếp cho thợ này ở cấp booking
    const isDirectJobTech =
      (user?.id && job.technicianId && String(job.technicianId) === String(user.id)) ||
      (user?.username &&
        job.technicianName &&
        job.technicianName.toLowerCase() === user.username.toLowerCase());

    if (isDirectJobTech) {
      techAmount = Math.round(totalWorkerPool);
    } else {
      techAmount = Math.round(totalWorkerPool);
    }
  }

  return {
    amount: techAmount,
    isDraft: false,
    label: formatMoney(techAmount),
    formattedAmount: formatMoney(techAmount),
    totalContract: total,
    netLaborPool,
    myItems,
    activeItems,
  };
}
