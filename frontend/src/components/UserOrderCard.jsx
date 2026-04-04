import React from "react";
import axios from "axios";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { serverUrl } from "../App";

function UserOrderCard({ data }) {
  const navigate = useNavigate()
  const [selectedRating, setSelectedRating] = useState({});

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusColor = {
    pending: "text-blue-600",
    Shipped: "text-purple-600",
    preparing:"text-purple-600",
    Delivered: "text-green-600",
    Cancelled: "text-red-500",
    Returned: "text-orange-500",
  };

    const statusStyle = {
    pending: "bg-blue-100 text-blue-600",
    Shipped: "bg-purple-100 text-purple-600",
    preparing: "bg-purple-100 text-purple-600",
    Delivered: "bg-green-100 text-green-600",
    delivered: "bg-green-100 text-green-600",
    Cancelled: "bg-red-100 text-red-500",
    Returned: "bg-orange-100 text-orange-500",
  };


  const handleRating = async( itemId, rating) => {
    try {
      const result = await axios.post(`${serverUrl}/api/item/rating`, {itemId, rating},{withCredentials:true})
      setSelectedRating(prev=>({...prev, [itemId]:rating}))
    } catch (error) {
      console.log(error)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between border-b pb-2 gap-2">
        <div>
          <p className="font-semibold text-sm sm:text-base">
            order #{data._id.slice(-6)}
          </p>
          <p className="text-xs sm:text-sm text-gray-500">
            Date: {formatDate(data.createdAt)}
          </p>
        </div>

        <div className="text-left sm:text-right">
          {data.paymentMethod=="cod"?<p className="text-xs sm:text-sm text-gray-500">{data.paymentMethod?.toUpperCase()}</p>:<p className="text-xs sm:text-sm text-gray-500">Payment: {data.payment?"true":"false"}</p>}
          <p
            className={`font-bold mb-1 ${
              statusColor[data.shopOrders[0]?.status]
            }`}
          >
            {data.shopOrders[0]?.status}
          </p>
        </div>
      </div>

      {data.shopOrders.map((shopOrder, index) => (
        <div
          className="border rounded-lg p-3 bg-[#fffaf7] space-y-3"
          key={index}
        >
          <p className="text-sm sm:text-base">{shopOrder.shop.name}</p>

          {/* Items */}
          <div className="flex flex-col gap-4">
            {shopOrder.shopOrderItems.map((item, index) => (
              <div
                key={index}
                className="bg-white rounded-xl inset-shadow-sm  shadow-md p-5 mb-2
                           transform transition duration-300
                           hover:scale-[1.02] hover:shadow-xl/30
                           flex flex-col sm:flex-row gap-4 sm:gap-11"
          >
                <div className="w-full sm:w-40 mx-auto sm:mx-0">
                  <img
                    src={item.item.image}
                    alt=""
                    className="w-full h-24 sm:h-28 object-cover rounded border"
                  />
                </div>

                <div className="pt-0 sm:pt-1 text-center sm:text-left">
                  <p className="text-sm font-semibold mt-1">{item.item.name}</p>
                  <p className="text-xs text-gray-500">
                    Qty: {item.quantity} × ₹{item.price}
                  </p>

                  {shopOrder.status=="delivered" && <div className="flex space-x-1 mt-2" >
                    {[1,2,3,4,5].map((star)=>(
                      <button className={`text-lg ${selectedRating[item.item._id]>=star?'text-yellow-400':'text-gray-400'} `} onClick={()=>handleRating(item.item._id,star)} >★</button>
                    ))}
                  </div> }

                </div>
              </div>
            ))}
          </div>

           <div className="flex justify-between items-center text-sm border-t pt-2">
            <p className="font-medium">
              Subtotal: ₹{shopOrder.subtotal}
            </p>
            <span
              className={`px-2 py-1 rounded-full text-xs ${
                statusStyle[shopOrder.status]
              }`}
            >
              {shopOrder.status}
            </span>
          </div>
        </div>
      ))}

      {/* Footer */}
      <div className="flex flex-col sm:flex-row justify-between items-center border-t pt-2 gap-3">
        <p className="font-semibold text-sm sm:text-base">
          Total: ₹{data.totalAmount}
        </p>

        <button
          className="w-full sm:w-auto bg-[#ff4d2d] hover:bg-[#e64526]
                     text-white px-4 py-2 rounded-lg text-sm
                     transition"
                     onClick={()=>navigate(`/track-order/${data._id}`)}
        >
          Track Order
        </button>
      </div>
    </div>
  );
}

export default UserOrderCard;
