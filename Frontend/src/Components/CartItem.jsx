const CartItem = ({ item }) => {
    return (
        <div className="flex w-full items-center gap-4 rounded-xl border border-[#e2e6e3] bg-white p-3 shadow-sm">
            {item.Image ? <img src={item.Image} alt={item.Name} className="h-20 w-20 rounded-lg object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-lg bg-[#edf5f1] text-3xl">📦</span>}
            <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-semibold">{item.Name}</h2>
                <p className="text-sm text-[#77827e]">Expiry: {item.expiryDate || "Not available"}</p>
            </div>
            <div className="text-right"><p className="font-bold text-[#303936]">₹{item.Price}</p><p className="text-sm text-[#77827e]">Qty: {item.quantity}</p></div>
        </div>
    );
};

export default CartItem;