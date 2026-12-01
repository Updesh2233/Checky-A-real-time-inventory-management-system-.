import React, { useEffect, useMemo, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { API_URL } from "../config";

const EXPIRING_SOON_DAYS = 30;

const fieldClass =
    "rounded-md border border-[#d9d9d9] bg-white px-3 py-2 text-sm text-[#2D2D2D] outline-none placeholder:text-[#b3b3b3] focus:border-[#16a34a]";

const STATUS_STYLES = {
    Expired: "bg-[#dc3b3b] text-white",
    "Expiring Soon": "bg-[#f5a524] text-white",
    Valid: "bg-[#1f9d55] text-white",
    "No Expiry": "bg-[#9aa3a0] text-white"
};

/* ---------- helpers ---------- */

const toDateKey = (value) => (value ? String(value).slice(0, 10) : "");

const getStatus = (expiry) => {
    if (!expiry) return "No Expiry";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const soon = new Date(today);
    soon.setDate(soon.getDate() + EXPIRING_SOON_DAYS);
    const date = new Date(`${expiry}T00:00:00`);
    if (date < today) return "Expired";
    if (date <= soon) return "Expiring Soon";
    return "Valid";
};

// One table row per batch. Stock that has no batch record yet is shown as "Legacy".
const flattenInventory = (inventory) =>
    inventory
        .flatMap((item) => {
            const batches = (item.Batches || []).map((batch) => ({
                batchNumber: batch.BatchNumber || batch.LotNumber || "—",
                quantity: Number(batch.Quantity || 0),
                expiry: toDateKey(batch.ExpiryDate)
            }));
            const tracked = batches.reduce((sum, batch) => sum + batch.quantity, 0);
            const untracked = Math.max(0, Number(item.Quantity || 0) - tracked);
            if (untracked > 0) {
                batches.push({ batchNumber: "Legacy", quantity: untracked, expiry: toDateKey(item.ExpiryDate) });
            }
            return batches
                .filter((batch) => batch.quantity > 0)
                .map((batch, index) => ({
                    key: `${item._id}-${index}`,
                    productName: item.Name || "Product",
                    ...batch,
                    status: getStatus(batch.expiry)
                }));
        })
        // soonest expiry first; items without an expiry go last
        .sort((a, b) => (a.expiry || "9999-99-99").localeCompare(b.expiry || "9999-99-99"));

const extractBarcodeFields = (text) => {
    const normalized = text.replaceAll(String.fromCharCode(29), "|").replace(/^\]C1/, "");
    const gtin = normalized.match(/\(01\)(\d{14})/) || normalized.match(/(?:^|\|)01(\d{14})/);
    const plainGtin = /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(normalized);
    const expiry =
        normalized.match(/\(17\)(\d{6})/) ||
        normalized.match(/(?:^|\|)17(\d{6})/) ||
        normalized.match(/01\d{14}17(\d{6})/);
    const lot = normalized.match(/\(10\)([^()]+)/) || normalized.match(/(?:^|\|)10([^|]+)/);

    let formattedExpiry = "";
    if (expiry) {
        const [, year, month, day] = expiry[1].match(/^(\d{2})(\d{2})(\d{2})$/);
        const fullYear = Number(year) >= 70 ? `19${year}` : `20${year}`;
        const lastDay = new Date(Number(fullYear), Number(month), 0).getDate();
        formattedExpiry = `${fullYear}-${month}-${day === "00" ? String(lastDay).padStart(2, "0") : day}`;
    }
    return {
        gtin: gtin?.[1] || (plainGtin ? normalized : ""),
        expiry: formattedExpiry,
        lot: lot?.[1]?.trim() || ""
    };
};

/* ---------- component ---------- */

