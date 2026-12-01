const Inventory = require("../Schema/Inventory");

const decreaseCount = async (req, res) => {
    try {
        const cartItems = req.body.cart;
        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            return res.status(400).json({ error: "A non-empty cart is required" });
        }

        for (const item of cartItems) {
            if (!item.GTIN || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0) {
                return res.status(400).json({ error: "Each cart item must have a GTIN and positive whole-number quantity" });
            }
        }

        const quantitiesByGTIN = new Map();
        for (const item of cartItems) {
            quantitiesByGTIN.set(item.GTIN, (quantitiesByGTIN.get(item.GTIN) || 0) + Number(item.quantity));
        }

        const products = [];
        for (const [GTIN, quantity] of quantitiesByGTIN) {
            const product = await Inventory.findOne({ GTIN });
            if (!product) {
                return res.status(404).json({ error: `Product ${GTIN} was not found` });
            }
            const previousQuantity = Number(product.Quantity || 0);
            if (previousQuantity < quantity) {
                return res.status(400).json({ error: `Insufficient stock for ${product.Name || GTIN}` });
            }
            products.push({ product, quantity, previousQuantity });
        }

        const updates = products.map(({ product, quantity, previousQuantity }) => {
            let remaining = quantity;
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

            product.Quantity = previousQuantity - quantity;
            product.StockAdjustments.push({
                QuantityChange: -quantity,
                PreviousQuantity: previousQuantity,
                NewQuantity: product.Quantity,
                Reason: "Sale"
            });
            return product.save();
        });
        await Promise.all(updates);
        res.status(200).json({ message: "Inventory updated successfully" });
    } catch (error) {
        console.error("Error updating inventory:", error);
        res.status(500).json({ error: "Failed to update inventory" });
    }
};

module.exports = decreaseCount;