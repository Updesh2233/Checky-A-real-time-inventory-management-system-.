import React, { useEffect, useState } from "react";
import { API_URL } from "../config";

const Restocking = () => {
    const [items, setItems] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`${API_URL}/getRestock`)
            .then(async (response) => {
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || "Unable to load restocking suggestions.");
                if (!Array.isArray(data)) throw new Error("The restocking response was invalid.");
                setItems(data);
            })
            .catch((fetchError) => setError(fetchError.message))
            .finally(() => setLoading(false));
    }, []);

    return (
        <main className="mx-auto min-h-screen max-w-[1180px] px-4 py-6 sm:px-8">
            <h1 className="text-2xl font-bold text-[#202625]">Restocking</h1>
            <p className="mt-1 text-sm text-[#7a8580]">Products below their individual reorder thresholds.</p>
            {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                {loading ? (
                    <p className="text-[#7a8580]">Loading restocking suggestions...</p>
                ) : items.length > 0 ? (
                    items.map((item) => (
                        <article key={item._id} className="flex items-center gap-4 rounded-2xl border border-[#e2e6e3] bg-white p-4 shadow-sm">
                            {item.Image ? <img src={item.Image} alt={item.Name} className="h-20 w-20 rounded-xl object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-[#eef3ef] text-3xl">📦</div>}
                            <div className="min-w-0 flex-1">
                                <h2 className="truncate font-bold text-[#303936]">{item.Name || "Product"}</h2>
                                <p className="mt-1 text-sm text-[#77827e]">GTIN: {item.GTIN}</p>
                                <p className="text-sm text-[#77827e]">Reorder at: {item.ReorderThreshold ?? 10}</p>
                                <p className="text-sm text-[#77827e]">Supplier: {item.Supplier?.Name || "Not assigned"}</p>
                            </div>
                            <p className="rounded-lg bg-[#fff1ee] px-3 py-2 font-bold text-[#a84f43]">Qty: {item.Quantity}</p>
                        </article>
                    ))
                ) : (
                    <p className="text-[#7a8580]">No items need restocking.</p>
                )}
            </div>
        </main>
    );
};

export default Restocking;