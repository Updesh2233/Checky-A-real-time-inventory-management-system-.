import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import NavBar from "./Components/navBar";
import Billing from "./Components/Billing";
import Receipt from "./Components/Receipt";
import Inventory from "./Components/Inventory";
import FlashSale from "./Components/FlashSale";
import Restocking from "./Components/Restocking";

const App = () => {
  return (
    <Router>
      <div className="min-h-screen bg-[#f4f6f5] text-[#252b29]">
        <NavBar />
        <main className="pb-[72px] sm:ml-[196px] sm:pb-0">
          <Routes>
            <Route path="/" element={<Navigate to="/billing" />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/receipt" element={<Receipt />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/flash-sale" element={<FlashSale />} />
            <Route path="/restocking" element={<Restocking />} />
            <Route path="*" element={<Navigate to="/billing" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
