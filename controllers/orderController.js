const Order = require("../models/Order");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");


// ===============================
// CREATE ORDER
// ===============================
exports.createOrder = async (req, res) => {
  try {
    const { customer, branch, services, paymentStatus, paymentMethod } = req.body;

    // Validate required fields
    if (!customer || !branch) {
      return res.status(400).json({ message: "Customer and Branch are required" });
    }

    if (!services || services.length === 0) {
      return res.status(400).json({ message: "Services are required" });
    }

    // Calculate total amount
    const totalAmount = services.reduce(
      (sum, service) => sum + service.quantity * service.price,
      0
    );

    // Generate order number safely
    const lastOrder = await Order.findOne().sort({ orderNumber: -1 });

    let orderNumber = "DL0001";

    if (lastOrder) {
      const lastNumber = parseInt(lastOrder.orderNumber.slice(2));
      orderNumber = "DL" + String(lastNumber + 1).padStart(4, "0");
    }

    const newOrder = new Order({
      customer,
      branch,
      services,
      totalAmount,
      orderNumber,
      paymentStatus: paymentStatus || "Pending",
      paymentMethod: paymentMethod || "Cash"
    });

    const savedOrder = await newOrder.save();

    res.status(201).json(savedOrder);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ===============================
// GET ALL ORDERS
// ===============================
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("customer")
      .populate("branch")
      .sort({ createdAt: -1 });

    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ===============================
// GET ORDER BY ID
// ===============================
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer")
      .populate("branch");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json(order);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ===============================
// UPDATE ORDER STATUS
// ===============================
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, paymentStatus } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (status) order.status = status;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    const updatedOrder = await order.save();

    res.status(200).json(updatedOrder);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ===============================
// DELETE ORDER
// ===============================
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({ message: "Order deleted successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ===============================
// ORDER SUMMARY
// ===============================
exports.getOrderSummary = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();

    const totalRevenueData = await Order.aggregate([
      { $match: { paymentStatus: "Paid" } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" }
        }
      }
    ]);

    const totalRevenue = totalRevenueData.length > 0
      ? totalRevenueData[0].totalRevenue
      : 0;

    res.status(200).json({
      totalOrders,
      totalRevenue
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ===============================
// TODAY REVENUE
// ===============================
exports.getTodayRevenue = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const todayOrders = await Order.find({
      createdAt: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      paymentStatus: "Paid"
    });

    const totalRevenue = todayOrders.reduce(
      (sum, order) => sum + order.totalAmount,
      0
    );

    res.status(200).json({
      date: startOfDay.toDateString(),
      totalOrders: todayOrders.length,
      totalRevenue
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================
// WEEKLY REVENUE
// ===============================
exports.getWeeklyRevenue = async (req, res) => {
  try {
    const today = new Date();
    const firstDayOfWeek = new Date(today);
    firstDayOfWeek.setDate(today.getDate() - today.getDay());
    firstDayOfWeek.setHours(0, 0, 0, 0);

    const weeklyData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: firstDayOfWeek },
          paymentStatus: "Paid"
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      weekStart: firstDayOfWeek,
      totalRevenue: weeklyData[0]?.totalRevenue || 0,
      totalOrders: weeklyData[0]?.totalOrders || 0
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================
// MONTHLY REVENUE
// ===============================
exports.getMonthlyRevenue = async (req, res) => {
  try {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const monthlyData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: firstDayOfMonth },
          paymentStatus: "Paid"
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      month: today.toLocaleString("default", { month: "long" }),
      totalRevenue: monthlyData[0]?.totalRevenue || 0,
      totalOrders: monthlyData[0]?.totalOrders || 0
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================
// BRANCH WISE REVENUE
// ===============================
exports.getBranchRevenue = async (req, res) => {
  try {
    const branchData = await Order.aggregate([
      {
        $match: { paymentStatus: "Paid" }
      },
      {
        $group: {
          _id: "$branch",
          totalRevenue: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json(branchData);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================
// REVENUE BY DATE RANGE
// ===============================
exports.getRevenueByDate = async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({ message: "Start and End dates required" });
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    endDate.setHours(23, 59, 59, 999);

    const revenueData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          paymentStatus: "Paid"
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          revenue: { $sum: "$totalAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json(revenueData);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================
// ADMIN DASHBOARD SUMMARY
// ===============================
exports.getAdminDashboard = async (req, res) => {
  try {
    const today = new Date();

    // -------- TODAY START --------
    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);

    // -------- WEEK START --------
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    // -------- MONTH START --------
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // -------- TODAY REVENUE --------
    const todayRevenue = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfToday },
          paymentStatus: "Paid"
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" }
        }
      }
    ]);

    // -------- WEEKLY REVENUE --------
    const weeklyRevenue = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfWeek },
          paymentStatus: "Paid"
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" }
        }
      }
    ]);

    // -------- MONTHLY REVENUE --------
    const monthlyRevenue = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfMonth },
          paymentStatus: "Paid"
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" }
        }
      }
    ]);

    // -------- TOTAL ORDERS --------
    const totalOrders = await Order.countDocuments();

    // -------- PENDING ORDERS --------
    const pendingOrders = await Order.countDocuments({ status: "Pending" });

    // -------- PAID ORDERS --------
    const paidOrders = await Order.countDocuments({ paymentStatus: "Paid" });

    res.status(200).json({
      todayRevenue: todayRevenue[0]?.total || 0,
      weeklyRevenue: weeklyRevenue[0]?.total || 0,
      monthlyRevenue: monthlyRevenue[0]?.total || 0,
      totalOrders,
      pendingOrders,
      paidOrders
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================
// GENERATE INVOICE PDF
// ===============================

exports.generateInvoice = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer")
      .populate("branch");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const invoicesDir = path.join(__dirname, "../invoices");

    if (!fs.existsSync(invoicesDir)) {
      fs.mkdirSync(invoicesDir);
    }

    const filePath = path.join(
      invoicesDir,
      `invoice-${order.orderNumber}.pdf`
    );

    const doc = new PDFDocument({ margin: 50 });
    const writeStream = fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    doc.fontSize(20).text("DhobiLal Laundry Services", { align: "center" });
    doc.moveDown();

    doc.text(`Invoice Number: ${order.orderNumber}`);
    doc.text(`Date: ${order.createdAt.toDateString()}`);
    doc.moveDown();

    doc.text(`Customer: ${order.customer?.name || "N/A"}`);
    doc.text(`Branch: ${order.branch?.name || "N/A"}`);
    doc.moveDown();

    doc.text("Services:", { underline: true });
    doc.moveDown(0.5);

    order.services.forEach((service, index) => {
      doc.text(
        `${index + 1}. ${service.item} - Qty: ${service.quantity} - ₹${service.price}`
      );
    });

    doc.moveDown();
    doc.fontSize(14).text(`Total Amount: ₹${order.totalAmount}`, {
      align: "right"
    });

    doc.end();

    writeStream.on("finish", () => {
      res.status(200).json({
        message: "Invoice generated successfully",
        filePath
      });
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};