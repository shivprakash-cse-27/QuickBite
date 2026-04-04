import React from "react";
import { FaMinus, FaPlus, FaTrashAlt } from "react-icons/fa";
import { removeCartItem, updateQuantity } from "../redux/userSlice";
import { useDispatch } from "react-redux";

function CartItemCart({ data }) {
  const dispatch = useDispatch();

  const handleIncrease = (id, qty) => {
    dispatch(updateQuantity({ id, quantity: qty + 1 }));
  };

  const handleDecrease = (id, qty) => {
    if (qty > 1) {
      dispatch(updateQuantity({ id, quantity: qty - 1 }));
    } else {
      dispatch(removeCartItem(id));
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 
                    bg-white/90 backdrop-blur border border-gray-200 
                    rounded-2xl p-4 shadow-sm hover:shadow-md transition duration-300">

      {/* Left Section */}
      <div className="flex items-center gap-4 w-full sm:w-auto">
        <img
          src={data.image}
          alt=""
          className="w-20 h-20 object-cover rounded-xl border shadow-sm"
        />

        <div>
          <h1 className="font-semibold text-gray-800 text-sm sm:text-base">
            {data.name}
          </h1>

          <p className="text-xs text-gray-500 mt-1">
            ₹{data.price} × {data.quantity}
          </p>

          <p className="font-bold text-lg text-gray-900 mt-1">
            ₹{data.price * data.quantity}
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center justify-between w-full sm:w-auto gap-4">

        {/* Quantity Controller */}
        <div className="flex items-center bg-gray-100 rounded-full px-2 py-1 gap-2 shadow-inner">
          <button
            onClick={() => handleDecrease(data.id, data.quantity)}
            className="p-2 rounded-full hover:bg-white transition"
          >
            <FaMinus size={10} />
          </button>

          <span className="px-2 font-medium text-sm">
            {data.quantity}
          </span>

          <button
            onClick={() => handleIncrease(data.id, data.quantity)}
            className="p-2 rounded-full hover:bg-white transition"
          >
            <FaPlus size={10} />
          </button>
        </div>

        {/* Delete Button */}
        <button
          onClick={() => dispatch(removeCartItem(data.id))}
          className="p-2 bg-red-100 text-red-500 rounded-full 
                     hover:bg-red-200 hover:scale-110 transition"
        >
          <FaTrashAlt size={16} />
        </button>
      </div>
    </div>
  );
}

export default CartItemCart;