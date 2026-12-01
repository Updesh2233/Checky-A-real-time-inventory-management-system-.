const router = require("express").Router();
const { manageInventory, createPurchaseOrder } = require("../Controller/manageInventory");

router.put("/inventory/:id/management", manageInventory);
router.post("/inventory/:id/adjustments", manageInventory);
router.post("/inventory/:id/purchase-orders", createPurchaseOrder);

module.exports = router;
