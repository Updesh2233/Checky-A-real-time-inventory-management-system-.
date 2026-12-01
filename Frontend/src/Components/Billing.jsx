import React, { useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { FiShoppingCart } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config";
import CartItem from "./CartItem";

const pharmacyNames = ["Benadryl", "Crocin", "Dolo", "Saridon", "Montair"];

const extractBarcode = (text) => {
    const normalized = text.replaceAll(String.fromCharCode(29), "|");
    const gs1GtinMatch = normalized.match(/\(01\)(\d{14})/) || normalized.match(/01(\d{14})/);
    const plainGtinMatch = normalized.match(/^\d{13,14}$/);
    const expiryMatch = normalized.match(/\(17\)(\d{6})/) || normalized.match(/17(\d{6})/);
    const gtin = gs1GtinMatch?.[1] || plainGtinMatch?.[0];
    if (!gtin) throw new Error("Invalid barcode format - GTIN not found");
    let expiryDate = "";
    if (expiryMatch) {
        const value = expiryMatch[1];
        const year = Number(value.slice(0, 2)) >= 70 ? `19${value.slice(0, 2)}` : `20${value.slice(0, 2)}`;
        expiryDate = `${year}-${value.slice(2, 4)}-${value.slice(4, 6)}`;
    }
    return { gtin, expiryDate };
};

const Billing = () => {
    const [supermarketCart, setSupermarketCart] = useState([]);
    const [pharmacyCart, setPharmacyCart] = useState([]);
    const [activeCart, setActiveCart] = useState("supermarket");
    const [barcodePreview, setBarcodePreview] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    const addToCart = (product) => {
        if (product.expiryDate) {
            const expiry = new Date(`${product.expiryDate}T00:00:00`);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (expiry < today) {
                setError(`Expired Product Rejected: The scanned product (GTIN: ${product.GTIN}${product.BatchNumber ? `, Batch: ${product.BatchNumber}` : ""}) has passed its expiry date and cannot be added to the cart.`);
                return false;
            }
        }

        const isPharmacy = pharmacyNames.some((name) => product.Name?.toLowerCase().includes(name.toLowerCase()));
        const finalPrice = product.FlashPrice > 0 ? Number(product.FlashPrice) : Number(product.Price) || 0;
        const targetSetter = isPharmacy ? setPharmacyCart : setSupermarketCart;
        targetSetter((previous) => {
            const existing = previous.findIndex((item) => item.GTIN === product.GTIN);
            if (existing === -1) return [...previous, { ...product, Price: finalPrice, quantity: 1 }];
            return previous.map((item, index) => index === existing ? { ...item, quantity: item.quantity + 1 } : item);
        });
        setActiveCart(isPharmacy ? "pharmacy" : "supermarket");
        setError("");
        setNotice(`${product.Name || "Product"} added to the cart.`);
        return true;
    };

    const scanBarcode = async (imageSrc) => {
        try {
            const image = new Image();
            image.src = imageSrc;
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = reject;
            });
            const result = await new BrowserMultiFormatReader().decodeFromImageElement(image);
            const fields = extractBarcode(result.getText());
            let response = await fetch(`${API_URL}/getProducts/${fields.gtin}`);
            let product = await response.json();
            if (!response.ok && response.status === 404 && fields.gtin.length === 14 && fields.gtin.startsWith("0")) {
                response = await fetch(`${API_URL}/getProducts/${fields.gtin.slice(1)}`);
                product = await response.json();
            }
            if (!response.ok) throw new Error(product.message || "Product could not be found.");
            addToCart({ ...product, GTIN: product.GTIN, expiryDate: fields.expiryDate || product.ExpiryDate || "" });
        } catch (scanError) {
            setNotice("");
            const message = scanError?.message || "No barcode could be detected. Try a clearer image.";
            setError(message.includes("No MultiFormat Readers were able to detect the code")
                ? "No barcode detected. Upload one original Checky PNG barcode at a time, not the ZIP, PDF sheet, or a screenshot."
                : message);
        }
    };

    const handleImageUpload = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            setBarcodePreview(reader.result);
            scanBarcode(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const cart = activeCart === "pharmacy" ? pharmacyCart : supermarketCart;
    const allItems = [...supermarketCart, ...pharmacyCart];
    const total = allItems.reduce((sum, item) => sum + Number(item.Price) * item.quantity, 0);

    const generateQRCode = async () => {
        if (allItems.length === 0) {
            setError("Your cart is empty. Add items to generate a QR code.");
            return;
        }
        if (isGenerating) return;

        const billItems = allItems.map((item) => {
            const expiryDate = item.expiryDate || item.ExpiryDate || "";
            const batch = item.Batches?.find((entry) => entry.ExpiryDate === expiryDate && entry.Quantity > 0)
                || item.Batches?.find((entry) => entry.Quantity > 0)
                || item.Batches?.[0];

            return {
                _id: item._id,
                GTIN: item.GTIN,
                Name: item.Name,
                ...(item.Image ? { Image: item.Image } : {}),
                Price: Number(item.Price) || 0,
                quantity: item.quantity,
                expiryDate,
                BatchNumber: batch?.BatchNumber || "",
                LotNumber: batch?.LotNumber || "",
                stockRemaining: Math.max(0, Number(item.Quantity || 0) - item.quantity)
            };
        });
        const bill = {
            billId: `CHK-${Date.now()}`,
            createdAt: new Date().toISOString(),
            items: billItems,
            total_price: Number(total.toFixed(2)),
            currency: "INR",
            discount: 0,
            final_price: Number(total.toFixed(2))
        };

        try {
            setIsGenerating(true);
            const response = await fetch(`${API_URL}/decreaseCount`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ cart: allItems })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || data.message || "Failed to update inventory.");
            navigate("/receipt", { state: { bill } });
        } catch (qrError) {
            setError(qrError.message);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <main className="mx-auto max-w-[1180px] px-4 py-5 sm:px-[clamp(24px,5.2vw,52px)] sm:py-7">
            <h1 className="text-2xl font-bold text-[#202625]">Your Cart</h1>
            <div className="mt-5 flex justify-center gap-3">
                <button onClick={() => setActiveCart("pharmacy")} className={`rounded-lg px-5 py-2.5 font-semibold transition ${activeCart === "pharmacy" ? "bg-[#00897b] text-white" : "bg-[#e7f3f0] text-[#4f7770]"}`}>Pharmacy</button>
                <button onClick={() => setActiveCart("supermarket")} className={`rounded-lg px-5 py-2.5 font-semibold transition ${activeCart === "supermarket" ? "bg-[#00897b] text-white" : "bg-[#e7f3f0] text-[#4f7770]"}`}>SuperMarket</button>
            </div>

            {error && <div role="alert" className="mt-5 flex items-start justify-between rounded-lg border border-[#ef9a9a] bg-[#ffe0e2] px-4 py-3 text-[#7d2d32]"><span><strong>!</strong> {error}</span><button onClick={() => setError("")} aria-label="Dismiss">×</button></div>}
            {notice && <p role="status" className="mt-4 text-center text-sm text-[#5b6a65]">{notice}</p>}

            <section className="mt-5 flex min-h-[310px] items-center justify-center rounded-2xl">
                {cart.length === 0 ? (
                    <div className="text-center">
                        <FiShoppingCart className="mx-auto text-[118px] text-[#67c77d]" strokeWidth={1.15} />
                        <p className="mt-5 text-[16px] font-semibold text-[#45534f]">Your {activeCart === "pharmacy" ? "Pharmacy" : "SuperMarket"} cart is empty.</p>
                    </div>
                ) : (
                    <div className="w-full space-y-3">
                        {cart.map((item) => <CartItem key={item.GTIN} item={item} />)}
                        <div className="rounded-lg border-t border-[#dfe5e1] bg-white py-3 text-center text-lg font-bold">Total: ₹{cart.reduce((sum, item) => sum + Number(item.Price) * item.quantity, 0).toFixed(2)}</div>
                    </div>
                )}
            </section>

            {barcodePreview && (
                <div className="mx-auto mb-4 max-w-xs"><img src={barcodePreview} alt="Scanned barcode" className="h-28 w-full rounded-lg object-contain" /></div>
            )}

            <div className="mt-4 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} className="whitespace-nowrap rounded-lg bg-[#ff7276] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#e95f64]">Upload &amp; Scan Barcode</button>
                <button onClick={generateQRCode} disabled={isGenerating} className="whitespace-nowrap rounded-lg bg-[#00897b] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#00695c] disabled:cursor-not-allowed disabled:opacity-60">
                    {isGenerating ? "Generating bill..." : "Generate QR Code"}
                </button>
            </div>
        </main>
    );
};

export default Billing;
