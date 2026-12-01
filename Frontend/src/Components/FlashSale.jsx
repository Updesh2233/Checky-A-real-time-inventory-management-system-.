
import React, { useEffect, useState } from "react";
import { FiClock, FiDollarSign, FiPackage, FiRefreshCw, FiTag } from "react-icons/fi";
import { API_URL } from "../config";

const FlashSale = () => {
    const [products, setProducts] = useState([]);
    const [updatedPrices, setUpdatedPrices] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [savingGTIN, setSavingGTIN] = useState("");
    const [savedGTIN, setSavedGTIN] = useState("");

    const fetchExpiringProducts = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(`${API_URL}/getExpired`);
            if (!response.ok) throw new Error("Unable to load expiring products.");
            const data = await response.json();
            setProducts(Array.isArray(data) ? data : []);
        } catch (fetchError) {
            setError(fetchError.message || "Unable to connect to the inventory service.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExpiringProducts();
    }, []);

    const handlePriceChange = (GTIN, value) => {
        setUpdatedPrices((prev) => ({ ...prev, [GTIN]: value }));
        setSavedGTIN("");
    };

    const updatePrice = async (GTIN) => {
        const price = Number(updatedPrices[GTIN]);
        if (!price || price < 0) return;

        setSavingGTIN(GTIN);
        try {
            const response = await fetch(`${API_URL}/updateDiscount`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    GTIN,
                    FlashPrice: price,
                }),
            });

            const result = await response.json();
            if (response.ok) {
                setProducts((previousProducts) => previousProducts.map((item) => (
                    item.GTIN === GTIN ? { ...item, FlashPrice: price } : item
                )));
                setSavedGTIN(GTIN);
            } else {
                setError(result.message || "Could not update this price.");
            }
        } catch (updateError) {
            setError(updateError.message || "Could not update this price.");
        } finally {
            setSavingGTIN("");
        }
    };

    const pricedProducts = products.filter((item) => Number(item.FlashPrice) > 0).length;

    return (
        <main className="min-h-screen px-4 py-5 text-[#24333a] sm:px-7 lg:px-8">
            <h1 className="mb-4 text-[21px] font-semibold text-[#2D2D2D] md:text-[20px]">Flash Sale - Expiring Soon</h1>
            <section className="relative overflow-hidden rounded-[24px] bg-[#087e82] px-6 py-7 text-white sm:px-8 sm:py-8">
                <div className="relative z-10 max-w-2xl">
                    <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#cfe9e7]"><FiTag /> Live pricing</div>
                    <h2 className="max-w-xl text-[26px] font-bold leading-[1.2] sm:text-[32px]">Turn soon-to-expire stock into today&apos;s best offers.</h2>
                    <p className="mt-3 max-w-lg text-sm leading-6 text-[#d0e6e4]">Review products approaching their expiry date and set a flash price before they leave your shelves.</p>
                </div>
                <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full border-[28px] border-[#f6c66a]/20" />
                <div className="absolute -bottom-28 right-32 h-48 w-48 rounded-full bg-[#FF6F61]/30" />
            </section>

            <section className="mt-5 grid grid-cols-3 gap-3">
                <div className="flex items-center gap-4 rounded-2xl border border-[#e2e6df] bg-white p-4 shadow-sm"><span className="rounded-xl bg-[#fff2d7] p-3 text-[#c57e19]"><FiClock /></span><div><p className="text-xs text-[#78817c]">Expiring soon</p><p className="text-2xl font-bold">{products.length}</p></div></div>
                <div className="flex items-center gap-4 rounded-2xl border border-[#e2e6df] bg-white p-4 shadow-sm"><span className="rounded-xl bg-[#E0F2F1] p-3 text-[#00897B]"><FiDollarSign /></span><div><p className="text-xs text-[#78817c]">Prices set</p><p className="text-2xl font-bold">{pricedProducts}</p></div></div>
                <div className="flex items-center gap-4 rounded-2xl border border-[#e2e6df] bg-white p-4 shadow-sm"><span className="rounded-xl bg-[#fce5df] p-3 text-[#c35e4d]"><FiPackage /></span><div><p className="text-xs text-[#78817c]">Needs attention</p><p className="text-2xl font-bold">{products.length - pricedProducts}</p></div></div>
            </section>

            <div className="mb-4 mt-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF6F61]">Action queue</p><h2 className="mt-1 text-2xl font-bold">Products to price</h2></div>
                <button onClick={fetchExpiringProducts} className="flex w-fit items-center gap-2 rounded-xl border border-[#d7ded8] bg-white px-4 py-2 text-sm font-semibold text-[#45615b] transition hover:border-[#28766b] hover:text-[#28766b]"><FiRefreshCw /> Refresh list</button>
            </div>

            {error && <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-[#f2c5bc] bg-[#fff4f1] px-4 py-3 text-sm text-[#a94738]"><span>{error}</span><button onClick={fetchExpiringProducts} className="font-bold underline">Retry</button></div>}

            {loading ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-[#e4e8e3]" />)}</div>
            ) : products.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#cbd5cd] bg-white px-6 py-16 text-center"><FiPackage className="mx-auto mb-3 text-4xl text-[#8ba099]" /><h2 className="text-lg font-bold">Your shelves are clear</h2><p className="mt-1 text-sm text-[#78817c]">There are no products approaching expiry right now.</p></div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-2">
                    {products.map((item) => {
                        const price = updatedPrices[item.GTIN] ?? "";
                        const hasValidPrice = Number(price) > 0;
                        return <article key={item.GTIN} className="overflow-hidden rounded-2xl border border-[#e1e6df] bg-white shadow-sm">
                            <div className="relative flex h-44 items-center justify-center bg-[#f0f3ef]">
                                {item.Image ? <img src={item.Image} alt={item.Name} className="h-full w-full object-cover" /> : <span className="text-7xl">{item.Name?.toLowerCase().includes("milk") ? "🥛" : item.Name?.toLowerCase().includes("bread") ? "🍞" : item.Name?.toLowerCase().includes("biscuit") ? "🍪" : "📦"}</span>}
                                <span className="absolute right-3 top-3 rounded-md bg-[#FF6F61] px-3 py-1 text-xs font-bold text-white">SAVE 30%</span>
                            </div>
                            <div className="p-5"><div><h3 className="text-lg font-bold">{item.Name}</h3><p className="mt-1 text-sm text-[#78817c]">Expires: {item.ExpiryDate}</p></div>
                                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f5f7f3] px-3 py-2"><span className="text-xs text-[#78817c]">Current flash price</span><strong>{item.FlashPrice ? `₹${item.FlashPrice}` : "Not set"}</strong></div>
                                <div className="mt-3 flex gap-2"><div className="relative flex-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#89938c]">₹</span><input type="number" min="0.01" step="0.01" placeholder="New price" value={price} onChange={(event) => handlePriceChange(item.GTIN, event.target.value)} className="w-full rounded-xl border border-[#d7ded8] bg-white py-3 pl-7 pr-3 text-sm outline-none transition focus:border-[#00897B] focus:ring-2 focus:ring-[#00897B]/15" /></div><button disabled={!hasValidPrice || savingGTIN === item.GTIN} onClick={() => updatePrice(item.GTIN)} className="rounded-xl bg-[#FF6F61] px-4 text-sm font-bold text-white transition hover:bg-[#e85c50] disabled:cursor-not-allowed disabled:opacity-45">{savingGTIN === item.GTIN ? "Saving" : savedGTIN === item.GTIN ? "Saved" : "Set price"}</button></div>
                            </div></article>;
                    })}
                </div>
            )}
        </main>
    );
};

export default FlashSale;
