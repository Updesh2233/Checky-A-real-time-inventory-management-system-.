const Inventory = require("../Schema/Inventory");

const addToInventory = async (req, res) => {
    try {
        const {
            GTIN,
            Quantity,
            ExpiryDate = "",
            BatchNumber = "",
            LotNumber = "",
            Name = "",
            Price = ""
        } = req.body;
        const quantity = Number(Quantity);
        if (!GTIN || !Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({ message: "GTIN and a positive whole-number quantity are required" });
        }

        let product = await Inventory.findOne({ GTIN });
        const isNewProduct = !product;

        if (isNewProduct) {
            const price = Number(Price);
            if (typeof Name !== "string" || !Name.trim() || !Number.isFinite(price) || price <= 0) {
                return res.status(404).json({
                    message: "This GTIN is not in the catalog. Enter the product name and a retail price to create it."
                });
            }
            product = new Inventory({
                GTIN,
                Name: Name.trim(),
                Price: String(price),
                Quantity: 0,
                ExpiryDate: ""
            });
        }

        const previousQuantity = Number(product.Quantity || 0);
        product.Quantity = previousQuantity + quantity;
        if (ExpiryDate || BatchNumber || LotNumber) {
            product.Batches.push({ Quantity: quantity, ExpiryDate, BatchNumber, LotNumber });
        }
        if (ExpiryDate && (!product.ExpiryDate || ExpiryDate < product.ExpiryDate)) {
            product.ExpiryDate = ExpiryDate;
        }
        product.StockAdjustments.push({
            QuantityChange: quantity,
            PreviousQuantity: previousQuantity,
            NewQuantity: product.Quantity,
            Reason: "Restock",
            Notes: [BatchNumber && `Batch ${BatchNumber}`, LotNumber && `Lot ${LotNumber}`].filter(Boolean).join(", ")
        });

        await product.save();

        res.status(isNewProduct ? 201 : 200).json(product);
    } catch (error) {
        console.error("Error adding to inventory:", error);
        res.status(500).json({ message: "Error adding to inventory", error: error.message });
    }
};

module.exports = addToInventory;