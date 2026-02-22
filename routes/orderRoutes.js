const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  getOrderSummary,
  getTodayRevenue,
  getWeeklyRevenue,
  getMonthlyRevenue,
  getBranchRevenue,
  getRevenueByDate,
  getAdminDashboard,
  generateInvoice
} = require("../controllers/orderController");


// ===============================
// ADMIN DASHBOARD (Admin Only)
// ===============================
router.get(
  "/admin-dashboard",
  protect,
  authorizeRoles("Admin"),
  getAdminDashboard
);


// ===============================
// REVENUE ROUTES (Admin Only)
// ===============================
router.get("/summary", protect, authorizeRoles("Admin"), getOrderSummary);
router.get("/today", protect, authorizeRoles("Admin"), getTodayRevenue);
router.get("/weekly", protect, authorizeRoles("Admin"), getWeeklyRevenue);
router.get("/monthly", protect, authorizeRoles("Admin"), getMonthlyRevenue);
router.get("/branch-revenue", protect, authorizeRoles("Admin"), getBranchRevenue);
router.get("/revenue-by-date", protect, authorizeRoles("Admin"), getRevenueByDate);


// ===============================
// CREATE ORDER (Admin + Staff)
// ===============================
router.post(
  "/",
  protect,
  authorizeRoles("Admin", "Staff"),
  createOrder
);


// ===============================
// UPDATE STATUS (Delivery Only)
// ===============================
router.put(
  "/:id/status",
  protect,
  authorizeRoles("Delivery"),
  updateOrderStatus
);


// ===============================
// INVOICE (Admin + Staff)
// ===============================
router.get(
  "/:id/invoice",
  protect,
  authorizeRoles("Admin", "Staff"),
  generateInvoice
);


// ===============================
// GENERAL ROUTES
// ===============================
router.get("/", protect, getAllOrders);
router.get("/:id", protect, getOrderById);
router.delete("/:id", protect, authorizeRoles("Admin"), deleteOrder);


module.exports = router;