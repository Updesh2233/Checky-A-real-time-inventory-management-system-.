import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MdNotificationsNone, MdOutlineReceiptLong, MdOutlineInventory2, MdOutlineSettingsBackupRestore } from "react-icons/md";
import { PiLightning } from "react-icons/pi";
import { API_URL } from "../config";

const NavBar = () => {
    const location = useLocation();
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(true);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notificationsError, setNotificationsError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadNotifications = async () => {
            try {
                const [restockResponse, expiryResponse] = await Promise.all([
                    fetch(`${API_URL}/getRestock`),
                    fetch(`${API_URL}/getExpired`)
                ]);

                if (!restockResponse.ok || !expiryResponse.ok) {
                    throw new Error("Unable to load notifications.");
                }

                const [restockItems, expiringItems] = await Promise.all([
                    restockResponse.json(),
                    expiryResponse.json()
                ]);

                if (!Array.isArray(restockItems) || !Array.isArray(expiringItems)) {
                    throw new Error("The notification response was invalid.");
                }

                if (isMounted) {
                    setNotifications([
                        ...expiringItems.map((item) => ({
                            id: `expiry-${item._id}`,
                            title: item.Name || "Product",
                            message: `Expiry date: ${item.ExpiryDate}`,
                            path: "/flash-sale",
                            type: "Expiry"
                        })),
                        ...restockItems.map((item) => ({
                            id: `restock-${item._id}`,
                            title: item.Name || "Product",
                            message: `Low stock: ${item.Quantity} remaining`,
                            path: "/restocking",
                            type: "Restock"
                        }))
                    ]);
                    setNotificationsError("");
                    setNotificationsLoading(false);
                }
            } catch (error) {
                if (isMounted) {
                    setNotificationsError(error.message || "Unable to load notifications.");
                    setNotificationsLoading(false);
                }
            }
        };

        loadNotifications();
        const refreshInterval = window.setInterval(loadNotifications, 60_000);

        return () => {
            isMounted = false;
            window.clearInterval(refreshInterval);
        };
    }, []);

    const menuItems = [
        { name: "Billing", path: "/billing", icon: <MdOutlineReceiptLong className="text-3xl" /> },
        { name: "Inventory", path: "/inventory", icon: <MdOutlineInventory2 className="text-3xl" /> },
        { name: "Flash Sale", path: "/flash-sale", icon: <PiLightning className="text-3xl" /> },
        { name: "Restocking", path: "/restocking", icon: <MdOutlineSettingsBackupRestore className="text-3xl" /> }
    ];

    return (
        <>
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-[196px] flex-col border-r border-[#dedfdd] bg-white px-4 py-4 sm:flex">
                <Link to="/billing" className="flex items-center gap-1 px-1">
                    <img src="/FinalLogo.png" alt="Checky" className="h-12 w-12 object-contain" />
                    <span className="text-[25px] font-bold tracking-tight text-[#202625]">Checky</span>
                </Link>
                <div className="mt-4 border-t border-[#dfe2df]" />
                <nav className="mt-3 space-y-1">
                    {menuItems.map(item => (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[15px] font-semibold transition ${location.pathname === item.path ? "bg-[#e7f3f0] text-[#00695c]" : "text-[#69736f] hover:bg-[#f5f7f5]"}`}
                        >
                            {item.icon}
                            {item.name}
                        </Link>
                    ))}
                </nav>
                <div className="relative mt-1">
                    <button
                        type="button"
                        onClick={() => setNotificationsOpen((open) => !open)}
                        aria-expanded={notificationsOpen}
                        aria-label={`Notifications${notifications.length ? `, ${notifications.length} active` : ""}`}
                        className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] font-semibold transition ${
                            notificationsOpen ? "bg-[#E0F2F1] text-[#00695C]" : "text-[#6f7975] hover:bg-[#f4f7f5]"
                        }`}
                    >
                        <MdNotificationsNone className="text-3xl" />
                        Notifications
                        {notifications.length > 0 && (
                            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF6F61] px-1 text-xs font-bold text-white">
                                {notifications.length > 99 ? "99+" : notifications.length}
                            </span>
                        )}
                    </button>
                    {notificationsOpen && (
                        <section
                            aria-label="Notifications"
                            className="absolute left-full top-0 z-50 ml-3 w-80 overflow-hidden rounded-xl border border-[#d8d9d4] bg-white shadow-xl"
                        >
                            <div className="flex items-center justify-between border-b border-[#edf0ed] px-4 py-3">
                                <h2 className="font-bold text-[#2D2D2D]">Notifications</h2>
                                <span className="text-xs text-[#6f7975]">{notifications.length} active</span>
                            </div>
                            {notificationsError ? (
                                <p role="alert" className="px-4 py-5 text-sm text-[#b42318]">{notificationsError}</p>
                            ) : notificationsLoading ? (
                                <p className="px-4 py-5 text-sm text-[#6f7975]">Loading notifications...</p>
                            ) : notifications.length === 0 ? (
                                <p className="px-4 py-5 text-sm text-[#6f7975]">You’re all caught up.</p>
                            ) : (
                                <ul className="max-h-80 overflow-y-auto">
                                    {notifications.map((notification) => (
                                        <li key={notification.id} className="border-b border-[#edf0ed] last:border-0">
                                            <Link
                                                to={notification.path}
                                                onClick={() => setNotificationsOpen(false)}
                                                className="block px-4 py-3 transition-colors hover:bg-[#f7f9f7]"
                                            >
                                                <span className={`text-xs font-bold ${notification.type === "Expiry" ? "text-[#c35e4d]" : "text-[#00695C]"}`}>
                                                    {notification.type}
                                                </span>
                                                <p className="mt-1 truncate text-sm font-semibold text-[#2D2D2D]">{notification.title}</p>
                                                <p className="text-xs text-[#6f7975]">{notification.message}</p>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}
                </div>
                <div className="mt-auto border-t border-[#edf0ed] pt-4">
                    <div className="flex items-center gap-3 px-1">
                        <img src="/storeIcon.png" alt="Store" className="h-12 w-12 rounded-full object-cover" />
                        <div><p className="font-semibold text-[#2D2D2D]">Store Name</p><p className="text-sm text-[#8a928e]">Store profile</p></div>
                    </div>
                </div>
            </aside>

            <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dde3df] bg-white px-2 pb-[env(safe-area-inset-bottom)] sm:hidden">
                <div className="grid grid-cols-4 py-2">
                    {menuItems.map((item) => (
                        <Link key={item.name} to={item.path} className={`flex flex-col items-center gap-1 text-xs ${location.pathname === item.path ? "text-[#0f8b7d]" : "text-[#8a9490]"}`}>
                            <span className="text-2xl">{item.icon}</span>
                            <span>{item.name}</span>
                        </Link>
                    ))}
                </div>
            </nav>
        </>
    );
};

export default NavBar;
