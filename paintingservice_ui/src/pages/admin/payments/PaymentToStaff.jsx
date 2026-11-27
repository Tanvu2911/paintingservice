import { useState, useEffect, useMemo } from "react";
import { useOutletContext, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import {
  RefreshCw,
  Search,
  CreditCard,
  Wallet,
  ShieldAlert,
} from "lucide-react";
import AxiosConfig from "../../../util/AxiosConfig";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import StaffBookingPayoutTab from "./components/StaffBookingPayoutTab";
import StaffWarrantyPayoutTab from "./components/StaffWarrantyPayoutTab";
import CustomerRevenueTab from "./components/CustomerRevenueTab";
import ReconciliationLedgerTab from "./components/ReconciliationLedgerTab";
import StaffPayoutModal from "../../../components/common/StaffPayoutModal";
import { formatMoney } from "../../../util/formatters";
import { getVietQRBankCode, calculateFinancials, getItemPriceInfo } from "../../../util/orderFlowUtils";

// ── Helper: parse date (ISO string hoặc array từ Jackson)
function parseDate(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const [y, m, d] = raw;
    return new Date(y, m - 1, d);
  }
  const dt = new Date(raw);
  return isNaN(dt.getTime()) ? null : dt;
}

function fmtDate(raw) {
  const d = parseDate(raw);
  return d ? d.toLocaleDateString("vi-VN") : "—";
}

// ── KPI summary strip (4 thẻ tài chính tinh gọn)
function KpiStrip({ items }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((k) => (
        <div key={k.label} className={`bg-white rounded-2xl border border-slate-100 shadow-xs p-4 border-t-2 ${k.accent} flex flex-col justify-between`}>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{k.label}</p>
            <p className="text-xl font-black text-slate-800 mt-1 leading-tight">{k.value}</p>
          </div>
          {k.sub && <p className="text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-50">{k.sub}</p>}
        </div>
      ))}
    </div>
  );
}

