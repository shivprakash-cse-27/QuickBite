import axios from "axios";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { serverUrl } from "../App";
import { IoIosArrowRoundBack } from "react-icons/io";
import DeliveryBoyTracking from "../components/DeliveryBoyTracking";
import { useSocket } from "../context/SocketContext";


const TrackOrderPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [currentOrder, setCurrentOrder] = useState();
  const socket = useSocket();
  const [liveLocation, setLiveLocation] = useState({});
  const [routes, setRoutes] = useState({});

  const handleGetOrder = async () => {
    try {
      const result = await axios.get(
        `${serverUrl}/api/order/get-order-by-id/${orderId}`,
        { withCredentials: true }
      );
      setCurrentOrder(result.data);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchRouteForShop = async (shopId, boyCoords) => {
    try {
      const params = new URLSearchParams();
      if (boyCoords?.lat && boyCoords?.lon) {
        params.append("deliveryBoyLat", boyCoords.lat);
        params.append("deliveryBoyLon", boyCoords.lon);
      }
      if (currentOrder?.deliveryAddress?.latitude && currentOrder?.deliveryAddress?.longitude) {
        params.append("customerLat", currentOrder.deliveryAddress.latitude);
        params.append("customerLon", currentOrder.deliveryAddress.longitude);
      }
      const queryString = params.toString() ? `?${params.toString()}` : "";
      const result = await axios.get(
        `${serverUrl}/api/order/route/${orderId}/${shopId}${queryString}`,
        { withCredentials: true }
      );
      if (result.data?.success) {
        setRoutes((prev) => ({
          ...prev,
          [shopId]: result.data,
        }));
      }
    } catch (error) {
      console.log("Fetch delivery route error:", error.response?.data?.message || error.message);
    }
  };

  // Listen for live delivery location and order status updates via Socket.IO
  useEffect(() => {
    if (!socket) return;
    const handleLocationUpdate = ({ deliveryBoyId, latitude, longitude }) => {
      setLiveLocation((prev) => ({
        ...prev,
        [deliveryBoyId]: { lat: latitude, lon: longitude },
      }));

      // Recalculate route when delivery boy moves during "preparing"
      if (currentOrder?.shopOrders) {
        currentOrder.shopOrders.forEach((so) => {
          const assignedId = so.assignedDeliveryBoy?._id || so.assignedDeliveryBoy;
          const shopId = so.shop?._id || so.shop;
          if (so.status === "preparing" && String(assignedId) === String(deliveryBoyId) && shopId) {
            fetchRouteForShop(shopId, { lat: latitude, lon: longitude });
          }
        });
      }
    };

    const handleStatusUpdate = ({ orderId: updatedOrderId, shopId: updatedShopId }) => {
      if (String(updatedOrderId) === String(orderId)) {
        if (updatedShopId) {
          setRoutes((prev) => {
            const next = { ...prev };
            delete next[updatedShopId];
            return next;
          });
        } else {
          setRoutes({});
        }
        handleGetOrder();
      }
    };

    socket.on("updateDeliveryLocation", handleLocationUpdate);
    socket.on("update-status", handleStatusUpdate);

    return () => {
      socket.off("updateDeliveryLocation", handleLocationUpdate);
      socket.off("update-status", handleStatusUpdate);
    };
  }, [socket, currentOrder, orderId]);

  useEffect(() => {
    handleGetOrder();
  }, [orderId]);

  useEffect(() => {
    if (currentOrder?.shopOrders) {
      currentOrder.shopOrders.forEach((so) => {
        const shopId = so.shop?._id || so.shop;
        if (shopId && (!routes[shopId] || routes[shopId].status !== so.status)) {
          const assignedId = so.assignedDeliveryBoy?._id || so.assignedDeliveryBoy;
          const boyLocation = assignedId ? liveLocation[assignedId] : null;
          fetchRouteForShop(shopId, boyLocation);
        }
      });
    }
  }, [currentOrder]);

  return (
    <div className="max-w-4xl mx-auto p-4 flex flex-col gap-6">
      <div
        className="relative flex items-center gap-4 top-[20px] left-[20px] z-[10px] mb-[10px] "
        onClick={() => navigate("/")}
      >
        <IoIosArrowRoundBack size={35} className="text-[#ff4d2d]" />
        <h1 className="text-2xl font-bold md:text-center ">Track Order</h1>
      </div>

      {currentOrder?.shopOrders?.map((shopOrder, index) => (
        <div
          className="bg-white p-4 rounded-2xl shadow-md border border-orange-100 space-y-4"
          key={index}
        >
          <div>
            <p className="text-lg font-bold mb-2 text-[#ff4d2d]">
              {shopOrder.shop.name}
            </p>

            <p className="font-semibold">
              <span>Items:</span>{" "}
              {shopOrder.shopOrderItems?.map((i) => i.name).join(", ")}
            </p>

            <p>
              <span className="font-semibold">Subtotal:</span>{" "}
              {shopOrder.subtotal}
            </p>
            <p className="mt-2">
              <span className="font-semibold">Delivery address:</span>{" "}
              {currentOrder.deliveryAddress?.text}
            </p>

            {/* Dijkstra Route Info */}
            {routes[shopOrder.shop?._id] && routes[shopOrder.shop?._id].distance && (
              <div className="mt-3 p-3 bg-orange-50 rounded-xl border border-orange-100 text-xs text-gray-700 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[#ff4d2d] flex items-center gap-1">
                    🛣️ Dijkstra Shortest Route ({routes[shopOrder.shop?._id].routeType === "deliveryBoyToShop" ? "Delivery Boy ➔ Shop" : "Shop ➔ Customer"}):
                  </span>
                  <span className="font-semibold text-gray-800 bg-white px-2 py-0.5 rounded shadow-sm border border-orange-200">
                    {routes[shopOrder.shop?._id].distance} {routes[shopOrder.shop?._id].unit}
                  </span>
                </div>
                <p className="text-gray-600 font-medium">
                  Path: {routes[shopOrder.shop?._id].path?.join(" ➔ ")}
                </p>
              </div>
            )}
          </div>

          {shopOrder.status !== "delivered" ? (
            <>
              {shopOrder.assignedDeliveryBoy ? (
                <>
                  <div className="text-sm text-gray-700">
                    <p className="font-semibold">
                      <span>Delivery Boy Name:</span>{" "}
                      {shopOrder.assignedDeliveryBoy.fullName}
                    </p>

                    <p className="font-semibold">
                      <span>Delivery Boy Contact No.:</span>{" "}
                      {shopOrder.assignedDeliveryBoy.mobile}
                    </p>
                  </div>
                </>
              ) : (
                <p className="font-semibold text-orange-600">
                  {shopOrder.status === "preparing"
                    ? "Waiting for delivery boy to accept"
                    : "Delivery Boy is not assigned yet."}
                </p>
              )}
            </>
          ) : (
            <p className="text-green-600 font-semibold text-lg">Delivered</p>
          )}

          {(shopOrder.assignedDeliveryBoy && shopOrder.status!=="delivered") && (
            <div className="h-[400px] w-full rounded-2xl overflow-hidden shadow-md">
              <DeliveryBoyTracking
                data={{
                  deliveryBoyLocation: liveLocation[shopOrder.assignedDeliveryBoy._id] || {
                    lat: shopOrder.assignedDeliveryBoy.location?.coordinates?.[1] || 0,
                    lon: shopOrder.assignedDeliveryBoy.location?.coordinates?.[0] || 0,
                  },
                  customerLocation: {
                    lat: currentOrder.deliveryAddress?.latitude,
                    lon: currentOrder.deliveryAddress?.longitude,
                  },
                  shopLocation: {
                    lat: shopOrder.shop?.location?.coordinates?.[1],
                    lon: shopOrder.shop?.location?.coordinates?.[0],
                  },
                  shopName: shopOrder.shop?.name,
                  routeType: routes[shopOrder.shop?._id]?.routeType,
                  routeCoordinates: routes[shopOrder.shop?._id]?.coordinates || [],
                  routeDistance: routes[shopOrder.shop?._id]?.distance,
                  routeUnit: routes[shopOrder.shop?._id]?.unit,
                  path: routes[shopOrder.shop?._id]?.path,
                }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default TrackOrderPage;
