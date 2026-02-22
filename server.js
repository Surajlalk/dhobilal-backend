require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(express.json());

// DEBUG
app.get("/check", (req, res) => {
  res.send("Server working");
});

app.use((req, res, next) => {
  console.log("Incoming:", req.method, req.url);
  next();
});

// Routes
app.use("/api/customers", require("./routes/customerRoutes"));
app.use("/api/branches", require("./routes/branchRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