export default function PaymentToStaff() {
  const { showToast } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [salaryHistories, setSalaryHistories] = useState([]);
  const [allStaff, setAllStaff] = useState([]);
  const [warrantyClaims, setWarrantyClaims] = useState([]);

  // UI state
  const initialTab = searchParams.get("tab") || location.state?.tab || "CUSTOMER";
  const initialSearch = searchParams.get("search") ?? location.state?.search ?? "";

  const [activeTab, setActiveTab] = useState(initialTab); // "CUSTOMER" | "STAFF" | "WARRANTY" | "RECONCILIATION"
  const [customerSubTab, setCustomerSubTab] = useState("ALL");
  const [search, setSearch] = useState(String(initialSearch));
  const [paymentFilter, setPaymentFilter] = useState("ALL"); // "ALL" | "PAID_ALL" | "PAID_DEPOSIT" | "UNPAID"
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState("ALL"); // "ALL" | "IN" | "OUT"
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState("ALL"); // "ALL" | "COMPLETED" | "PENDING"
  const [payoutModal, setPayoutModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = searchParams.get("tab") || location.state?.tab;
    if (t) setActiveTab(t);
    const s = searchParams.get("search") ?? location.state?.search;
    if (s !== undefined && s !== null) setSearch(String(s));
  }, [location.state, searchParams]);

  const loadData = async (isRefresh = false) => {
    setLoading(true);
    try {
      const [bR, sR, stR, wR] = await Promise.all([
        AxiosConfig.get("/bookings"),
        AxiosConfig.get("/salary-histories").catch(() => ({ data: [] })),
        AxiosConfig.get("/staff").catch(() => ({ data: [] })),
        AxiosConfig.get("/warranty-claims").catch(() => ({ data: [] })),
      ]);
      const norm = (d) => (Array.isArray(d) ? d : d?.content || []);
      setOrders(norm(bR.data));
      setSalaryHistories(norm(sR.data));
      setAllStaff(norm(stR.data));
      setWarrantyClaims(norm(wR.data));
      if (isRefresh) showToast?.("Đã làm mới dữ liệu thanh toán & đối soát!", "success");
    } catch {
      showToast?.("Lỗi tải dữ liệu thanh toán", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // ── Helpers Lấy lương nhân sự chuẩn xác theo ID và Vai trò
  const getSalary = (bookingId, staffId, role, defaultAmt) => {
    const rec = salaryHistories.find((s) => {
      const bId = Number(s.bookingId || s.booking?.id);
      if (bId !== Number(bookingId)) return false;

      const sWorkerId = Number(s.workerId || s.worker?.id || s.worker?.userId);
      const targetStaffId = Number(staffId);

      if (targetStaffId && sWorkerId) {
        return sWorkerId === targetStaffId;
      }
      if (role && s.roleInBooking) {
        return s.roleInBooking.toUpperCase() === role.toUpperCase();
      }
      return false;
    });

    return {
      amount: rec ? Number(rec.amountEarned) || defaultAmt : defaultAmt,
      isPaid: rec?.paymentStatus === "PAID",
      paidAt: rec?.paidAt,
      id: rec?.id
    };
  };

  const getStaffProfile = (id, username) =>
    allStaff.find((s) => Number(s.userId || s.id) === Number(id) || s.username === username);

  const openPayoutQR = (order, staffId, staffName, role, amount) => {
    const fin = calculateFinancials(order);
    if (!fin.isFinalPaid) {
      showToast?.("Chỉ có thể quyết toán thù lao khi khách hàng đã hoàn tất mọi thanh toán!", "warning");
      return;
    }
    const sp = getStaffProfile(staffId, staffName);
    setPayoutModal({
      isWarranty: false,
      orderId: order.id, staffId, staffName, role, amount,
      bankName: sp?.bankName || "MB Bank",
      bankCode: getVietQRBankCode(sp?.bankName || "MB Bank"),
      bankAccountNumber: sp?.bankAccountNumber || sp?.phoneNumber || "—",
      bankAccountName: sp?.bankAccountName || staffName,
    });
  };

  const openWarrantyPayoutQR = (claim, staffId, staffName, role, amount, extra = {}) => {
    const sp = getStaffProfile(staffId, staffName);
    const isCustomerFault = claim.faultType === "CUSTOMER_FAULT" || Number(claim.finalSupportPrice) > 0;
    const isOldWorker = Boolean(
      role === "TECHNICIAN" &&
      claim.technicianId && (
        (claim.previousTechnicianId && String(claim.technicianId) === String(claim.previousTechnicianId)) ||
        (claim.previousTechnicians || []).some((pt) => String(pt.technicianId) === String(claim.technicianId))
      )
    );

    setPayoutModal({
      isWarranty: true,
      claimId: claim.id,
      orderId: claim.bookingId,
      staffId,
      staffName,
      role,
      amount: amount !== undefined ? amount : (role === "SURVEYOR" ? 100000 : 200000),
      isCustomerFault,
      customerPaid: Boolean(claim.customerPaid),
      finalSupportPrice: Number(claim.finalSupportPrice) || 0,
      isOldWorker,
      bankName: sp?.bankName || "MB Bank",
      bankCode: getVietQRBankCode(sp?.bankName || "MB Bank"),
      bankAccountNumber: sp?.bankAccountNumber || sp?.phoneNumber || "—",
      bankAccountName: sp?.bankAccountName || staffName,
      ...extra,
    });
  };

  const confirmPayout = async () => {
    if (!payoutModal) return;
    try {
      setSubmitting(true);
      if (payoutModal.isWarranty) {
        const payAmount = payoutModal.amount !== undefined ? payoutModal.amount : 0;
        const res = await AxiosConfig.post(
          `/payments/warranty-staff-payout?claimId=${payoutModal.claimId}&staffId=${payoutModal.staffId}&role=${payoutModal.role}&amount=${payAmount}`
        );
        showToast?.(res.data?.message || "Đã quyết toán thù lao bảo hành thành công!", "success");
      } else {
        const res = await AxiosConfig.post(
          `/payments/staff-payout?bookingId=${payoutModal.orderId}&staffId=${payoutModal.staffId}&role=${payoutModal.role}`
        );
        showToast?.(res.data?.message || "Đã quyết toán thù lao thành công!", "success");
      }
      setPayoutModal(null);
      await loadData();
    } catch (err) {
      showToast?.(err.response?.data?.message || "Lỗi xác nhận quyết toán", "error");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Tính KPI Toàn Diện Chuẩn Xác (Đồng bộ 100% với Dashboard)
  const kpi = useMemo(() => {
    let depositCollected = 0;
    let finalCollected = 0;
    let totalContractValue = 0;

    orders.forEach((o) => {
      const fin = calculateFinancials(o);
      totalContractValue += fin.total;

      if (fin.isFinalPaid) {
        depositCollected += fin.deposit;
        finalCollected += fin.remaining;
      } else if (fin.isDepositPaid) {
        depositCollected += fin.deposit;
      }
    });

    // Chi trả nhân viên
    const staffPaid = salaryHistories
      .filter((s) => s.paymentStatus === "PAID")
      .reduce((sum, s) => sum + (Number(s.amountEarned) || 0), 0);

    let staffPending = 0;
    orders.forEach((o) => {
      const fin = calculateFinancials(o);
      const surveyDefault = fin.supervisorPayout;
      const workerDefault = fin.workerPayout;

      const supS = getSalary(o.id, o.supervisorId, "SURVEYOR", surveyDefault);
      const worS = getSalary(o.id, o.technicianId, "TECHNICIAN", workerDefault);

      // Nếu đơn đã cọc hoặc đã xong mà nhân viên chưa nhận tiền
      if (o.supervisorId && !supS.isPaid && (fin.isDepositPaid || fin.isFinalPaid)) {
        staffPending += supS.amount;
      }

      const srvItems = (o.bookingServices || []).filter((bs) => bs.technicianId && !bs.cancelled);
      if (srvItems.length > 0) {
        const techMap = {};
        srvItems.forEach((bs) => {
          const tId = bs.technicianId;
          if (!techMap[tId]) techMap[tId] = 0;
          techMap[tId] += getItemPriceInfo(bs, o).finalPrice;
        });
        const totalServicePrice = Object.values(techMap).reduce((a, b) => a + b, 0);
        const uniqueTechIds = Object.keys(techMap);
        uniqueTechIds.forEach((tId) => {
          let allocatedWage = workerDefault;
          if (totalServicePrice > 0 && techMap[tId] > 0) {
            allocatedWage = Math.round((workerDefault * techMap[tId]) / totalServicePrice);
          } else {
            allocatedWage = Math.round(workerDefault / uniqueTechIds.length);
          }
          const s = getSalary(o.id, tId, "TECHNICIAN", allocatedWage);
          if (!s.isPaid && (fin.isDepositPaid || fin.isFinalPaid)) {
            staffPending += s.amount;
          }
        });
      } else if (o.technicianId && !worS.isPaid && (fin.isDepositPaid || fin.isFinalPaid)) {
        staffPending += worS.amount;
      }
    });

    const totalBookingCollected = depositCollected + finalCollected;

    let warrantyStaffPaidTotal = 0;
    let warrantyStaffPendingTotal = 0;
    let companyFaultStaffPaid = 0;
    let warrantyCustomerPaidTotal = 0;
    let warrantyCustomerPendingTotal = 0;

    warrantyClaims.forEach((c) => {
      const price = Number(c.finalSupportPrice) || Number(c.suggestedPrice) || 0;
      if (price > 0) {
        if (c.customerPaid || c.customerAccepted) {
          warrantyCustomerPaidTotal += price;
        } else {
          warrantyCustomerPendingTotal += price;
        }
      }

      const isCustomerFault = c.faultType === "CUSTOMER_FAULT" || price > 0;
      const isOldWorker = Boolean(
        c.technicianId && (
          (c.previousTechnicianId && String(c.technicianId) === String(c.previousTechnicianId)) ||
          (c.previousTechnicians || []).some((pt) => String(pt.technicianId) === String(c.technicianId))
        )
      );

      let defaultWorkerAmt = 200000;
      if (isCustomerFault) {
        defaultWorkerAmt = price > 0 ? Math.round(price * 0.60) : 200000;
      } else if (isOldWorker) {
        defaultWorkerAmt = 0;
      }

      const defaultSurveyorAmt = isCustomerFault
        ? (price > 0 ? Math.round(price * 0.10) : 100000)
        : 100000;

      const surAmt = c.surveyorSalary != null ? Number(c.surveyorSalary) : defaultSurveyorAmt;
      const worAmt = c.workerSalary != null ? Number(c.workerSalary) : defaultWorkerAmt;

      if (c.surveyorId) {
        if (c.surveyorPaid) warrantyStaffPaidTotal += surAmt;
        else warrantyStaffPendingTotal += surAmt;
      }
      if (c.technicianId) {
        if (c.workerPaid) warrantyStaffPaidTotal += worAmt;
        else warrantyStaffPendingTotal += worAmt;
      }
      if (c.faultType !== "CUSTOMER_FAULT") {
        if (c.surveyorPaid) companyFaultStaffPaid += surAmt;
        if (c.workerPaid) companyFaultStaffPaid += worAmt;
      }
    });

    const totalCollected = totalBookingCollected + warrantyCustomerPaidTotal;
    const systemNetBalance = totalCollected - staffPaid - warrantyStaffPaidTotal;

    return {
      totalOrders: orders.length,
      totalContractValue,
      depositCollected,
      finalCollected,
      totalBookingCollected,
      warrantyCustomerPaidTotal,
      warrantyCustomerPendingTotal,
      totalCollected,
      pendingCollection: Math.max(0, totalContractValue - totalBookingCollected),
      staffPaid,
      staffPending,
      systemNetBalance,
      warrantyStaffPaidTotal,
      warrantyStaffPendingTotal,
      companyFaultStaffPaid,
    };
  }, [orders, salaryHistories, warrantyClaims]);

  const filteredWarrantyClaims = useMemo(() => {
    return warrantyClaims.filter((c) => {
      if (!search) return true;
      const s = search.toLowerCase().trim();
      const sq = s.replace(/^#/, "");
      return (
        String(c.id) === sq ||
        String(c.id).includes(sq) ||
        String(c.bookingId) === sq ||
        String(c.bookingId).includes(sq) ||
        (c.customerName && c.customerName.toLowerCase().includes(s)) ||
        (c.surveyorName && c.surveyorName.toLowerCase().includes(s)) ||
        (c.technicianName && c.technicianName.toLowerCase().includes(s))
      );
    });
  }, [warrantyClaims, search]);

  // ── Danh sách sổ cái Đối soát (Inflow & Outflow Transactions)
  const reconciliationLedger = useMemo(() => {
    const list = [];

    // 1. Dòng tiền VÀO (+) từ Khách hàng hợp đồng gốc
    orders.forEach((o) => {
      const fin = calculateFinancials(o);
      const customerName = o.customerName || o.customer?.fullName || o.customer?.username || "Khách hàng";

      if (fin.isDepositPaid) {
        list.push({
          id: `IN-DEP-${o.id}`,
          bookingId: o.id,
          type: "IN",
          category: "Thu tiền cọc (30%)",
          party: customerName,
          partyRole: "Khách hàng",
          amount: fin.deposit,
          status: "COMPLETED",
          statusText: "Đã thu cọc",
          date: o.createdAt,
          rawDate: parseDate(o.createdAt),
          order: o,
        });
      } else {
        list.push({
          id: `IN-DEP-PENDING-${o.id}`,
          bookingId: o.id,
          type: "IN",
          category: "Tiền cọc (30%)",
          party: customerName,
          partyRole: "Khách hàng",
          amount: fin.deposit,
          status: "PENDING",
          statusText: "Chưa thu cọc",
          date: o.createdAt,
          rawDate: parseDate(o.createdAt),
          order: o,
        });
      }

      if (fin.isFinalPaid) {
        list.push({
          id: `IN-FIN-${o.id}`,
          bookingId: o.id,
          type: "IN",
          category: "Thu tất toán (70%)",
          party: customerName,
          partyRole: "Khách hàng",
          amount: fin.remaining,
          status: "COMPLETED",
          statusText: "Đã thu tất toán",
          date: o.createdAt,
          rawDate: parseDate(o.createdAt),
          order: o,
        });
      } else if (fin.isDepositPaid) {
        list.push({
          id: `IN-FIN-PENDING-${o.id}`,
          bookingId: o.id,
          type: "IN",
          category: "Tất toán (70%)",
          party: customerName,
          partyRole: "Khách hàng",
          amount: fin.remaining,
          status: "PENDING",
          statusText: "Chờ tất toán",
          date: o.createdAt,
          rawDate: parseDate(o.createdAt),
          order: o,
        });
      }
    });

    // 2. Dòng tiền RA (-) Chi trả Nhân sự đơn gốc
    orders.forEach((o) => {
      const fin = calculateFinancials(o);
      const total = fin.total;
      const surveyDefault = fin.supervisorPayout;
      const workerDefault = fin.workerPayout;

      if (o.supervisorId) {
        const supS = getSalary(o.id, o.supervisorId, "SURVEYOR", surveyDefault);
        list.push({
          id: `OUT-SUP-${o.id}-${o.supervisorId}`,
          bookingId: o.id,
          staffId: o.supervisorId,
          role: "SURVEYOR",
          type: "OUT",
          category: "Thù lao Giám sát (10% + VT)",
          party: o.supervisorName || "Giám sát viên",
          partyRole: "Giám sát viên",
          amount: supS.amount,
          status: supS.isPaid ? "COMPLETED" : "PENDING",
          statusText: supS.isPaid ? "Đã chi trả" : "Chờ quyết toán",
          date: supS.paidAt || o.createdAt,
          rawDate: parseDate(supS.paidAt || o.createdAt),
          order: o,
          canPayout: !supS.isPaid,
        });
      }

      // Kiểm tra xem đơn có chia thợ theo từng dịch vụ không (Quan hệ N - N)
      const serviceItemsWithTech = (o.bookingServices || []).filter(
        (bs) => bs.technicianId && !bs.cancelled
      );

      if (serviceItemsWithTech.length > 0) {
        // Nhóm theo từng thợ được phân công trong các dịch vụ con
        const techMap = {};
        serviceItemsWithTech.forEach((bs) => {
          const tId = bs.technicianId;
          if (!techMap[tId]) {
            techMap[tId] = {
              technicianId: tId,
              technicianName: bs.technicianName,
              services: [],
              subtotalPrice: 0,
            };
          }
          techMap[tId].services.push(bs.serviceName || "Dịch vụ");
          const itemPrice = getItemPriceInfo(bs, o).finalPrice;
          techMap[tId].subtotalPrice += itemPrice;
        });

        const totalServicePrice = Object.values(techMap).reduce(
          (sum, t) => sum + t.subtotalPrice,
          0
        );

        Object.values(techMap).forEach((tInfo) => {
          let allocatedWage = workerDefault;
          if (totalServicePrice > 0) {
            allocatedWage = Math.round(
              (workerDefault * tInfo.subtotalPrice) / totalServicePrice
            );
          } else {
            allocatedWage = Math.round(
              workerDefault / Object.keys(techMap).length
            );
          }

          const worS = getSalary(
            o.id,
            tInfo.technicianId,
            "TECHNICIAN",
            allocatedWage
          );
          list.push({
            id: `OUT-WOR-${o.id}-${tInfo.technicianId}`,
            bookingId: o.id,
            staffId: tInfo.technicianId,
            role: "TECHNICIAN",
            type: "OUT",
            category: `Thù lao Kỹ thuật (${tInfo.services.join(", ")})`,
            party: tInfo.technicianName || `Thợ #${tInfo.technicianId}`,
            partyRole: "Đội thợ thi công",
            amount: worS.amount,
            status: worS.isPaid ? "COMPLETED" : "PENDING",
            statusText: worS.isPaid ? "Đã chi trả" : "Chờ quyết toán",
            date: worS.paidAt || o.createdAt,
            rawDate: parseDate(worS.paidAt || o.createdAt),
            order: o,
            canPayout: !worS.isPaid,
          });
        });
      } else if (o.technicianId) {
        const worS = getSalary(o.id, o.technicianId, "TECHNICIAN", workerDefault);
        list.push({
          id: `OUT-WOR-${o.id}-${o.technicianId}`,
          bookingId: o.id,
          staffId: o.technicianId,
          role: "TECHNICIAN",
          type: "OUT",
          category: "Thù lao Kỹ thuật (60%)",
          party: o.technicianName || "Kỹ thuật viên",
          partyRole: "Đội thợ thi công",
          amount: worS.amount,
          status: worS.isPaid ? "COMPLETED" : "PENDING",
          statusText: worS.isPaid ? "Đã chi trả" : "Chờ quyết toán",
          date: worS.paidAt || o.createdAt,
          rawDate: parseDate(worS.paidAt || o.createdAt),
          order: o,
          canPayout: !worS.isPaid,
        });
      }
    });

    // 3. Dòng tiền VÀO (+) từ Khách hàng đóng phí hỗ trợ Bảo hành
    warrantyClaims.forEach((c) => {
      const price = Number(c.finalSupportPrice) || Number(c.suggestedPrice) || 0;
      if (price > 0) {
        const isPaid = Boolean(c.customerPaid || c.customerAccepted);
        list.push({
          id: `IN-WAR-${c.id}`,
          bookingId: c.bookingId,
          type: "IN",
          category: `Thu phí hỗ trợ BH #${c.id}`,
          party: c.customerName || "Khách hàng",
          partyRole: "Khách hàng",
          amount: price,
          status: isPaid ? "COMPLETED" : "PENDING",
          statusText: isPaid ? "Đã thu tiền" : "Chờ khách đóng",
          date: c.createdAt,
          rawDate: parseDate(c.createdAt),
          order: { id: c.bookingId, customerName: c.customerName, address: c.address },
        });
      }

      // 4. Dòng tiền RA (-) Chi trả thù lao bảo hành
      const isCustomerFault = c.faultType === "CUSTOMER_FAULT" || price > 0;
      const isOldWorker = Boolean(
        c.technicianId &&
        c.previousTechnicianId &&
        String(c.technicianId) === String(c.previousTechnicianId)
      );

      let defaultWorkerAmt = 200000;
      let workerDesc = "Thợ mới (Công ty chi)";
      if (isCustomerFault) {
        defaultWorkerAmt = price > 0 ? Math.round(price * 0.60) : 200000;
        workerDesc = "Hưởng 60% tiền khách";
      } else if (isOldWorker) {
        defaultWorkerAmt = 0;
        workerDesc = "Thợ cũ (0đ - Trách nhiệm)";
      }

      const defaultSurveyorAmt = isCustomerFault
        ? (price > 0 ? Math.round(price * 0.10) : 100000)
        : 100000;
      let surveyorDesc = isCustomerFault ? "Hưởng 10% tiền khách" : "Định mức công ty";

      const surAmt = c.surveyorSalary != null ? Number(c.surveyorSalary) : defaultSurveyorAmt;
      const worAmt = c.workerSalary != null ? Number(c.workerSalary) : defaultWorkerAmt;

      if (c.workerSalary != null) {
        workerDesc = "Thù lao do Admin ấn định";
      }
      if (c.surveyorSalary != null) {
        surveyorDesc = "Thù lao do Admin ấn định";
      }

      if (c.surveyorId) {
        const isCompleted = c.surveyorPaid || surAmt === 0;
        list.push({
          id: `OUT-WAR-SUP-${c.id}-${c.surveyorId}`,
          bookingId: c.bookingId,
          staffId: c.surveyorId,
          role: "SURVEYOR",
          type: "OUT",
          category: `Thù lao Giám sát BH #${c.id}`,
          party: c.surveyorName || "Giám sát viên",
          partyRole: "Giám sát viên",
          amount: surAmt,
          status: isCompleted ? "COMPLETED" : "PENDING",
          statusText: c.surveyorPaid ? "Đã quyết toán" : surAmt === 0 ? "Trách nhiệm (0đ)" : "Chờ quyết toán",
          date: c.surveyorPaidAt || c.createdAt,
          rawDate: parseDate(c.surveyorPaidAt || c.createdAt),
          order: { id: c.bookingId, customerName: c.customerName, address: c.address },
          canPayout: !c.surveyorPaid && surAmt > 0,
          isWarranty: true,
          claimId: c.id,
          claim: c,
          payoutNote: surveyorDesc,
        });
      }

      if (c.technicianId) {
        const isCompleted = c.workerPaid || worAmt === 0;
        list.push({
          id: `OUT-WAR-WOR-${c.id}-${c.technicianId}`,
          bookingId: c.bookingId,
          staffId: c.technicianId,
          role: "TECHNICIAN",
          type: "OUT",
          category: `Thù lao Thợ BH #${c.id}`,
          party: c.technicianName || "Kỹ thuật viên",
          partyRole: "Đội thợ thi công",
          amount: worAmt,
          status: isCompleted ? "COMPLETED" : "PENDING",
          statusText: c.workerPaid ? "Đã quyết toán" : worAmt === 0 ? "Trách nhiệm (0đ)" : "Chờ quyết toán",
          date: c.workerPaidAt || c.createdAt,
          rawDate: parseDate(c.workerPaidAt || c.createdAt),
          order: { id: c.bookingId, customerName: c.customerName, address: c.address },
          canPayout: !c.workerPaid && worAmt > 0,
          isWarranty: true,
          claimId: c.id,
          claim: c,
          payoutNote: workerDesc,
        });
      }
    });

    return list.sort((a, b) => (b.rawDate?.getTime() || 0) - (a.rawDate?.getTime() || 0));
  }, [orders, salaryHistories, warrantyClaims]);

  // ── Lọc danh sách theo Tab
  const rawQ = (search || "").toLowerCase().trim();
  const q = rawQ.replace(/^#/, "");

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchSearch = !q || (
        String(o.id) === q ||
        String(o.id).includes(q) ||
        (o.customerName || o.customer?.fullName || o.customer?.username || "").toLowerCase().includes(rawQ) ||
        (o.supervisorName || "").toLowerCase().includes(rawQ) ||
        (o.technicianName || "").toLowerCase().includes(rawQ) ||
        (o.address || "").toLowerCase().includes(rawQ)
      );

      if (!matchSearch) return false;

      if (paymentFilter !== "ALL") {
        const fin = calculateFinancials(o);
        if (paymentFilter === "PAID_ALL" && !fin.isFinalPaid) return false;
        if (paymentFilter === "PAID_DEPOSIT" && (!fin.isDepositPaid || fin.isFinalPaid)) return false;
        if (paymentFilter === "UNPAID" && (fin.isDepositPaid || fin.isFinalPaid)) return false;
      }

      return true;
    }).sort((a, b) => Number(b.id) - Number(a.id));
  }, [orders, q, rawQ, paymentFilter]);

  const filteredLedger = useMemo(() => {
    return reconciliationLedger.filter((item) => {
      const matchSearch = !q || (
        String(item.bookingId).includes(q) ||
        (item.party || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q)
      );

      if (!matchSearch) return false;

      if (ledgerTypeFilter !== "ALL" && item.type !== ledgerTypeFilter) return false;
      if (ledgerStatusFilter !== "ALL" && item.status !== ledgerStatusFilter) return false;

      return true;
    });
  }, [reconciliationLedger, q, ledgerTypeFilter, ledgerStatusFilter]);

  const thCls = "py-3.5 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/90";
  const tdCls = "py-3.5 px-4 text-xs";

  return (
    <div className="space-y-6 pb-12">
      {/* ── Header Trung Tâm Thanh Toán & Đối Soát */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 tracking-tight">Quản Lý Thanh Toán & Đối Soát Dòng Tiền</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Tài chính hệ thống
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Phân bổ thù lao: Giám sát 10% (+ Hoàn vật tư) · Kỹ thuật 60% · Phần còn lại kết chuyển Số dư hệ thống
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData(true)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition cursor-pointer shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Làm mới
        </button>
      </div>

      {/* ── 4 THẺ KPI TÀI CHÍNH TINH GỌN */}
      <KpiStrip items={[
        {
          label: "Tổng thực thu từ khách",
          value: formatMoney(kpi.totalCollected),
          sub: `Cọc: ${formatMoney(kpi.depositCollected)} · Tất toán: ${formatMoney(kpi.finalCollected)}`,
          accent: "border-t-blue-500"
        },
        {
          label: "Đã chi trả nhân viên",
          value: formatMoney(kpi.staffPaid),
          sub: "Giám sát (10%+VT) & Kỹ thuật (60%)",
          accent: "border-t-indigo-500"
        },
        {
          label: "Chờ quyết toán nhân viên",
          value: formatMoney(kpi.staffPending),
          sub: `Còn ${orders.filter(o => {
            const fin = calculateFinancials(o);
            const supS = getSalary(o.id, o.supervisorId, "SURVEYOR", fin.supervisorPayout);
            const worS = getSalary(o.id, o.technicianId, "TECHNICIAN", fin.workerPayout);
            return fin.isFinalPaid && (
              (o.supervisorId && !supS.isPaid) ||
              (o.technicianId && !worS.isPaid)
            );
          }).length} đơn cần chi`,
          accent: "border-t-amber-500"
        },
        {
          label: "Số dư hệ thống (Dòng tiền ròng)",
          value: formatMoney(kpi.systemNetBalance),
          sub: `Thực thu KH (-${formatMoney(kpi.staffPaid)} đã chi NV)`,
          accent: "border-t-emerald-500"
        },
      ]} />

      {/* ── Thanh Chuyển Tab & Bộ Lọc */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex gap-1.5 bg-slate-100 p-1.5 rounded-2xl w-full md:w-auto overflow-x-auto">
          {[
            { id: "CUSTOMER", label: "1. Thu tiền công trình", icon: CreditCard, count: orders.length },
            { id: "STAFF", label: "2. Quyết toán nhân viên", icon: UsersIcon, count: orders.filter(o => o.supervisorId || o.technicianId).length },
            { id: "WARRANTY", label: "3. Quyết toán bảo hành", icon: ShieldAlert, count: warrantyClaims.length },
            { id: "RECONCILIATION", label: "4. Sổ cái đối soát dòng tiền", icon: Wallet, count: reconciliationLedger.length },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${active ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? "text-blue-600" : "text-slate-400"}`} />
                <span>{t.label}</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${active ? "bg-blue-50 text-blue-700" : "bg-slate-200 text-slate-600"}`}>
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo mã đơn, khách, nhân viên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>

          {activeTab === "CUSTOMER" && (
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="ALL">Tất cả thanh toán</option>
              <option value="PAID_ALL">Đã thu đủ 100%</option>
              <option value="PAID_DEPOSIT">Đã thu cọc 30%</option>
              <option value="UNPAID">Chưa thu tiền</option>
            </select>
          )}

          {activeTab === "RECONCILIATION" && (
            <div className="flex gap-2">
              <select
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value)}
                className="text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="ALL">Tất cả luồng</option>
                <option value="IN">Dòng tiền Vào (+)</option>
                <option value="OUT">Dòng tiền Ra (-)</option>
              </select>

              <select
                value={ledgerStatusFilter}
                onChange={(e) => setLedgerStatusFilter(e.target.value)}
                className="text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="COMPLETED">Đã hoàn thành</option>
                <option value="PENDING">Chờ xử lý</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* ── Main Content Tabs */}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          {/* ════════════════ TAB 1: THU TIỀN CÔNG TRÌNH (KHÁCH HÀNG) ════════════════ */}
          {activeTab === "CUSTOMER" && (
            <CustomerRevenueTab
              customerSubTab={customerSubTab}
              setCustomerSubTab={setCustomerSubTab}
              filteredOrders={filteredOrders}
              filteredWarrantyClaims={filteredWarrantyClaims}
              kpi={kpi}
              fmtDate={fmtDate}
              navigate={navigate}
              thCls={thCls}
              tdCls={tdCls}
            />
          )}

          {/* ════════════════ TAB 2: QUYẾT TOÁN NHÂN VIÊN ════════════════ */}
          {activeTab === "STAFF" && (
            <StaffBookingPayoutTab
              filteredOrders={filteredOrders}
              getSalary={getSalary}
              openPayoutQR={openPayoutQR}
              navigate={navigate}
              kpi={kpi}
              thCls={thCls}
              tdCls={tdCls}
              search={search}
              handleClearSearch={() => setSearch("")}
            />
          )}

          {/* ════════════════ TAB 3: QUYẾT TOÁN BẢO HÀNH ════════════════ */}
          {activeTab === "WARRANTY" && (
            <StaffWarrantyPayoutTab
              filteredWarrantyClaims={filteredWarrantyClaims}
              openWarrantyPayoutQR={openWarrantyPayoutQR}
              navigate={navigate}
              kpi={kpi}
              thCls={thCls}
              tdCls={tdCls}
              search={search}
              handleClearSearch={() => setSearch("")}
            />
          )}

          {/* ════════════════ TAB 4: SỔ CÁI ĐỐI SOÁT DÒNG TIỀN ════════════════ */}
          {activeTab === "RECONCILIATION" && (
            <ReconciliationLedgerTab
              filteredLedger={filteredLedger}
              kpi={kpi}
              fmtDate={fmtDate}
              openPayoutQR={openPayoutQR}
              openWarrantyPayoutQR={openWarrantyPayoutQR}
              navigate={navigate}
              thCls={thCls}
              tdCls={tdCls}
            />
          )}
        </>
      )}

      {/* ── Modal quyết toán VietQR dùng chung */}
      <StaffPayoutModal
        isOpen={Boolean(payoutModal)}
        onClose={() => setPayoutModal(null)}
        data={payoutModal}
        onChangeAmount={(newAmt) =>
          setPayoutModal((prev) => (prev ? { ...prev, amount: newAmt } : null))
        }
        onConfirm={confirmPayout}
        loading={submitting}
      />
    </div>
  );
}

function UsersIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}