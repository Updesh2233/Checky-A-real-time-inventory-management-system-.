const Inventory = require("../Schema/Inventory");

const validId = (id) => /^[a-f\d]{24}$/i.test(id);

const updateManagement = async (req, res) => {
    try {
        const { ReorderThreshold, Supplier, PurchasePrice } = req.body;
        const threshold = Number(ReorderThreshold);
        const price = Number(PurchasePrice);

        if (!Number.isInteger(threshold) || threshold < 0 || !Number.isFinite(price) || price < 0) {
            return res.status(400).json({ message: "A non-negative whole-number threshold and purchase price are required" });
        }
        if (Supplier !== undefined && (!Supplier || typeof Supplier !== "object" || Array.isArray(Supplier) ||
            Object.values(Supplier).some((value) => typeof value !== "string"))) {
            return res.status(400).json({ message: "Supplier details must be text values" });
        }

        const product = await Inventory.findById(req.params.id);
        if (!product) return res.status(404).json({ message: "Product not found" });

        product.ReorderThreshold = threshold;
        if (Supplier !== undefined) {
            product.Supplier = {
                Name: Supplier.Name?.trim() || "",
                Contact: Supplier.Contact?.trim() || "",
                Email: Supplier.Email?.trim() || "",
                Address: Supplier.Address?.trim() || ""
            };
        }
        if (price !== Number(product.PurchasePrice || 0)) {
            product.PurchasePrice = price;
            product.PriceHistory.push({ Price: price });
        }

        await product.save();
        return res.json(product);
    } catch (error) {
        console.error("Error updating inventory management details:", error);
        return res.status(500).json({ message: "Unable to update inventory management details" });
    }
};

const adjustStock = async (req, res) => {
    try {
        const { QuantityChange, Reason, Notes = "", BatchNumber = "", LotNumber = "", ExpiryDate = "" } = req.body;
        const change = Number(QuantityChange);
        const allowedReasons = ["Damage", "Theft", "Return", "Correction"];

        if (!Number.isInteger(change) || change === 0 || !allowedReasons.includes(Reason) || typeof Notes !== "string") {
            return res.status(400).json({ message: "Provide a non-zero whole-number adjustment, a valid reason, and text notes" });
        }
        if ((["Damage", "Theft"].includes(Reason) && change > 0) || (Reason === "Return" && change < 0)) {
            return res.status(400).json({ message: "The adjustment direction does not match the selected reason" });
        }

        const product = await Inventory.findById(req.params.id);
        if (!product) return res.status(404).json({ message: "Product not found" });

        const previousQuantity = Number(product.Quantity || 0);
        const newQuantity = previousQuantity + change;
        if (newQuantity < 0) {
            return res.status(400).json({ message: "The adjustment cannot reduce stock below zero" });
        }

        if (change < 0) {
            let remaining = -change;
            const batches = [...(product.Batches || [])].sort((a, b) => {
                if (!a.ExpiryDate) return 1;
                if (!b.ExpiryDate) return -1;
                return a.ExpiryDate.localeCompare(b.ExpiryDate);
            });
            for (const batch of batches) {
                if (remaining === 0) break;
                const removed = Math.min(Number(batch.Quantity || 0), remaining);
                batch.Quantity -= removed;
                remaining -= removed;
            }
        } else if (BatchNumber || LotNumber || ExpiryDate) {
            product.Batches.push({ Quantity: change, BatchNumber, LotNumber, ExpiryDate });
            if (ExpiryDate && (!product.ExpiryDate || ExpiryDate < product.ExpiryDate)) {
                product.ExpiryDate = ExpiryDate;
            }
        }

        product.Quantity = newQuantity;
        product.StockAdjustments.push({
            QuantityChange: change,
            PreviousQuantity: previousQuantity,
            NewQuantity: newQuantity,
            Reason,
            Notes: Notes.trim()
        });
        await product.save();
        return res.json(product);
    } catch (error) {
        console.error("Error adjusting inventory:", error);
        return res.status(500).json({ message: "Unable to adjust inventory" });
    }
};

const createPurchaseOrder = async (req, res) => {
    try {
        if (!validId(req.params.id)) {
            return res.status(400).json({ message: "Invalid inventory item ID" });
        }
        const quantity = Number(req.body.Quantity);
        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({ message: "Purchase order quantity must be a positive whole number" });
        }

        const product = await Inventory.findById(req.params.id);
        if (!product) return res.status(404).json({ message: "Product not found" });

        product.OrderHistory.push({
            Quantity: quantity,
            UnitCost: Number(product.PurchasePrice || 0),
            SupplierName: product.Supplier?.Name || "",
            Status: "Suggested"
        });
        await product.save();
        return res.status(201).json(product);
    } catch (error) {
        console.error("Error creating purchase order suggestion:", error);
        return res.status(500).json({ message: "Unable to create purchase order suggestion" });
    }
};

const manageInventory = (req, res) => {
    if (!validId(req.params.id)) {
        return res.status(400).json({ message: "Invalid inventory item ID" });
    }
    return req.method === "PUT" ? updateManagement(req, res) : adjustStock(req, res);
};

module.exports = { manageInventory, updateManagement, adjustStock, createPurchaseOrder, validId };
