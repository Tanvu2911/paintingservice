import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useParams, useNavigate, useOutletContext, Link } from "react-router-dom";
import AxiosConfig from "../../../util/AxiosConfig";
import StatusBadge from "../../../components/common/StatusBadge";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import OrderTimeline from "./OrderTimeline";
import Modal from "../../../components/common/Modal";
import ContractModal from "../../../components/common/ContractModal";
import ImageLightboxModal from "../../../components/common/ImageLightboxModal";
import AssignStaffModal from "./components/AssignStaffModal";
import SendQuoteModal from "./components/SendQuoteModal";
import AdminSignConfirmModal from "./components/AdminSignConfirmModal";
import OrderDailyReportsModal from "./components/OrderDailyReportsModal";
import OrderPayoutModal from "./components/OrderPayoutModal";
import DailyReportCard from "../../../components/common/DailyReportCard";
import { parseHanoiAddress } from "../../../data/hanoiLocations";
import {
  UserCheck,
  CheckCircle2,
  CheckCircle,
  AlertCircle,
  FileText,
  Calendar,
  MapPin,
  Clock,
  Send,
  PenTool,
  ShieldCheck,
  User,
  Users,
  Check,
  Sparkles,
  ArrowLeft,
  Download,
  Phone,
  Copy,
  CheckCheck,
  ExternalLink,
  Camera,
  Maximize2,
  Paintbrush,
  ReceiptText,
  Wallet,
  Trash2,
  Layers,
  Palette,
} from "lucide-react";
import { exportContractPDF } from "../../../util/contractPdfExport";
import { formatMoney } from "../../../util/formatters";
import { ROLES, hasRole, getRoleLabel } from "../../../util/roleUtils";
import {
  parseNegotiationInfo,
  formatDate,
  parseImageUrls,
  calculateFinancials,
  getItemPriceInfo,
} from "../../../util/orderFlowUtils";

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, showToast } = useOutletContext();

  const [order, setOrder] = useState(null);
  const [bookingDetails, setBookingDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supervisors, setSupervisors] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [assignModal, setAssignModal] = useState(null); // 'supervisor' | 'worker'
  const [selectedId, setSelectedId] = useState("");

  const [copied, setCopied] = useState("");
  const handleCopy = (text, type) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(""), 2000);
  };

  // Hợp đồng
  const [contract, setContract] = useState(null);
  const [contractModalOpen, setContractModalOpen] = useState(false);

  // Báo cáo ngày
  const [dailyReports, setDailyReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsModalOpen, setReportsModalOpen] = useState(false);

  // Quote
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quoteTotal, setQuoteTotal] = useState("");
  const [quoteDeposit, setQuoteDeposit] = useState("");
  const [quoteEstimatedDays, setQuoteEstimatedDays] = useState("3");
  const [quoteWarrantyYears, setQuoteWarrantyYears] = useState("2");

  // Modal Filter Tabs
  const [workerModalTab, setWorkerModalTab] = useState("all");
  const [supervisorModalTab, setSupervisorModalTab] = useState("all");

  // Deposit Confirm & Admin Sign
  const [confirmDepositModal, setConfirmDepositModal] = useState(false);
  const adminSigCanvasRef = useRef(null);
  const [hasAdminSignature, setHasAdminSignature] = useState(false);

  // Payments & Lightbox
  const [payments, setPayments] = useState([]);
  const [previewImage, setPreviewImage] = useState(null);

  // Quyết toán thù lao nhân sự
  const [salaryHistories, setSalaryHistories] = useState([]);
  const [payoutModalData, setPayoutModalData] = useState(null);
  const [submittingPayout, setSubmittingPayout] = useState(false);

  // Phân công thợ cho từng hạng mục dịch vụ (Quan hệ N - N)
  const [assignServiceModal, setAssignServiceModal] = useState(null);
  const [selectedServiceWorkerId, setSelectedServiceWorkerId] = useState("");

  // Tab điều hướng chi tiết gọn gàng: 'labor_material' | 'survey_images' | 'daily_reports' | 'contract_finance'
  const [activeDetailTab, setActiveDetailTab] = useState("labor_material");

  // Init canvas drawing
  useEffect(() => {
    if (confirmDepositModal && adminSigCanvasRef.current) {
      const canvas = adminSigCanvasRef.current;
      const ctx = canvas.getContext("2d");
      let drawing = false;

      const getPos = (evt) => {
        const rect = canvas.getBoundingClientRect();
        if (evt.touches) {
          return {
            x: evt.touches[0].clientX - rect.left,
            y: evt.touches[0].clientY - rect.top,
          };
        }
        return {
          x: evt.clientX - rect.left,
          y: evt.clientY - rect.top,
        };
      };

      const startPos = (e) => {
        e.preventDefault();
        drawing = true;
        setHasAdminSignature(true);
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
      };

      const draw = (e) => {
        if (!drawing) return;
        e.preventDefault();
        const pos = getPos(e);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      };

      const stopPos = () => {
        drawing = false;
        ctx.closePath();
      };

      canvas.addEventListener("mousedown", startPos);
      canvas.addEventListener("mousemove", draw);
      canvas.addEventListener("mouseup", stopPos);
      canvas.addEventListener("mouseleave", stopPos);

      canvas.addEventListener("touchstart", startPos, { passive: false });
      canvas.addEventListener("touchmove", draw, { passive: false });
      canvas.addEventListener("touchend", stopPos);

      return () => {
        canvas.removeEventListener("mousedown", startPos);
        canvas.removeEventListener("mousemove", draw);
        canvas.removeEventListener("mouseup", stopPos);
        canvas.removeEventListener("mouseleave", stopPos);
        canvas.removeEventListener("touchstart", startPos);
        canvas.removeEventListener("touchmove", draw);
        canvas.removeEventListener("touchend", stopPos);
      };
    }
  }, [confirmDepositModal]);

  const clearAdminSignature = () => {
    if (adminSigCanvasRef.current) {
      const canvas = adminSigCanvasRef.current;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasAdminSignature(false);
    }
  };

  const fetchOrder = useCallback(async () => {
    try {
      const res = await AxiosConfig.get(`/bookings/${id}`);
      setOrder(res.data);
    } catch {
      showToast?.("Không tải được chi tiết đơn", "error");
    }
  }, [id, showToast]);

  const fetchBookingDetail = useCallback(async (bookingId) => {
    try {
      const res = await AxiosConfig.get(`/booking-details/booking/${bookingId}`);
      setBookingDetails(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Lỗi tải chi tiết booking-details:", err);
      setBookingDetails([]);
    }
  }, []);

  const fetchContract = useCallback(async (bookingId) => {
    try {
      const res = await AxiosConfig.get("/contracts");
      const list = Array.isArray(res.data) ? res.data : [];
      const found = list.find(
        (c) => c.bookingId === Number(bookingId) || c.bookingId === bookingId
      );
      setContract(found || null);
    } catch (err) {
      console.error("Lỗi tải hợp đồng:", err);
      setContract(null);
    }
  }, []);

  const fetchPayments = useCallback(async (bookingId) => {
    if (!bookingId) return;
    try {
      const res = await AxiosConfig.get(`/payments/booking/${bookingId}`);
      setPayments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Lỗi tải thanh toán:", err);
      setPayments([]);
    }
  }, []);

  const fetchDailyReports = useCallback(async (bookingId) => {
    if (!bookingId) {
      setDailyReports([]);
      return;
    }
    try {
      setLoadingReports(true);
      const res = await AxiosConfig.get(`/daily-reports/booking/${bookingId}`);
      setDailyReports(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Lỗi tải báo cáo ngày:", err);
      setDailyReports([]);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  const fetchSalaryHistories = useCallback(async (bookingId) => {
    if (!bookingId) return;
    try {
      const res = await AxiosConfig.get("/salary-histories");
      const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
      const filtered = list.filter(
        (s) => Number(s.bookingId || s.booking?.id) === Number(bookingId)
      );
      setSalaryHistories(filtered);
    } catch {
      setSalaryHistories([]);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      setLoading(true);
      try {
        const [orderRes, supRes, workerRes, allBRes] = await Promise.all([
          AxiosConfig.get(`/bookings/${id}`),
          AxiosConfig.get("/staff?role=ROLE_SURVEYOR").catch(() => ({ data: [] })),
          AxiosConfig.get("/staff?role=ROLE_TECHNICIAN").catch(() => ({ data: [] })),
          AxiosConfig.get("/bookings").catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        setOrder(orderRes.data);

        const rawSupList = supRes.data?.content || supRes.data?.data || supRes.data || [];
        const rawWorkerList = workerRes.data?.content || workerRes.data?.data || workerRes.data || [];
        const rawAllB = allBRes.data?.content || allBRes.data?.data || allBRes.data || [];

        const availableWorkers = (Array.isArray(rawWorkerList) ? rawWorkerList : []).filter(
          (s) => s.available !== false && hasRole(s, ROLES.TECHNICIAN)
        );
        const availableSupervisors = (Array.isArray(rawSupList) ? rawSupList : []).filter(
          (s) => s.available !== false && hasRole(s, ROLES.SURVEYOR)
        );

        setSupervisors(availableSupervisors);
        setWorkers(availableWorkers);
        setAllBookings(Array.isArray(rawAllB) ? rawAllB : []);

        await Promise.all([
          fetchBookingDetail(id),
          fetchContract(id),
          fetchDailyReports(id),
          fetchPayments(id),
          fetchSalaryHistories(id),
        ]);
      } catch {
        if (isMounted) showToast?.("Không tải được chi tiết đơn", "error");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadInitialData();
    return () => {
      isMounted = false;
    };
  }, [
    id,
    fetchBookingDetail,
    fetchContract,
    fetchDailyReports,
    fetchPayments,
    fetchSalaryHistories,
    showToast,
  ]);

  // Compute Active Workloads per Staff
  const activeSupervisorJobs = useMemo(() => {
    const map = {};
    allBookings.forEach((b) => {
      if (
        b.supervisorId &&
        !["COMPLETED", "CANCELLED", "FULLY_PAID", "PAID_TO_STAFF"].includes(b.status)
      ) {
        const sId = String(b.supervisorId);
        map[sId] = (map[sId] || 0) + 1;
      }
    });
    return map;
  }, [allBookings]);

  const activeWorkerJobs = useMemo(() => {
    const map = {};
    allBookings.forEach((b) => {
      const wId = b.technicianId || b.preferredTechnicianId;
      if (
        wId &&
        !["COMPLETED", "CANCELLED", "FULLY_PAID", "PAID_TO_STAFF"].includes(b.status)
      ) {
        const key = String(wId);
        map[key] = (map[key] || 0) + 1;
      }
    });
    return map;
  }, [allBookings]);

  // Extract District
  const projectDistrict = useMemo(() => {
    if (!order?.address) return "";
    const parsed = parseHanoiAddress(order.address);
    return parsed.district || "";
  }, [order?.address]);

  // Phân công Giám sát
  const handleAssignSupervisor = async () => {
    if (!selectedId) {
      showToast?.("Vui lòng chọn giám sát viên", "error");
      return;
    }
    try {
      await AxiosConfig.post(`/bookings/${id}/assign-supervisor`, {
        supervisorId: Number(selectedId),
      });
      showToast?.("Đã phân công Giám sát đi khảo sát!", "success");
      setAssignModal(null);
      fetchOrder();
    } catch (err) {
      showToast?.(err.response?.data?.message || "Lỗi phân công giám sát", "error");
    }
  };

  // Phân công Đội thợ
  const handleAssignWorker = async () => {
    const targetWorkerId =
      selectedId || order?.preferredTechnicianId || order?.preferredTechnician?.id;

    if (!targetWorkerId) {
      showToast?.("Vui lòng chọn đội thợ thi công", "error");
      return;
    }
    try {
      await AxiosConfig.post(`/bookings/${id}/assign-team`, {
        technicianId: Number(targetWorkerId),
      });
      showToast?.(
        contract?.customerSigned
          ? "Đã bàn giao đơn cho Đội thợ!"
          : "Đã gán đội thợ thành công!",
        "success"
      );
      setAssignModal(null);
      fetchOrder();
    } catch (err) {
      showToast?.(err.response?.data?.message || "Lỗi giao đơn cho đội thợ", "error");
    }
  };

  const handleAssign = async () => {
    if (assignModal === "supervisor") {
      await handleAssignSupervisor();
    } else {
      await handleAssignWorker();
    }
  };

  // Phân công Đội thợ cho từng Hạng mục Dịch vụ (Quan hệ N - N)
  const handleAssignWorkerToService = async () => {
    if (!assignServiceModal?.serviceItemId || !selectedServiceWorkerId) {
      showToast?.("Vui lòng chọn đội thợ cho dịch vụ", "error");
      return;
    }
    try {
      await AxiosConfig.post(
        `/bookings/${id}/services/${assignServiceModal.serviceItemId}/assign-technician`,
        {
          technicianId: Number(selectedServiceWorkerId),
        }
      );
      showToast?.(
        `Đã phân công đội thợ cho dịch vụ "${assignServiceModal.serviceName}"!`,
        "success"
      );
      setAssignServiceModal(null);
      setSelectedServiceWorkerId("");
      fetchOrder();
    } catch (err) {
      showToast?.(
        err.response?.data?.message || "Lỗi phân công thợ cho dịch vụ",
        "error"
      );
    }
  };

  // Báo giá & Ký hợp đồng Bên B (Pre-sign)
  const handleSendQuote = async (adminSignature, serviceItems = null) => {
    if (!quoteTotal || Number(quoteTotal) <= 0) {
      showToast?.("Vui lòng nhập tổng báo giá hợp lệ", "error");
      return;
    }
    try {
      const payload = {
        totalAmount: Number(quoteTotal),
        estimatedDays: Number(quoteEstimatedDays) || 3,
        warrantyYears: Number(quoteWarrantyYears) || 2,
      };
      if (quoteDeposit) payload.depositAmount = Number(quoteDeposit);
      if (adminSignature) payload.adminSignature = adminSignature;
      if (serviceItems && serviceItems.length > 0) {
        payload.serviceItems = serviceItems.map((item) => ({
          id: item.id,
          price: Number(item.price) || 0,
          estimatedArea: item.estimatedArea ? Number(item.estimatedArea) : null,
          note: item.note || "",
        }));
      }

      await AxiosConfig.post(`/bookings/${id}/send-quote`, payload);
      showToast?.("Đã gửi báo giá và ký duyệt hợp đồng điện tử thành công!", "success");
      setQuoteModalOpen(false);
      fetchOrder();
      fetchContract(id);
    } catch (err) {
      showToast?.(err.response?.data?.message || "Lỗi gửi báo giá", "error");
    }
  };

  // Xác nhận cọc và Admin ký HĐ
  const handleConfirmDeposit = async () => {
    let signature = null;
    if (adminSigCanvasRef.current && hasAdminSignature) {
      try {
        signature = adminSigCanvasRef.current.toDataURL("image/png");
      } catch {
        // ignore
      }
    }

    if (!signature && contract?.adminSignatureImg) {
      signature = contract.adminSignatureImg;
    }

    if (!signature && !hasAdminSignature) {
      showToast?.("Vui lòng ký tên xác nhận trước khi gửi!", "error");
      return;
    }

    try {
      const res = await AxiosConfig.post(`/bookings/${id}/confirm-deposit`, {
        adminSignature: signature,
      });
      showToast?.(
        res.data?.message || "Đã xác nhận tiền cọc & ký duyệt hợp đồng thành công!",
        "success"
      );
      setConfirmDepositModal(false);
      fetchOrder();
      fetchContract(id);
    } catch (err) {
      showToast?.(err.response?.data?.message || "Lỗi xác nhận tiền cọc", "error");
    }
  };

  const status = order?.status;
  const isDepositPaid = order?.paymentStatus === "DEPOSIT_PAID" || order?.depositPaid;
  const isFullyPaid = Boolean(
    order?.paymentStatus === "FULLY_PAID" ||
      order?.finalPaid ||
      order?.status === "PAID_TO_STAFF" ||
      order?.status === "COMPLETED"
  );
  const isContractSignedByBoth = Boolean(contract?.adminSigned && contract?.customerSigned);

  // Phân quyền
  const canChangeSupervisor = ["PENDING", "SURVEY_ASSIGNED", "ACCEPTED", "SURVEYING"].includes(
    status
  );
  const isWorkStartedOrCompleted = [
    "PROCESSING",
    "WORKER_COMPLETED",
    "WAITING_FINAL_PAYMENT",
    "COMPLETED",
    "PAID_TO_STAFF",
  ].includes(status);
  const canAssignWorker = Boolean(
    isContractSignedByBoth &&
      (order?.depositPaid ||
        order?.paymentStatus === "DEPOSIT_PAID" ||
        ["DEPOSIT_CONFIRMED", "ASSIGNED"].includes(status)) &&
      !isWorkStartedOrCompleted
  );

  const orderServiceName = order?.serviceName || order?.service?.name || "";
  const surveyDetail =
    (bookingDetails && bookingDetails.length > 0 ? bookingDetails[0] : null) ||
    order?.latestDetail ||
    (order?.bookingDetails && order.bookingDetails[0]) ||
    null;

  const surveyImages = useMemo(() => {
    if (!surveyDetail?.surveyImages) return [];
    return parseImageUrls(surveyDetail.surveyImages);
  }, [surveyDetail?.surveyImages]);

  const orderSurveyMaterials = useMemo(() => {
    try {
      if (order?.surveyMaterialsJson) return JSON.parse(order.surveyMaterialsJson);
      if (surveyDetail?.surveyMaterialsJson) return JSON.parse(surveyDetail.surveyMaterialsJson);
    } catch {
      return [];
    }
    return [];
  }, [order?.surveyMaterialsJson, surveyDetail?.surveyMaterialsJson]);

  const totalSurveyArea = useMemo(() => {
    const fromItems = (order?.bookingServices || [])
      .filter((s) => !s.cancelled && s.actualArea)
      .reduce((sum, s) => sum + Number(s.actualArea), 0);
    if (fromItems > 0) return fromItems;
    if (surveyDetail?.actualArea) return Number(surveyDetail.actualArea);
    return (order?.bookingServices || [])
      .filter((s) => !s.cancelled && s.estimatedArea)
      .reduce((sum, s) => sum + Number(s.estimatedArea), 0);
  }, [order?.bookingServices, surveyDetail?.actualArea]);

  // Thợ đủ điều kiện
  const eligibleWorkers = useMemo(() => {
    return workers.filter((w) => {
      const isAvailable = w.available === true || w.available !== false;
      if (!isAvailable) return false;
      if (orderServiceName) {
        const specs = w.specialty ? w.specialty.toLowerCase() : "";
        const cleanSrv = orderServiceName.toLowerCase().trim();
        if (!specs.includes(cleanSrv) && !cleanSrv.includes(specs)) return false;
      }
      return true;
    });
  }, [workers, orderServiceName]);

  const districtWorkers = useMemo(() => {
    if (!projectDistrict) return eligibleWorkers;
    const cleanDistrict = projectDistrict
      .replace("Quận ", "")
      .replace("Huyện ", "")
      .replace("Thị xã ", "")
      .toLowerCase();
    return eligibleWorkers.filter((w) => w.serviceArea?.toLowerCase().includes(cleanDistrict));
  }, [eligibleWorkers, projectDistrict]);

  const idleWorkers = useMemo(() => {
    return eligibleWorkers.filter((w) => {
      const wId = String(w.userId || w.id);
      return (activeWorkerJobs[wId] || 0) === 0;
    });
  }, [eligibleWorkers, activeWorkerJobs]);

  const displayWorkers = useMemo(() => {
    let list = eligibleWorkers;
    if (workerModalTab === "district") list = districtWorkers;
    else if (workerModalTab === "idle") list = idleWorkers;

    return [...list].sort((a, b) => {
      const aId = String(a.userId || a.id);
      const bId = String(b.userId || b.id);
      const cleanDistrict = projectDistrict
        ? projectDistrict.replace("Quận ", "").replace("Huyện ", "").toLowerCase()
        : "";
      const aDistrictMatch = cleanDistrict && a.serviceArea?.toLowerCase().includes(cleanDistrict);
      const bDistrictMatch = cleanDistrict && b.serviceArea?.toLowerCase().includes(cleanDistrict);
      if (aDistrictMatch && !bDistrictMatch) return -1;
      if (!aDistrictMatch && bDistrictMatch) return 1;
      return (activeWorkerJobs[aId] || 0) - (activeWorkerJobs[bId] || 0);
    });
  }, [eligibleWorkers, districtWorkers, idleWorkers, workerModalTab, projectDistrict, activeWorkerJobs]);

  // Giám sát đủ điều kiện
  const eligibleSupervisors = useMemo(() => {
    return supervisors.filter(
      (s) => (s.available === true || s.available !== false) && hasRole(s, ROLES.SURVEYOR)
    );
  }, [supervisors]);

  const districtSupervisors = useMemo(() => {
    if (!projectDistrict) return eligibleSupervisors;
    const cleanDistrict = projectDistrict
      .replace("Quận ", "")
      .replace("Huyện ", "")
      .replace("Thị xã ", "")
      .toLowerCase();
    return eligibleSupervisors.filter((s) => s.serviceArea?.toLowerCase().includes(cleanDistrict));
  }, [eligibleSupervisors, projectDistrict]);

  const idleSupervisors = useMemo(() => {
    return eligibleSupervisors.filter((s) => {
      const sId = String(s.userId || s.id);
      return (activeSupervisorJobs[sId] || 0) === 0;
    });
  }, [eligibleSupervisors, activeSupervisorJobs]);

  const displaySupervisors = useMemo(() => {
    let list = eligibleSupervisors;
    if (supervisorModalTab === "district") list = districtSupervisors;
    else if (supervisorModalTab === "idle") list = idleSupervisors;

    return [...list].sort((a, b) => {
      const aId = String(a.userId || a.id);
      const bId = String(b.userId || b.id);
      const cleanDistrict = projectDistrict
        ? projectDistrict.replace("Quận ", "").replace("Huyện ", "").toLowerCase()
        : "";
      const aDistrictMatch = cleanDistrict && a.serviceArea?.toLowerCase().includes(cleanDistrict);
      const bDistrictMatch = cleanDistrict && b.serviceArea?.toLowerCase().includes(cleanDistrict);
      if (aDistrictMatch && !bDistrictMatch) return -1;
      if (!aDistrictMatch && bDistrictMatch) return 1;
      return (activeSupervisorJobs[aId] || 0) - (activeSupervisorJobs[bId] || 0);
    });
  }, [eligibleSupervisors, districtSupervisors, idleSupervisors, supervisorModalTab, projectDistrict, activeSupervisorJobs]);

  // Tính tổng tiền vật tư sơn khảo sát thực tế (từ danh mục Bảng 2)
  const effectiveBaseMaterialCost = useMemo(() => {
    const cancelledServiceIds = new Set(
      (order?.bookingServices || []).filter((s) => Boolean(s?.cancelled)).map((s) => String(s.id))
    );
    if (orderSurveyMaterials && orderSurveyMaterials.length > 0) {
      return orderSurveyMaterials.reduce((sum, m) => {
        if (m.bookingServiceId && cancelledServiceIds.has(String(m.bookingServiceId))) {
          return sum;
        }
        const qty = Number(m.quantity || 1);
        const uPrice = Number(m.unitPrice || 0);
        const total = m.totalPrice !== undefined && m.totalPrice !== null ? Number(m.totalPrice) : qty * uPrice;
        return sum + total;
      }, 0);
    }
    return Number(
      order?.baseMaterialCost ||
      surveyDetail?.baseMaterialCost ||
      0
    );
  }, [orderSurveyMaterials, order?.baseMaterialCost, surveyDetail?.baseMaterialCost, order?.bookingServices]);

  // Thù lao & Tài chính (Chuẩn hóa tính toán, loại trừ 100% các gói cancelled, tích hợp báo cáo khảo sát)
  const financials = useMemo(() => {
    if (!order) return calculateFinancials(order, dailyReports);
    const augmentedOrder = {
      ...order,
      latestDetail: surveyDetail,
      surveyMaterialsJson: order.surveyMaterialsJson || surveyDetail?.surveyMaterialsJson,
      surveyMaterials: orderSurveyMaterials,
      baseMaterialCost: effectiveBaseMaterialCost,
    };
    return calculateFinancials(augmentedOrder, dailyReports);
  }, [order, surveyDetail, orderSurveyMaterials, effectiveBaseMaterialCost, dailyReports]);

  const totalAmt = financials.total;
  const depositAmt = financials.deposit;
  const remainingAmt = financials.remaining;
  const materialReimbursement = financials.materialCostTotal;
  const supervisorFee = financials.supervisorPayout + materialReimbursement;
  const workerFee = financials.workerPayout;

  const supervisorSalary = salaryHistories.find(
    (s) => hasRole({ role: s.roleInBooking || s.role }, ROLES.SURVEYOR)
  );
  const isSupervisorPaid = supervisorSalary?.paymentStatus === "PAID";

  const workerSalary = salaryHistories.find(
    (s) => hasRole({ role: s.roleInBooking || s.role }, ROLES.TECHNICIAN)
  );
  const isWorkerPaid = workerSalary?.paymentStatus === "PAID";

  const handleConfirmStaffPayout = async () => {
    if (!payoutModalData) return;
    try {
      setSubmittingPayout(true);
      const res = await AxiosConfig.post(
        `/payments/staff-payout?bookingId=${payoutModalData.orderId}&staffId=${payoutModalData.staffId}&role=${payoutModalData.role}`
      );
      showToast?.(
        res.data?.message || `Đã thanh toán thù lao thành công cho ${payoutModalData.staffName}`,
        "success"
      );
      setPayoutModalData(null);
      await fetchOrder();
      await fetchSalaryHistories(id);
    } catch (err) {
      showToast?.(err.response?.data?.message || "Lỗi khi xác nhận trả thù lao", "error");
    } finally {
      setSubmittingPayout(false);
    }
  };

  const negInfo = parseNegotiationInfo(order?.description);

  if (loading) return <LoadingSpinner />;
  if (!order) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200 max-w-lg mx-auto mt-10">
        <p className="text-slate-500 font-semibold text-xs">Không tìm thấy yêu cầu này.</p>
        <button
          onClick={() => navigate("/admin/bookings")}
          className="mt-4 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg text-xs"
        >
          Quay lại danh sách
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 w-full">
      {/* 1. Header Tóm Tắt Gọn Gàng (Sticky Top Bar - Thông tin định danh 1 lần duy nhất) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-4 shadow-xs sticky top-0 z-20 backdrop-blur-md bg-white/95 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <button
              type="button"
              onClick={() => navigate("/admin/bookings")}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="font-mono font-bold text-xs bg-blue-600 text-white px-2 py-0.5 rounded">
              #{order.id}
            </span>
            <h2 className="text-sm sm:text-base font-bold text-slate-800 truncate">
              {order.serviceName || order.service?.name || "Yêu cầu dịch vụ sơn"}
            </h2>
            <StatusBadge status={status} />
            {financials.isFinalPaid ? (
              <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-emerald-600" />
                <span>Đã tất toán 100%</span>
              </span>
            ) : financials.isDepositPaid ? (
              <span className="text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-blue-600" />
                <span>Đã cọc 30%</span>
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {contract && (
              <>
                <button
                  type="button"
                  onClick={() => setContractModalOpen(true)}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs transition flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span className="hidden sm:inline">Xem Hợp đồng</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportContractPDF(contract, order);
                    showToast?.("Đã tải xuống file PDF hợp đồng!", "success");
                  }}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition flex items-center gap-1 cursor-pointer"
                  title="Tải PDF"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Xuất PDF</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Khối định danh: Tên + SĐT Khách hàng, Địa chỉ (kèm nút Maps), Ngày hẹn - KHÔNG lặp lại ở bên dưới */}
        {/* Khối định danh: Tên + SĐT Khách hàng, Địa chỉ (kèm nút Maps), Ngày hẹn, Tổng giá trị HĐ */}
        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 min-w-0">
            <User className="w-4 h-4 text-blue-500 shrink-0" />
            <span className="text-slate-400 shrink-0">Khách:</span>
            <strong className="text-slate-900 font-bold truncate">{order.customerName || "Khách hàng"}</strong>
            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className="text-blue-600 hover:text-blue-800 font-mono font-semibold flex items-center gap-1 ml-auto shrink-0 bg-blue-50 px-2 py-0.5 rounded"
                title={`Gọi ${order.customerPhone}`}
              >
                <Phone className="w-3 h-3" />
                <span>{order.customerPhone}</span>
              </a>
            )}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="text-slate-400 shrink-0">Địa chỉ:</span>
            <span className="text-slate-800 font-medium truncate" title={order.address}>
              {order.address || "Chưa có địa chỉ"}
            </span>
            {order.address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 hover:bg-blue-50 text-blue-600 font-medium rounded text-[10.5px] transition shrink-0 ml-auto"
                title="Mở Google Maps"
              >
                <span>Bản đồ</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-slate-400 shrink-0">Hẹn KS:</span>
            <strong className="text-slate-900 font-bold truncate">
              {order.appointmentDate ? formatDate(order.appointmentDate) : "Chưa hẹn"}
              {order.appointmentTime ? ` • ${order.appointmentTime.slice(0, 5)}` : ""}
            </strong>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <ReceiptText className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-slate-400 shrink-0">Tổng HĐ:</span>
            <strong className="font-mono text-sm font-bold text-[#1E3A8A] truncate">
              {formatMoney(financials.total)}
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Banner Thương lượng nếu khách có đề xuất giá */}
      {negInfo.hasNegotiation && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
          <div className="space-y-0.5">
            <span className="font-bold text-amber-900 block">
              Khách hàng đề xuất thương lượng giá: {negInfo.proposedPrice || "Cần điều chỉnh"}
            </span>
            {negInfo.message && (
              <span className="text-amber-800 italic block">"{negInfo.message}"</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setQuoteModalOpen(true)}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition shrink-0 cursor-pointer"
          >
            Cập nhật lại báo giá
          </button>
        </div>
      )}

      {/* 3. Tiến trình công trình (OrderTimeline) */}
      <OrderTimeline status={status} />

      {/* 4. Tab Navigation Điều Hướng Gọn Gàng (Scannable in 3s) */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: "labor_material", label: "1. Hạng mục & Vật tư sơn", icon: Paintbrush },
            { id: "survey_images", label: `2. Khảo sát & Ảnh hiện trường (${surveyImages.length})`, icon: ShieldCheck },
            { id: "daily_reports", label: `3. Nhật ký thi công (${dailyReports.length})`, icon: Clock },
            { id: "contract_finance", label: "4. Hợp đồng & Quyết toán", icon: ReceiptText },
          ].map((tab) => {
            const isActive = activeDetailTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDetailTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#1E3A8A] text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-amber-300" : "text-slate-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Bố Cục 2 Cột: Nghiệp vụ & Khảo sát (60%) | Điều khiển & Tài chính (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* CỘT TRÁI (60% - lg:col-span-7): NỘI DUNG TỪNG TAB */}
        <div className="lg:col-span-7 space-y-6">
          {/* TAB 1: HẠNG MỤC DỊCH VỤ NHÂN CÔNG & VẬT TƯ SƠN */}
          {activeDetailTab === "labor_material" && (
            <>
              {/* 4.1 Bảng Hạng Mục Dịch Vụ & Giá Thương Lượng */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Paintbrush className="w-4 h-4 text-[#1E3A8A]" />
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      Bảng 1: Chi Phí Nhân Công Thi Công (Dịch Vụ)
                    </h3>
                  </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {(order.bookingServices || []).filter((s) => !s.cancelled).length} gói áp dụng
                {(order.bookingServices || []).some((s) => s.cancelled) && (
                  <span className="text-rose-600 ml-1">
                    ({(order.bookingServices || []).filter((s) => s.cancelled).length} đã hủy)
                  </span>
                )}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Tên dịch vụ</th>
                    <th className="py-2.5 px-3">Khối lượng thực tế</th>
                    <th className="py-2.5 px-3 text-right">Đơn giá / Sau thương lượng</th>
                    <th className="py-2.5 px-3">Đội thợ phụ trách</th>
                    <th className="py-2.5 px-3 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {((order.bookingServices && order.bookingServices.length > 0
                    ? order.bookingServices
                    : [
                        {
                          id: 1,
                          serviceName: order.serviceName || "Dịch vụ sơn chính",
                          price: financials.total,
                          actualArea: totalSurveyArea || order.estimatedArea,
                        },
                      ]
                  ).slice().sort((a, b) => {
                    if (Boolean(a.cancelled) === Boolean(b.cancelled)) return 0;
                    return a.cancelled ? 1 : -1;
                  })).map((item, idx) => {
                    const priceInfo = getItemPriceInfo(item, order);
                    const isCancelled = priceInfo.isCancelled;
                    const hasTech = Boolean(item.technicianName);

                    return (
                      <tr
                        key={item.id || idx}
                        className={isCancelled ? "bg-slate-50/60 text-slate-400 opacity-60" : "hover:bg-slate-50/60"}
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <span className={`font-bold block ${isCancelled ? "line-through text-slate-400" : "text-slate-900"}`}>
                            {item.serviceName}
                          </span>
                          {item.note && (
                            <span className="text-[10.5px] text-slate-500 italic block mt-0.5">
                              {item.note}
                            </span>
                          )}
                          {item.serviceCode && (
                            <span className="text-[10px] font-mono text-slate-400">
                              #{item.serviceCode}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {item.actualArea ? (
                            <span className="inline-flex items-center gap-1 font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {item.actualArea} m²
                            </span>
                          ) : item.estimatedArea ? (
                            <span className="text-slate-500">~{item.estimatedArea} m² (tạm)</span>
                          ) : (
                            <span className="text-slate-400 italic">Chưa đo</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {isCancelled ? (
                            <span className="text-slate-400 line-through font-bold">0 đ</span>
                          ) : priceInfo.isNegotiated ? (
                            <div className="space-y-0.5">
                              <span className="font-bold text-slate-900 text-xs sm:text-sm block">
                                {formatMoney(priceInfo.finalPrice)}
                              </span>
                              <span className="line-through text-slate-400 text-[10.5px] block">
                                {formatMoney(priceInfo.originalPrice)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-bold text-slate-900 text-xs sm:text-sm">
                              {priceInfo.finalPrice > 0 ? formatMoney(priceInfo.finalPrice) : "—"}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {isCancelled ? (
                            <span className="text-slate-400 text-[11px] italic">Gói đã hủy</span>
                          ) : hasTech ? (
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center">
                                {item.technicianName.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-bold text-slate-800 text-xs truncate max-w-[90px]">
                                @{item.technicianName}
                              </span>
                              {canAssignWorker && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedServiceWorkerId(item.technicianId ? String(item.technicianId) : "");
                                    setAssignServiceModal({
                                      serviceItemId: item.id,
                                      serviceName: item.serviceName,
                                    });
                                  }}
                                  className="text-[10px] text-blue-600 hover:underline cursor-pointer ml-1"
                                >
                                  Đổi
                                </button>
                              )}
                            </div>
                          ) : canAssignWorker ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedServiceWorkerId("");
                                setAssignServiceModal({
                                  serviceItemId: item.id,
                                  serviceName: item.serviceName,
                                });
                              }}
                              className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded text-[11px] font-semibold cursor-pointer transition"
                            >
                              + Gán thợ
                            </button>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Chờ cọc/gán</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {isCancelled ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                              Đã hủy
                            </span>
                          ) : item.technicianCompleted ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Đã xong
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              Áp dụng
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900 text-xs">
                  <tr>
                    <td colSpan={2} className="py-2.5 px-3 text-slate-600">
                      Cộng tiền nhân công thi công:
                    </td>
                    <td className="py-2.5 px-3 text-blue-700 font-mono">
                      {totalSurveyArea > 0 ? `${totalSurveyArea} m²` : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#1E3A8A] text-sm">
                      {formatMoney(financials.netLaborPool)}
                    </td>
                    <td colSpan={2} className="py-2.5 px-3 text-right text-[11px] text-slate-500 font-normal">
                      * Đã loại trừ 100% gói đã hủy
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* 4.1.2 BẢNG 2: DANH MỤC VẬT TƯ SƠN & MÀU SƠN THEO KHẢO SÁT THỰC TẾ */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Bảng 2: Danh Mục Vật Tư Sơn &amp; Màu Sơn (Theo Khảo Sát Thực Tế)
                </h3>
              </div>
              <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                {orderSurveyMaterials.length} sản phẩm
              </span>
            </div>

            {orderSurveyMaterials.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-amber-50/70 text-amber-950 font-bold border-b border-amber-200 text-[11px]">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Hãng sơn &amp; Tên sản phẩm</th>
                      <th className="py-2.5 px-3">Mã màu &amp; Ô màu</th>
                      <th className="py-2.5 px-3 text-center">ĐVT</th>
                      <th className="py-2.5 px-3 text-right">Đơn giá</th>
                      <th className="py-2.5 px-3 text-center">Số lượng</th>
                      <th className="py-2.5 px-3 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {orderSurveyMaterials.map((m, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition">
                        <td className="py-2.5 px-3 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900 block">{m.productName}</span>
                          <span className="text-[10.5px] font-semibold text-slate-500">Hãng: {m.brandName}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            {m.hexCode && (
                              <span
                                className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs shrink-0"
                                style={{ backgroundColor: m.hexCode }}
                              />
                            )}
                            <div>
                              <span className="font-bold text-slate-900 block font-mono">{m.colorCode || "Tiêu chuẩn"}</span>
                              <span className="text-[10px] text-slate-500">{m.colorName || "Theo bảng màu"}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600">{m.unit}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">{formatMoney(m.unitPrice)}</td>
                        <td className="py-2.5 px-3 text-center font-bold font-mono text-slate-900">{m.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">{formatMoney(m.totalPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-amber-50/50 border-t border-amber-200 font-bold text-xs">
                    <tr>
                      <td colSpan={6} className="py-2.5 px-3 text-right text-slate-700">
                        Cộng tiền vật tư sơn cam kết:
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-800 text-sm">
                        {formatMoney(financials.baseMaterialCost)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                Chưa có danh mục vật tư sơn nào được lập cho công trình này.
              </div>
            )}
          </div>
            </>
          )}

          {/* TAB 2: BÁO CÁO KHẢO SÁT & ẢNH HIỆN TRƯỜNG */}
          {activeDetailTab === "survey_images" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Báo Cáo Khảo Sát Kỹ Thuật Hiện Trường
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">Giám sát:</span>
                  <strong className="text-slate-900">@{order.supervisorName || "Chưa phân công"}</strong>
                  {canChangeSupervisor && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(order.supervisorId ? String(order.supervisorId) : "");
                        setSupervisorModalTab("all");
                        setAssignModal("supervisor");
                      }}
                      className="text-blue-600 hover:underline font-semibold cursor-pointer"
                    >
                      ({order.supervisorId ? "Đổi GS" : "+ Gán"})
                    </button>
                  )}
                </div>
              </div>

              {/* Nội dung kết quả khảo sát */}
              {surveyDetail ? (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                      <span className="font-bold text-slate-700 uppercase tracking-wide block">
                        1. Hiện trạng màng sơn &amp; Đo đạc:
                      </span>
                      <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {surveyDetail.surveyNote || "Chưa có ghi chép hiện trạng."}
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                      <span className="font-bold text-slate-700 uppercase tracking-wide block">
                        2. Chủng loại vật tư &amp; Định mức:
                      </span>
                      <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {surveyDetail.materialNote || "Chưa có ghi chép vật tư."}
                      </p>
                    </div>
                  </div>

                  {surveyDetail.materialShortage && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Ghi chú vật tư phát sinh / thiếu hụt: </strong>
                        <span>{surveyDetail.materialShortage}</span>
                      </div>
                    </div>
                  )}

                  {/* Thumbnail Grid Ảnh Khảo Sát Gọn Gàng (Click mở Lightbox Modal) */}
                  {surveyImages.length > 0 && (
                    <div className="pt-2">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5 text-slate-500" />
                          <span>Ảnh chụp hiện trường ({surveyImages.length} ảnh):</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {surveyImages.map((url, idx) => (
                          <div
                            key={idx}
                            onClick={() => setPreviewImage(url)}
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-slate-200 cursor-pointer hover:border-blue-500 transition group relative shadow-2xs"
                          >
                            <img
                              src={url}
                              alt={`survey-${idx}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                              <Maximize2 className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  {order.supervisorId
                    ? "Giám sát viên đang thực hiện khảo sát hiện trường, chưa nộp báo cáo."
                    : "Chưa phân công Giám sát viên đi khảo sát hiện trường."}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: NHẬT KÝ THI CÔNG HÀNG NGÀY */}
          {activeDetailTab === "daily_reports" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Nhật Ký Thi Công Hàng Ngày ({dailyReports.length} ngày)
                  </h3>
                </div>
                {materialReimbursement > 0 && (
                  <span className="text-[11px] font-normal text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Phát sinh VT: +{formatMoney(materialReimbursement)}
                  </span>
                )}
              </div>

              {dailyReports.length === 0 ? (
                <div className="p-6 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                  Chưa có báo cáo nhật ký thi công nào từ đội thợ.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {dailyReports.map((r, i) => (
                    <div
                      key={r.id || i}
                      className="p-3.5 bg-slate-50/70 hover:bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">
                            Ngày {formatDate(r.reportDate || r.createdAt)}
                          </span>
                          {r.technicianName && (
                            <span className="text-slate-500 font-medium">@{r.technicianName}</span>
                          )}
                        </div>
                        {Number(r.materialCost) > 0 && (
                          <span className="text-amber-700 font-mono font-bold text-[11px] shrink-0">
                            +{formatMoney(r.materialCost)}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 leading-relaxed">{r.workDescription}</p>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setReportsModalOpen(true)}
                    className="w-full py-2 text-center text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer border border-blue-200 rounded-xl hover:bg-blue-50 transition"
                  >
                    Mở modal xem ảnh tiến độ và chi tiết toàn bộ báo cáo →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: HỢP ĐỒNG ĐIỆN TỬ & CHI TIẾT TÀI CHÍNH */}
          {activeDetailTab === "contract_finance" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ReceiptText className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Hồ Sơ Hợp Đồng Điện Tử &amp; Quyết Toán
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {contract?.contractCode || `HD-${order.id}`}
                </span>
              </div>

              {contract ? (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Trạng thái ký duyệt:</span>
                      <strong className="text-slate-800 block mt-0.5">
                        {contract.customerSigned ? "✓ Khách hàng đã ký" : "Chờ khách ký"} • {contract.adminSigned ? "✓ Admin đã ký" : "Chờ Admin ký"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Thời gian bảo hành:</span>
                      <strong className="text-emerald-700 block mt-0.5">
                        {order.warrantyYears || 2} năm chính hãng
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setContractModalOpen(true)}
                      className="px-3 py-1.5 bg-[#1E3A8A] text-white font-bold rounded-lg text-xs hover:bg-blue-950 transition cursor-pointer"
                    >
                      Xem toàn văn hợp đồng
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportContractPDF(contract, order);
                        showToast?.("Đã tải xuống file PDF hợp đồng!", "success");
                      }}
                      className="px-3 py-1.5 bg-slate-200 text-slate-800 font-bold rounded-lg text-xs hover:bg-slate-300 transition cursor-pointer"
                    >
                      Xuất bản in PDF
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                  Chưa khởi tạo hợp đồng điện tử cho đơn hàng này.
                </div>
              )}
            </div>
          )}
        </div>

        {/* CỘT PHẢI (40% - lg:col-span-5): ĐIỀU KHIỂN HÀNH ĐỘNG & TÀI CHÍNH */}
        <div className="lg:col-span-5 space-y-6">
          {/* 4.3 Card Hành Động Ngữ Cảnh (Contextual Action Box) */}
          <div className="bg-white rounded-2xl border-2 border-blue-500/30 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Hành Động Cần Xử Lý
                </h3>
              </div>
              <StatusBadge status={status} />
            </div>

            {/* Nội dung hành động tùy biến theo trạng thái hiện tại */}
            {["PENDING", "SURVEY_REJECTED"].includes(status) && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-blue-50 rounded-xl text-blue-900 leading-relaxed">
                  Đơn hàng mới được tạo. Vui lòng phân công Giám sát viên đi khảo sát hiện trường tại khu vực{" "}
                  <strong>{projectDistrict || "Hà Nội"}</strong>.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId("");
                    setSupervisorModalTab("all");
                    setAssignModal("supervisor");
                  }}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>+ Phân công Giám Sát Viên Khảo Sát</span>
                </button>
              </div>
            )}

            {["SURVEY_ASSIGNED", "SURVEYING"].includes(status) && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-blue-50 rounded-xl text-blue-900 leading-relaxed space-y-1">
                  <div>
                    Giám sát <strong>@{order.supervisorName}</strong> đang thực hiện khảo sát đo đạc hiện trường.
                  </div>
                  <div className="text-[11px] text-blue-700">
                    Lịch hẹn: {order.appointmentDate ? formatDate(order.appointmentDate) : "Hôm nay"}
                  </div>
                </div>
                {canChangeSupervisor && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(order.supervisorId ? String(order.supervisorId) : "");
                      setSupervisorModalTab("all");
                      setAssignModal("supervisor");
                    }}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    Đổi Giám Sát Viên khác
                  </button>
                )}
              </div>
            )}

            {status === "WAITING_ADMIN_QUOTE" && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-blue-950">
                    <Send className="w-4 h-4 text-blue-600" />
                    <span>Giám sát đã nộp kết quả khảo sát!</span>
                  </div>
                  {order.suggestedTotalPrice && Number(order.suggestedTotalPrice) > 0 && (
                    <div className="text-xs">
                      Dự toán Giám sát đề xuất:{" "}
                      <strong className="text-emerald-700 font-mono text-sm">
                        {formatMoney(order.suggestedTotalPrice)}
                      </strong>
                    </div>
                  )}
                  <p className="text-[11px] text-blue-800">
                    Bấm nút bên dưới để kiểm tra đơn giá các gói và ký phát hành Hợp đồng điện tử cho khách hàng.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (order.suggestedTotalPrice && Number(order.suggestedTotalPrice) > 0) {
                      setQuoteTotal(String(order.suggestedTotalPrice));
                      setQuoteDeposit(String(Math.round(Number(order.suggestedTotalPrice) * 0.3)));
                    }
                    setQuoteModalOpen(true);
                  }}
                  className="w-full py-2.5 bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Lập &amp; Gửi Báo Giá Cho Khách</span>
                </button>
              </div>
            )}

            {status === "WAITING_CUSTOMER_SIGNATURE" && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <PenTool className="w-4 h-4 text-amber-600" />
                    <span>Đã gửi báo giá &amp; hợp đồng. Đang chờ khách hàng ký duyệt!</span>
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <div>
                      Tổng giá trị hợp đồng:{" "}
                      <strong className="font-mono text-slate-900 text-sm">
                        {formatMoney(financials.total)}
                      </strong>
                    </div>
                    <div>
                      Tiền đặt cọc (30%):{" "}
                      <strong className="font-mono text-amber-700 text-sm">
                        {formatMoney(financials.deposit)}
                      </strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Khách hàng đang kiểm tra báo giá để ký điện tử hoặc gửi yêu cầu thương lượng. Admin có thể cập nhật lại báo giá bất kỳ lúc nào.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleOpenQuoteModal();
                    setQuoteModalOpen(true);
                  }}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>Chỉnh sửa / Cập nhật lại Báo giá</span>
                </button>
              </div>
            )}

            {["WAITING_DEPOSIT", "WAITING_CONTRACT_APPROVAL"].includes(status) && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5">
                    <PenTool className="w-4 h-4 text-amber-600" />
                    <span>
                      {financials.isDepositPaid
                        ? "Khách đã chuyển cọc 30%! Chờ Admin ký HĐ"
                        : "Chờ khách đóng tiền cọc 30%"}
                    </span>
                  </div>
                  <div className="text-xs">
                    Số tiền cọc quy định:{" "}
                    <strong className="font-mono text-slate-900 text-sm">
                      {formatMoney(financials.deposit)}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDepositModal(true)}
                  className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PenTool className="w-4 h-4" />
                  <span>{financials.isDepositPaid ? "Ký duyệt hợp đồng cọc" : "Xác nhận cọc & Ký HĐ"}</span>
                </button>
              </div>
            )}

            {["DEPOSIT_CONFIRMED", "CONTRACT_APPROVED"].includes(status) && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Hợp đồng &amp; Cọc 30% đã được xác nhận!</span>
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    Vui lòng phân công Đội thợ thi công cho từng hạng mục công trình ở bảng bên trái.
                  </p>
                </div>
              </div>
            )}

            {["ASSIGNED", "PROCESSING"].includes(status) && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Paintbrush className="w-4 h-4 text-blue-600" />
                    <span>Đội thợ đang thi công công trình</span>
                  </div>
                  <p className="text-[11px] text-blue-800">
                    Tiến độ: {dailyReports.length} ngày đã báo cáo nhật ký thi công.
                  </p>
                </div>
                {dailyReports.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setReportsModalOpen(true)}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    Xem toàn bộ nhật ký thi công
                  </button>
                )}
              </div>
            )}

            {status === "WORKER_COMPLETED" && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-indigo-700" strokeWidth={1.75} />
                    <span>Thợ đã báo hoàn thành công trình!</span>
                  </div>
                  <p className="text-[11px] text-indigo-800">
                    Chờ Giám sát viên và Khách hàng nghiệm thu thực tế công trình.
                  </p>
                </div>
              </div>
            )}

            {status === "WAITING_FINAL_PAYMENT" && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-amber-600" />
                    <span>Công trình đã nghiệm thu xong — Chờ tất toán</span>
                  </div>
                  <div className="text-xs">
                    Số tiền cần thu đợt cuối (70% + phát sinh):{" "}
                    <strong className="font-mono text-emerald-700 text-sm block mt-0.5">
                      {formatMoney(financials.finalPaymentRequired)}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {["COMPLETED", "PAID_TO_STAFF"].includes(status) && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Khách đã hoàn tất thanh toán 100%!</span>
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    Thù lao nhân sự: Giám sát ({formatMoney(supervisorFee)}) • Đội thợ ({formatMoney(workerFee)}).
                  </p>
                </div>
                {(!isSupervisorPaid || !isWorkerPaid) && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/admin/payments?tab=STAFF&search=${order.id}`, {
                        state: { tab: "STAFF", search: String(order.id) },
                      })
                    }
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Quyết toán VietQR cho nhân sự ngay →</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 4.4 Card Tổng Quan Tài Chính */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ReceiptText className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Tổng Quan Tài Chính
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {contract?.contractCode || `HD-${order.id}`}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-slate-800 font-bold block">Tổng giá trị hợp đồng (totalPrice)</span>
                    {status === "WAITING_ADMIN_QUOTE" && (
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded">
                        Theo khảo sát GS
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block">* Hợp đồng trọn gói cố định</span>
                </div>
                <div className="font-mono font-bold text-[#1E3A8A] text-sm sm:text-base">
                  {formatMoney(financials.total)}
                </div>
              </div>

              {/* Bóc tách 2 phần: Nhân công & Vật tư sơn */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-200/60">
                  <span className="text-[10.5px] text-blue-900 font-bold block">Quỹ nhân công thuần (Bảng 1):</span>
                  <span className="font-mono font-bold text-[#1E3A8A] text-xs mt-0.5 block">
                    {formatMoney(financials.netLaborPool)}
                  </span>
                </div>
                <div className="p-2.5 bg-amber-50/70 rounded-xl border border-amber-200/60">
                  <span className="text-[10.5px] text-amber-900 font-bold block">Tiền vật tư sơn cam kết (Bảng 2):</span>
                  <span className="font-mono font-bold text-amber-800 text-xs mt-0.5 block">
                    {formatMoney(financials.baseMaterialCost)}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-700 font-bold">Tiền cọc (30%)</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        financials.isDepositPaid
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {financials.isDepositPaid ? "Đã đóng" : "Chờ cọc"}
                    </span>
                  </div>
                </div>
                <div className="font-mono font-bold text-slate-900 text-sm">
                  {formatMoney(financials.deposit)}
                </div>
              </div>

              {materialReimbursement > 0 && (
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/70 flex items-center justify-between">
                  <div>
                    <span className="text-amber-900 font-bold block">Vật tư thiếu trong thi công</span>
                    <span className="text-[10px] text-amber-700 block">* Công ty tự chịu chi phí, hoàn ứng 100% cho GS</span>
                  </div>
                  <div className="font-mono font-bold text-amber-900 text-sm">
                    +{formatMoney(materialReimbursement)}
                  </div>
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-700 font-bold">Thu đợt cuối (70% - Cố định HĐ)</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        financials.isFinalPaid
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {financials.isFinalPaid ? "Đã tất toán" : "Chưa thu"}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block">* Không thu thêm vật tư thiếu từ khách</span>
                </div>
                <div className="font-mono font-bold text-emerald-700 text-sm">
                  {formatMoney(financials.finalPaymentRequired)}
                </div>
              </div>
            </div>

            {/* Phân bổ Thù lao Nhân sự chuẩn hóa theo Quỹ nhân công thuần */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
                Phân bổ thù lao &amp; Lợi nhuận sàn:
              </span>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Thợ (60%)</span>
                    <span className={isWorkerPaid ? "text-emerald-700 font-bold" : "text-amber-700"}>
                      {isWorkerPaid ? "Đã chi" : "Chờ"}
                    </span>
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-xs mt-1">
                    {formatMoney(workerFee)}
                  </div>
                </div>

                <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>GS (10%+VT)</span>
                    <span className={isSupervisorPaid ? "text-emerald-700 font-bold" : "text-amber-700"}>
                      {isSupervisorPaid ? "Đã chi" : "Chờ"}
                    </span>
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-xs mt-1">
                    {formatMoney(supervisorFee)}
                  </div>
                </div>

                <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>Sàn (30%-VT)</span>
                  </div>
                  <div className="font-mono font-bold text-[#1E3A8A] text-xs mt-1">
                    {formatMoney(financials.platformNetProfit)}
                  </div>
                </div>
              </div>

              <Link
                to={`/admin/payments?tab=STAFF&search=${order.id}`}
                state={{ tab: "STAFF", search: String(order.id) }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer mt-1"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Trang quyết toán thù lao VietQR →</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Modals chuyên biệt theo SRP */}
      <AssignStaffModal
        assignModal={assignModal}
        setAssignModal={setAssignModal}
        projectDistrict={projectDistrict}
        orderServiceName={order?.serviceName}
        supervisorModalTab={supervisorModalTab}
        setSupervisorModalTab={setSupervisorModalTab}
        workerModalTab={workerModalTab}
        setWorkerModalTab={setWorkerModalTab}
        eligibleSupervisors={eligibleSupervisors}
        districtSupervisors={districtSupervisors}
        idleSupervisors={idleSupervisors}
        displaySupervisors={displaySupervisors}
        eligibleWorkers={eligibleWorkers}
        districtWorkers={districtWorkers}
        idleWorkers={idleWorkers}
        displayWorkers={displayWorkers}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        activeSupervisorJobs={activeSupervisorJobs}
        activeWorkerJobs={activeWorkerJobs}
        handleAssign={handleAssign}
      />

      <SendQuoteModal
        quoteModalOpen={quoteModalOpen}
        setQuoteModalOpen={setQuoteModalOpen}
        order={order}
        contract={contract}
        quoteTotal={quoteTotal}
        setQuoteTotal={setQuoteTotal}
        quoteDeposit={quoteDeposit}
        setQuoteDeposit={setQuoteDeposit}
        quoteEstimatedDays={quoteEstimatedDays}
        setQuoteEstimatedDays={setQuoteEstimatedDays}
        quoteWarrantyYears={quoteWarrantyYears}
        setQuoteWarrantyYears={setQuoteWarrantyYears}
        handleSendQuote={handleSendQuote}
        showToast={showToast}
      />

      <AdminSignConfirmModal
        confirmDepositModal={confirmDepositModal}
        setConfirmDepositModal={setConfirmDepositModal}
        isDepositPaid={isDepositPaid}
        order={order}
        contract={contract}
        adminSigCanvasRef={adminSigCanvasRef}
        hasAdminSignature={hasAdminSignature}
        clearAdminSignature={clearAdminSignature}
        handleConfirmDeposit={handleConfirmDeposit}
      />

      <OrderDailyReportsModal
        reportsModalOpen={reportsModalOpen}
        setReportsModalOpen={setReportsModalOpen}
        dailyReports={dailyReports}
        setPreviewImage={setPreviewImage}
      />

      <OrderPayoutModal
        payoutModalData={payoutModalData}
        setPayoutModalData={setPayoutModalData}
        submittingPayout={submittingPayout}
        handleConfirmStaffPayout={handleConfirmStaffPayout}
      />

      <ContractModal
        isOpen={contractModalOpen}
        onClose={() => setContractModalOpen(false)}
        contract={contract}
        booking={order}
        role="admin"
        showToast={showToast}
      />

      {/* Shared Image Lightbox */}
      <ImageLightboxModal imageUrl={previewImage} onClose={() => setPreviewImage(null)} />

      {/* Modal Phân công Đội thợ cho từng Hạng mục Dịch vụ */}
      {assignServiceModal && (
        <Modal
          isOpen={!!assignServiceModal}
          onClose={() => setAssignServiceModal(null)}
          title={`Phân công đội thợ cho: ${assignServiceModal.serviceName}`}
          size="md"
        >
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed">
              Chọn đội thợ thi công chuyên trách cho gói dịch vụ:{" "}
              <strong>{assignServiceModal.serviceName}</strong>.
            </div>

            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {workers.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Không có thợ thi công khả dụng
                </p>
              ) : (
                workers.map((w) => {
                  const wId = String(w.userId || w.id);
                  const isSelected = String(selectedServiceWorkerId) === wId;
                  const username = w.user?.username || w.username || `Thợ #${wId}`;
                  const phone = w.user?.phoneNumber || w.phoneNumber;
                  return (
                    <div
                      key={wId}
                      onClick={() => setSelectedServiceWorkerId(wId)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "border-[#1E3A8A] bg-blue-50/70 shadow-xs ring-2 ring-[#1E3A8A]/15"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#1E3A8A] font-bold text-xs flex items-center justify-center shrink-0">
                          {username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            @{username}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            {w.specialty && <span>Chuyên môn: {w.specialty}</span>}
                            {phone && <span>• SĐT: {phone}</span>}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "border-[#1E3A8A] bg-[#1E3A8A] text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAssignServiceModal(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleAssignWorkerToService}
                disabled={!selectedServiceWorkerId}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition cursor-pointer disabled:opacity-50 shadow-xs"
              >
                Xác nhận phân công
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}