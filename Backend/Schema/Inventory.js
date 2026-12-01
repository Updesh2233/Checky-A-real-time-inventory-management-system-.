const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema({
    BatchNumber: { type: String, default: "" },
    LotNumber: { type: String, default: "" },
    Quantity: { type: Number, required: true, min: 0 },
    ExpiryDate: { type: String, default: "" },
    ReceivedAt: { type: Date, default: Date.now }
}, { _id: false });

const supplierSchema = new mongoose.Schema({
    Name: { type: String, default: "" },
    Contact: { type: String, default: "" },
    Email: { type: String, default: "" },
    Address: { type: String, default: "" }
}, { _id: false });

const priceHistorySchema = new mongoose.Schema({
    Price: { type: Number, required: true, min: 0 },
    RecordedAt: { type: Date, default: Date.now }
}, { _id: false });

const stockAdjustmentSchema = new mongoose.Schema({
    QuantityChange: { type: Number, required: true },
    PreviousQuantity: { type: Number, required: true },
    NewQuantity: { type: Number, required: true },
    Reason: { type: String, required: true },
    Notes: { type: String, default: "" },
    RecordedAt: { type: Date, default: Date.now }
}, { _id: false });

const purchaseOrderSchema = new mongoose.Schema({
    Quantity: { type: Number, required: true, min: 1 },
    UnitCost: { type: Number, default: 0, min: 0 },
    SupplierName: { type: String, default: "" },
    Status: { type: String, enum: ["Suggested", "Ordered", "Received", "Cancelled"], default: "Suggested" },
    CreatedAt: { type: Date, default: Date.now }
}, { _id: false });

const inventorySchema = new mongoose.Schema({
    GTIN: String,
    Quantity: Number,
    Name: String,
    ExpiryDate: String,
    Image: String,
    FlashPrice: Number,
    Price: String,
    ReorderThreshold: { type: Number, default: 10, min: 0 },
    Batches: { type: [batchSchema], default: [] },
    Supplier: { type: supplierSchema, default: () => ({}) },
    PurchasePrice: { type: Number, default: 0, min: 0 },
    PriceHistory: { type: [priceHistorySchema], default: [] },
    StockAdjustments: { type: [stockAdjustmentSchema], default: [] },
    OrderHistory: { type: [purchaseOrderSchema], default: [] }
});

const Inventory = mongoose.model('Inventory', inventorySchema);

module.exports = Inventory;