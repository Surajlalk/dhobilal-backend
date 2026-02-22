const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    services: [
    {
      item: String,
      quantity: Number,
      price: Number
    }
  ],
    totalAmount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Washing", "Ready", "Delivered"],
      default: "Pending",
    },
    orderNumber: {
      type: String,
     unique: true
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending"
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Card"],
      default: "Cash"
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
