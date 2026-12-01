const Inventory = require("../Schema/Inventory");

const getRestock = async (req, res) => {
    try {
        if (req.params.minQty !== undefined) {
            const minQty = Number(req.params.minQty);
            if (!Number.isFinite(minQty) || minQty < 0) {
                return res.status(400).json({ message: "Invalid minQty parameter" });
            }
            const items = await Inventory.find({ Quantity: { $lt: minQty } });
            return res.status(200).json(items);
        }

        const items = await Inventory.find({
            $expr: {
                $lt: [
                    { $ifNull: ["$Quantity", 0] },
                    { $ifNull: ["$ReorderThreshold", 10] }
                ]
            }
        });
        res.status(200).json(items);
    } catch (error) {
        res.status(500).json({ message: "Server Error", error });
    }
};

module.exports = getRestock;