const Inventory = () => {
    const [inventory, setInventory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    const [scannedGTIN, setScannedGTIN] = useState("");
    const [batchNumber, setBatchNumber] = useState("");
    const [expiryDate, setExpiryDate] = useState("");
    const [productName, setProductName] = useState("");
    const [retailPrice, setRetailPrice] = useState("");
    const [quantity, setQuantity] = useState("");

    const loadInventory = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/getInventory`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || data.error || "Could not load inventory.");
            if (!Array.isArray(data)) throw new Error("The inventory response was invalid.");
            setInventory(data);
            setError("");
        } catch (fetchError) {
            setError(fetchError.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadInventory();
    }, []);

    const rows = useMemo(() => flattenInventory(inventory), [inventory]);
    const existingProduct = inventory.find((item) => item.GTIN === scannedGTIN);
    const isNewProduct = Boolean(scannedGTIN) && !existingProduct;

    const resetForm = () => {
        setScannedGTIN("");
        setBatchNumber("");
        setExpiryDate("");
        setProductName("");
        setRetailPrice("");
        setQuantity("");
    };

    const handleFileUpload = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        const reader = new FileReader();
        reader.onerror = () => setError("The selected file could not be read.");
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => setError("The selected file could not be read as an image.");
            image.onload = async () => {
                try {
                    const result = await new BrowserMultiFormatReader().decodeFromImageElement(image);
                    const fields = extractBarcodeFields(result.getText());
                    if (!fields.gtin) throw new Error("The barcode does not contain a valid GTIN.");
                    setScannedGTIN(fields.gtin);
                    if (fields.expiry) setExpiryDate(fields.expiry);
                    if (fields.lot) setBatchNumber(fields.lot);
                    setError("");
                    setNotice("Barcode scanned. Check the details, enter a quantity, then add to inventory.");
                } catch (scanError) {
                    setNotice("");
                    setError(scanError.message || "Failed to read the barcode image.");
                }
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    };

    const handleAdd = async (event) => {
        event.preventDefault();
        if (!scannedGTIN) return setError("Upload a barcode image first.");
        if (!quantity || Number(quantity) < 1) return setError("Enter a quantity of 1 or more.");
        if (isNewProduct && (!productName.trim() || !(Number(retailPrice) > 0))) {
            return setError("This is a new product. Enter its name and retail price.");
        }

        setBusy(true);
        try {
            const response = await fetch(`${API_URL}/addToInventory`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    GTIN: scannedGTIN,
                    Quantity: Number(quantity),
                    ExpiryDate: expiryDate,
                    BatchNumber: batchNumber.trim(),
                    LotNumber: batchNumber.trim(),
                    Name: productName.trim(),
                    Price: retailPrice
                })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || data.error || "Unable to add stock.");
            await loadInventory();
            resetForm();
            setError("");
            setNotice(response.status === 201 ? "New product created and stock added." : "Stock added to inventory.");
        } catch (saveError) {
            setNotice("");
            setError(saveError.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <main className="flex min-h-screen flex-col px-4 py-5 sm:h-screen sm:px-5 sm:py-5">
            <h1 className="mb-5 text-[21px] font-semibold text-[#2D2D2D]">Inventory</h1>

            {error && (
                <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
                    {error}
                </p>
            )}
            {notice && (
                <p role="status" className="mb-3 rounded-md border border-[#b8dfd8] bg-[#E0F2F1] px-4 py-2 text-sm text-[#00695C]">
                    {notice}
                </p>
            )}

            {/* Table */}
            <div className="hidden min-h-0 flex-1 overflow-auto border-t border-[#d6d6d6] pb-[74px] sm:block">
                <table className="w-full min-w-[720px] border-collapse text-left text-[15px] text-[#2D2D2D]">
                    <thead className="sticky top-0 bg-[#ebebeb]">
                        <tr className="border-b border-[#d6d6d6] text-[#3a3a3a]">
                            <th className="px-3 py-3 font-normal">Batch Number</th>
                            <th className="px-3 py-3 font-normal">Product Name</th>
                            <th className="px-3 py-3 font-normal">Quantity</th>
                            <th className="px-3 py-3 font-normal">Expiry Date</th>
                            <th className="px-3 py-3 font-normal">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={5} className="px-3 py-8 text-[#6f7975]">Loading inventory...</td></tr>
                        ) : rows.length === 0 ? (
                            <tr><td colSpan={5} className="px-3 py-8 text-[#6f7975]">No stock yet. Upload a barcode image below to add your first product.</td></tr>
                        ) : (
                            rows.map((row) => (
                                <tr key={row.key} className="border-b border-[#d6d6d6]">
                                    <td className="px-3 py-3">{row.batchNumber}</td>
                                    <td className="px-3 py-3">{row.productName}</td>
                                    <td className="px-3 py-3">{row.quantity}</td>
                                    <td className="px-3 py-3">{row.expiry || "—"}</td>
                                    <td className="px-3 py-3">
                                        <span className={`inline-block rounded-md px-3 py-1 text-sm ${STATUS_STYLES[row.status]}`}>
                                            {row.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Phone layout: one card per batch */}
            <ul className="space-y-2 sm:hidden">
                {loading ? (
                    <li className="py-6 text-sm text-[#6f7975]">Loading inventory...</li>
                ) : rows.length === 0 ? (
                    <li className="py-6 text-sm text-[#6f7975]">No stock yet. Upload a barcode image below to add your first product.</li>
                ) : (
                    rows.map((row) => (
                        <li key={row.key} className="flex items-start justify-between gap-3 rounded-lg bg-white p-3">
                            <div className="min-w-0">
                                <p className="truncate font-semibold text-[#2D2D2D]">{row.productName}</p>
                                <p className="text-xs text-[#6f7975]">Batch {row.batchNumber}</p>
                                <p className="text-xs text-[#6f7975]">Expiry {row.expiry || "—"}</p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="mb-1 text-sm font-semibold">Qty {row.quantity}</p>
                                <span className={`inline-block rounded-md px-2 py-0.5 text-xs ${STATUS_STYLES[row.status]}`}>{row.status}</span>
                            </div>
                        </li>
                    ))
                )}
            </ul>

            {/* Scan details: appear only after a barcode is read */}
            {scannedGTIN && (
                <div className="mt-4 flex flex-col gap-3 rounded-md bg-white/70 p-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-end">
                    <div className="mr-auto text-sm">
                        <p className="text-[#6f7975]">GTIN {scannedGTIN}</p>
                        <p className="font-semibold text-[#2D2D2D]">{existingProduct ? existingProduct.Name : "New product"}</p>
                    </div>
                    {isNewProduct && (
                        <>
                            <input aria-label="Product name" className={`${fieldClass} w-full sm:w-44`} placeholder="Product name" value={productName} onChange={(e) => setProductName(e.target.value)} />
                            <input aria-label="Retail price" type="number" min="0.01" step="0.01" className={`${fieldClass} w-full sm:w-32`} placeholder="Retail price" value={retailPrice} onChange={(e) => setRetailPrice(e.target.value)} />
                        </>
                    )}
                    <input aria-label="Batch number" className={`${fieldClass} w-full sm:w-32`} placeholder="Batch no." value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} />
                    <input aria-label="Expiry date" type="date" className={`${fieldClass} w-full sm:w-40`} value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
                    <button type="button" onClick={resetForm} className="px-2 py-2 text-sm text-[#6f7975] hover:text-[#2D2D2D]">
                        Clear
                    </button>
                </div>
            )}

            {/* Action bar */}
            <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-3 sm:fixed sm:inset-x-0 sm:bottom-0 sm:left-[196px] sm:z-30 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:border-t sm:border-[#e3e6e3] sm:bg-white sm:px-5 sm:py-3">
                <label className="cursor-pointer rounded-md bg-[#2563eb] px-5 text-center py-2.5 text-[15px] text-white transition hover:bg-[#1d4fd8] focus-within:ring-2 focus-within:ring-[#2563eb] focus-within:ring-offset-2">
                    Upload Barcode Image
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="sr-only" />
                </label>
                <input
                    aria-label="Quantity"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Enter Quantity e.g., 10"
                    className={`${fieldClass} w-full py-2.5 sm:w-56 text-[15px]`}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                />
                <button
                    type="submit"
                    disabled={busy}
                    className="rounded-md bg-[#16a34a] px-5 py-2.5 text-[15px] text-white transition hover:bg-[#15803d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {busy ? "Adding..." : "Add to Inventory"}
                </button>
            </form>
        </main>
    );
};

export default Inventory;