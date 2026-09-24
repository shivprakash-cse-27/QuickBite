
import { useDispatch, useSelector } from "react-redux";
import { IoIosArrowRoundBack } from "react-icons/io";
import { data, useNavigate } from "react-router-dom";
import UserOrderCard from "../components/UserOrderCard";
import OwnerOrderCard from "../components/OwnerOrderCard";
import React, { useEffect, useState } from "react";
import { setMyOrders, updateRealtimeOrderStatus } from "../redux/userSlice";
import { useSocket } from "../context/SocketContext";

function MyOrders() {
  const { userData, myOrders } = useSelector(state => state.user);
  const socket = useSocket();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showFilter, setShowFilter] = useState(false);
  // const userState = useSelector((state) => state.user);
// console.log("FULL USER STATE 👉", userState);

//Socket Io
useEffect(() => {
  socket?.on('newOrder',(data) => {
    if(data.shopOrders?.owner._id==userData._id){
      dispatch(setMyOrders([data,...myOrders]))
    }
  })

  socket?.on('update-status',({orderId,shopId,status,userId})=>{
    if(userId==userData._id){
      dispatch(updateRealtimeOrderStatus({orderId,shopId,status}))
    }
  })

  return ()=>{
    socket?.off('newOrder')
    socket?.off('update-status')
  }
}, [socket]);


  return (
    <div className="w-full min-h-screen bg-[#fff9f6] flex justify-center px-4">
      <div className="w-full max-w-[1300px] p-4">
        <div className="flex items-center gap-[20px] mb-6">
          <div className="z-[10]" onClick={() => navigate("/")}>
            <IoIosArrowRoundBack size={35} className="text-[#ff4d2d]" />
          </div>
          <h1 className="text-2xl font-bold text-start">My Orders</h1>
        </div>
        <div className="space-y-6">
          <div className="min-h-screen bg-gray-100 p-6">
      
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500 mb-4">
        My Account <span className="mx-1">{">"}</span>
        <span className="text-blue-600 font-medium">My Orders</span>
      </div>
      <button
  className="md:hidden mb-4 bg-[#ff4d2d] text-white px-4 py-2 rounded-lg"
  onClick={() => setShowFilter(true)}
>
  Filters
</button>

{/* Overlay */}
{showFilter && (
  <div
    className="fixed inset-0 bg-black/40 z-40"
    onClick={() => setShowFilter(false)}
  />
)}

{/* Drawer */}
<div
  className={`fixed top-0 left-0 h-full w-[80%] max-w-[300px] bg-white z-50 p-5 shadow-xl 
  transform transition-transform duration-300
  ${showFilter ? "translate-x-0" : "-translate-x-full"}`}
>
  {/* Header */}
  <div className="flex justify-between items-center mb-4">
    <h2 className="font-bold text-lg">Filters</h2>
    <button onClick={() => setShowFilter(false)}>✕</button>
  </div>

  {/* Order Type */}
  <div className="mb-6">
    <h3 className="font-semibold mb-2">Order Type</h3>
    {[
      "Ordered",
      "Under Process",
      "Shipped",
      "Returned",
      "Cancelled",
      "Delivered",
      "Ready For Pickup",
      "Picked Up",
    ].map((item) => (
      <label key={item} className="flex items-center gap-2 text-sm mb-1">
        <input type="radio" name="orderType" />
        {item}
      </label>
    ))}
  </div>

  {/* Date Filter */}
  <div>
    <h3 className="font-semibold mb-2">Date & Time</h3>
    {["Last 30 Days", "Last 6 months", "Last one year"].map(
      (item) => (
        <label key={item} className="flex items-center gap-2 text-sm mb-1">
          <input type="radio" name="date" />
          {item}
        </label>
      )
    )}
  </div>

  {/* Apply Button */}
  <button
    className="mt-6 w-full bg-[#ff4d2d] text-white py-2 rounded-lg"
    onClick={() => setShowFilter(false)}
  >
    Apply Filters
  </button>
</div>

      <div className="flex gap-6">
        {/* ================= FILTER SECTION ================= */}
        <div className="hidden md:block w-1/4 bg-white rounded-xl shadow-md p-5">
          <h2 className="font-bold text-lg mb-4">Filters</h2>

          {/* Order Type */}
          <div className="mb-6">
            <h3 className="font-semibold mb-2">Order Type</h3>
            {[
              "Ordered",
              "Under Process",
              "Shipped",
              "Returned",
              "Cancelled",
              "Delivered",
              "Ready For Pickup",
              "Picked Up",
            ].map((item) => (
              <label key={item} className="flex items-center gap-2 text-sm mb-1">
                <input type="radio" name="orderType" />
                {item}
              </label>
            ))}
          </div>

          {/* Date Filter */}
          <div>
            <h3 className="font-semibold mb-2">Date & Time</h3>
            {["Last 30 Days", "Last 6 months", "Last one year"].map(
              (item) => (
                <label key={item} className="flex items-center gap-2 text-sm mb-1">
                  <input type="radio" name="date" />
                  {item}
                </label>
              )
            )}
          </div>
        </div>

        {/* ================= ORDER LIST SECTION ================= */}
         <div className="w-full flex flex-col gap-4">
    {myOrders?.map((order, index) =>
      userData.role === "user" ? (
        <UserOrderCard data={order} key={index} />
      ) : userData.role === "owner" ? (
        <OwnerOrderCard data={order} key={index} />
      ) : null
    )}
  </div>

      </div>
    </div>
        </div>
      </div>
    </div>
  );
}

export default MyOrders;
