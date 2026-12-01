import React from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useLocation, useNavigate } from "react-router-dom";

const Receipt = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const bill = state?.bill;

    if (!bill || !Array.isArray(bill.items)) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
                <section className="rounded-2xl bg-white p-8 text-center shadow-sm">
                    <h1 className="text-2xl font-bold text-[#202625]">Bill unavailable</h1>
                    <p className="mt-3 text-[#69736f]">Start a checkout from Billing to view its receipt and QR code.</p>
                    <button onClick={() => navigate("/billing")} className="mt-6 rounded-lg bg-[#00897b] px-5 py-3 font-semibold text-white hover:bg-[#00695c]">
                        Go to Billing
                    </button>
                </section>
            </main>
        );
    }

    const qrValue = JSON.stringify({ cart: bill });

    return (
        <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-[#00897b]">Checkout complete</p>
                    <h1 className="mt-1 text-2xl font-bold text-[#202625]">Bill and QR code</h1>
                </div>
                <button onClick={() => navigate("/billing")} className="rounded-lg border border-[#cbd5d1] bg-white px-4 py-2.5 font-semibold text-[#45534f] hover:bg-[#f5f7f5]">
                    New sale
                </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
                <section className="rounded-2xl border border-[#e2e6e3] bg-white p-5 shadow-sm sm:p-7">
                    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#d6ddda] pb-5">
                        <div>
                            <p className="text-xl font-bold tracking-wide text-[#202625]">CHECKY</p>
                            <p className="mt-1 text-sm text-[#69736f]">Inventory bill</p>
                        </div>
                        <div className="text-right text-sm text-[#69736f]">
                            <p className="font-semibold text-[#303936]">{bill.billId}</p>
                            <p>{new Date(bill.createdAt).toLocaleString()}</p>
                        </div>
                    </header>

                    <div className="divide-y divide-[#edf0ee]">
                        {bill.items.map((item, index) => (
                            <article key={`${item.GTIN}-${index}`} className="py-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h2 className="font-semibold text-[#303936]">{item.Name}</h2>
                                        <p className="mt-1 text-xs text-[#77827e]">GTIN: {item.GTIN}</p>
                                        <p className="mt-1 text-sm text-[#69736f]">
                                            Expires: {item.expiryDate || "Not available"}
                                            {item.BatchNumber ? ` · Batch: ${item.BatchNumber}` : ""}
                                            {item.LotNumber ? ` · Lot: ${item.LotNumber}` : ""}
                                        </p>
                                        <p className="mt-1 text-xs text-[#77827e]">Stock after sale: {item.stockRemaining}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold text-[#303936]">₹{(item.Price * item.quantity).toFixed(2)}</p>
                                        <p className="text-sm text-[#69736f]">{item.quantity} × ₹{item.Price}</p>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>

                    <footer className="border-t border-[#dfe5e1] pt-4 text-right">
                        <p className="text-sm text-[#69736f]">Items: {bill.items.reduce((count, item) => count + item.quantity, 0)}</p>
                        <p className="mt-1 text-2xl font-bold text-[#202625]">Total: ₹{bill.final_price.toFixed(2)} {bill.currency}</p>
                    </footer>
                </section>

                <section className="flex flex-col items-center self-start rounded-2xl border border-[#e2e6e3] bg-white p-5 text-center shadow-sm sm:p-7">
                    <h2 className="text-lg font-bold text-[#303936]">Bill QR code</h2>
                    <p className="mt-1 max-w-[260px] text-sm text-[#69736f]">Includes product codes, quantities, prices, remaining stock, batch details, and expiry dates.</p>
                    <div className="mt-4 rounded-xl border border-[#edf0ee] p-3">
                        <QRCodeCanvas value={qrValue} size={280} level="M" includeMargin />
                    </div>
                    <p className="mt-4 font-semibold text-[#00695c]">Scan the QR code with checky</p>
                </section>
            </div>
        </main>
    );
};

export default Receipt;
