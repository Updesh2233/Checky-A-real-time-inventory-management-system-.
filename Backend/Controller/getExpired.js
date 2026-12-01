const Inventory = require("../Schema/Inventory");

const getExpired = async (req, res) => {
    const today = new Date();
    const thresholdDate = new Date();
    thresholdDate.setDate(today.getDate() + 3);

    try {
        const threshold = thresholdDate.toISOString().split("T")[0];
        const expiringProducts = await Inventory.find({
            $or: [
                {
                    ExpiryDate: { $ne: "", $exists: true, $lte: threshold },
                    $expr: { $gt: [{ $ifNull: ["$Quantity", 0] }, 0] },
                    $or: [{ Batches: { $exists: false } }, { Batches: { $size: 0 } }]
                },
                {
                    Batches: {
                        $elemMatch: {
                            ExpiryDate: { $ne: "", $lte: threshold },
                            Quantity: { $gt: 0 }
                        }
                    }
                }
            ]
        });

        res.json(expiringProducts);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching expiring products', error });
    }
};

module.exports = getExpired;
