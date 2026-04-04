import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function OrderPlaced() {
  const [animate, setAnimate] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setAnimate(true);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fff7f2]">
      <div
        className={`bg-transparent text-center transition-all duration-700 ${
          animate ? "opacity-100 scale-100" : "opacity-0 scale-90"
        }`}
      >
        {/* Check Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center animate-bounce">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Order Placed!</h1>

        {/* Description */}
        <p className="text-gray-500 max-w-sm mx-auto mb-6">
          Thank you for your purchase. Your order is being prepared. You can
          track your order status in the{" "}
          <span className="font-medium text-gray-700">“My Orders”</span>{" "}
          section.
        </p>

        {/* Button */}
        <button
          className="bg-[#ff4d2d] text-white px-6 py-3 rounded-lg font-medium
          transition-all duration-300 hover:bg-orange-600 hover:scale-105 active:scale-95 shadow-md"
          onClick={() => navigate("/my-orders")}
        >
          Back to my orders
        </button>
      </div>
    </div>
  );
}
