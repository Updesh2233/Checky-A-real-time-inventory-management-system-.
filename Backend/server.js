const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();
const path = require("path");

const connectMongo = require("./ConnectMongo");
const getProducts = require("./Routes/getProducts");
const addToInventory = require("./Routes/addToInventory");
const getInventory = require("./Routes/getInventory");
const decreaseCount = require("./Routes/decreaseCount");
const getRestock = require("./Routes/getRestock");
const getExpired = require("./Routes/getExpired");
const updateFlashPrice = require("./Routes/updateFlashPrice");
const manageInventory = require("./Routes/manageInventory");
const checkAndExpireDiscounts = require("./Controller/expireDiscounts");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api", (req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({
            message: "Database unavailable. Start MongoDB or set MONGO_URL to a reachable database."
        });
    }
    next();
});

app.use("/api", getProducts);
app.use("/api", addToInventory);
app.use("/api", getInventory);
app.use("/api", decreaseCount);
app.use("/api", getRestock);
app.use("/api", getExpired);
app.use("/api", updateFlashPrice);
app.use("/api", manageInventory);

const frontendDist = path.join(__dirname, "..", "Frontend", "dist");
app.use(express.static(frontendDist));
app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(frontendDist, "index.html"));
});

const port = Number(process.env.PORT) || 5000;

const listen = () => {
    const server = app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
    server.on("error", (error) => {
        console.error("Unable to start the API server:", error.message);
        process.exitCode = 1;
    });
};

const startServer = async () => {
    listen();
    try {
        await connectMongo();
        console.log("MongoDB connected successfully");
        checkAndExpireDiscounts();
    } catch (error) {
        console.error("Unable to connect to MongoDB:", error.message);
    }
};

startServer();
