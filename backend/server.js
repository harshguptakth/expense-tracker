const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");

const app = express();

// ================= MIDDLEWARE =================

app.use(cors());

app.use(express.json());

// ================= ROUTES =================

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);

// ================= HOME =================

const buildDir = require("node:path").resolve(__dirname, "../frontend/build");
app.use(express.static(buildDir));

app.get("/api/health", (req, res) => {
    res.json({
        message: "Expense Tracker Backend is Running"
    });
});

// ================= DATABASE =================

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((error) => {
        console.log(
            "MongoDB connection failed:",
            error.message
        );
    });

// ================= SERVER =================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(
        `Server running on port ${PORT}`
    );
});