import DeliveryAssignment from "../models/deliveryAssignment.model.js";
import Order from "../models/order.model.js";
import Item from "../models/item.models.js";
import Shop from "../models/shop.model.js";
import User from "../models/user.models.js";
import { sendDeliveryOtpMail } from "../utils/mail.js";
import Razorpay from "razorpay";
import dotenv from "dotenv";
import {
  calculateDeliveryBoyToShopRoute,
  calculateShopToCustomerRoute,
  calculateDeliveryRoute,
} from "../services/roadGraph.js";
dotenv.config();

let instance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

//placeOrder
export const placeOrder = async (req, res) => {
  try {
    const { cartItems, paymentMethod, deliveryAddress, totalAmount } = req.body;

    if (cartItems.length == 0 || !cartItems) {
      return res.status(400).json({ message: "cart is empty" });
    }

    if (
      !deliveryAddress.text ||
      !deliveryAddress.latitude ||
      !deliveryAddress.longitude
    ) {
      return res.status(400).json({ message: "send complete deliveryAddress" });
    }

    const groupItemsByShop = {}; //store the shop id for item
    // cartItems loop & dived Shop Items
    cartItems.forEach((item) => {
      const shopId = item.shop?._id ? item.shop._id : item.shop;
      if (!groupItemsByShop[shopId]) {
        groupItemsByShop[shopId] = [];
      }
      groupItemsByShop[shopId].push(item);
    });

    const shopOrders = await Promise.all(
      Object.keys(groupItemsByShop).map(async (shopId) => {
        const shop = await Shop.findById(shopId).populate("owner");
        if (!shop) {
          return res.status(400).json({ message: "shop not found" });
        }

        const items = groupItemsByShop[shopId];

        const subtotal = items.reduce(
          (sum, i) => sum + Number(i.price) * Number(i.quantity),
          0
        );

        return {
          shop: shop._id,
          owner: shop.owner?._id || shop.owner,
          subtotal,
          shopOrderItems: items.map((i) => ({
            item: i.id || i._id,
            price: i.price,
            quantity: i.quantity,
            name: i.name,
          })),
        };
      })
    );

    //Razorpay online Place
    if (paymentMethod == "online") {
      let razorOrder;
      try {
        razorOrder = await instance.orders.create({
          amount: Math.round(totalAmount * 100),
          currency: "INR",
          receipt: `receipt_${Date.now()}`,
        });
      } catch (rzpErr) {
        console.error("Razorpay order creation failed:", rzpErr);
        const rzpMessage = rzpErr?.error?.description || rzpErr?.message || "Authentication failed. Please check Razorpay keys.";
        return res.status(400).json({
          message: `Razorpay error: ${rzpMessage}`,
        });
      }

      const newOrder = await Order.create({
        user: req.userId,
        paymentMethod,
        deliveryAddress,
        totalAmount,
        shopOrders,
        razorpayOrderId: razorOrder.id,
        payment: false,
      });

      return res.status(200).json({
        razorOrder,
        orderId: newOrder._id,
      });
    }

    //COD  OrderCreate and Place
    const newOrder = await Order.create({
      user: req.userId,
      paymentMethod,
      deliveryAddress,
      totalAmount,
      shopOrders,
    });

    await newOrder.populate(
      "shopOrders.shopOrderItems.item",
      "name image price"
    );
    await newOrder.populate("shopOrders.shop", "name");
    await newOrder.populate("shopOrders.owner", "name socketId ");
    await newOrder.populate("user", "name email mobile ");

    //Socket io
    const io = req.app.get("io");
    if (io) {
      newOrder.shopOrders.forEach((shopOrder) => {
        const ownerSocketId = shopOrder.owner.socketId;
        if (ownerSocketId) {
          io.to(ownerSocketId).emit("newOrder", {
            _id: newOrder._id,
            paymentMethod: newOrder.paymentMethod,
            user: newOrder.user,
            shopOrders: shopOrder,
            createdAt: newOrder.createdAt,
            deliveryAddress: newOrder.deliveryAddress,
            payment: newOrder.payment,
          });
        }
      });
    }

    return res.status(201).json(newOrder);
  } catch (error) {
    const errorMsg =
      error?.error?.description ||
      error?.message ||
      (typeof error === "object" ? JSON.stringify(error) : String(error));
    return res.status(500).json({ message: `place order error: ${errorMsg}` });
  }
};

//Verify online Payment
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_payment_id, orderId } = req.body;
    const payment = await instance.payments.fetch(razorpay_payment_id);

    if (!payment || payment.status !== "captured") {
      return res.status(400).json({ message: "payment not captured" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(400).json({ message: "order not found" });
    }

    order.payment = true;
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();

    await order.populate("shopOrders.shopOrderItems.item", "name image price");
    await order.populate("shopOrders.shop", "name");
    await order.populate("shopOrders.owner", "name socketId ");
    await order.populate("user", "name email mobile ");

    //Socket io
    const io = req.app.get("io");
    if (io) {
      order.shopOrders.forEach((shopOrder) => {
        const ownerSocketId = shopOrder.owner.socketId;
        if (ownerSocketId) {
          io.to(ownerSocketId).emit("newOrder", {
            _id: order._id,
            paymentMethod: order.paymentMethod,
            user: order.user,
            shopOrders: shopOrder,
            createdAt: order.createdAt,
            deliveryAddress: order.deliveryAddress,
            payment: order.payment,
          });
        }
      });
    }

    return res.status(200).json(order);
  } catch (error) {
    return res
      .status(500)
      .json({ message: `verify payment  order error ${error}` });
  }
};

//.................Find Order user or owner myOrder
export const getMyOrders = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "user") {
      const orders = await Order.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .populate("shopOrders.shop", "name")
        .populate("shopOrders.owner", "name email mobile")
        .populate("shopOrders.shopOrderItems.item", "name image price");

      return res.status(200).json(orders);
    } else if (user.role === "owner") {
      const orders = await Order.find({ "shopOrders.owner": req.userId })
        .sort({ createdAt: -1 })
        .populate("shopOrders.shop", "name")
        .populate("user")
        .populate("shopOrders.shopOrderItems.item", "name image price")
        .populate("shopOrders.assignedDeliveryBoy", "fullName mobile");
      const filteredOrders = orders.map((order) => ({
        _id: order._id,
        paymentMethod: order.paymentMethod,
        user: order.user,
        shopOrders: order.shopOrders.find((o) => o.owner._id == req.userId),
        createdAt: order.createdAt,
        deliveryAddress: order.deliveryAddress,
        payment: order.payment,
      }));
      return res.status(200).json(filteredOrders);
    } else {
      return res.status(403).json({ message: "Invalid role" });
    }
  } catch (error) {
    return res
      .status(500)
      .json({ message: `get user order error ${error.message}` });
  }
};

//Update Order Status by Shop Owner
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId, shopId } = req.params;
    const { status } = req.body;

    const order = await Order.findById(orderId);

    const shopOrder = order.shopOrders.find((o) => o.shop == shopId);

    if (!shopOrder) {
      return res.status(400).json({ message: "shop order not found" });
    }
    shopOrder.status = status;

    let deliveryBoysPayload = [];

    //find delivery boys when order is preparing or out of delivery
    if ((status === "preparing" || status === "out of delivery") && !shopOrder.assignment) {
      const { longitude, latitude } = order.deliveryAddress;
      const nearByDeliveryBoys = await User.find({
        role: "deliveryBoy",
        location: {
          $near: {
            $geometry: {
              type: "Point",
              coordinates: [Number(longitude), Number(latitude)],
            },
            $maxDistance: 5000,
          },
        },
      });

      const nearByIds = nearByDeliveryBoys.map((b) => b._id);
      const busyIds = await DeliveryAssignment.find({
        assignedTo: { $in: nearByIds },
        status: { $nin: ["broadcasted", "completed"] },
      }).distinct("assignedTo");

      const busyIdSet = new Set(busyIds.map((id) => String(id)));
      const availableBoys = nearByDeliveryBoys.filter(
        (b) => !busyIdSet.has(String(b._id))
      );
      const candidates = availableBoys.map((b) => b._id);

      if (candidates.length == 0) {
        await order.save();
        return res.json({
          message:
            "order status updated but there is no available delivery boys ",
        });
      }

      const deliveryAssignment = await DeliveryAssignment.create({
        order: order._id,
        shop: shopOrder.shop,
        shopOrderId: shopOrder._id,
        broadcastedTo: candidates,
        status: "broadcasted",
      });

      shopOrder.assignedDeliveryBoy = deliveryAssignment.assignedTo;
      shopOrder.assignment = deliveryAssignment._id;
      deliveryBoysPayload = availableBoys.map((b) => ({
        id: b._id,
        fullName: b.fullName,
        longitude: b.location.coordinates?.[0],
        latitude: b.location.coordinates?.[1],
        mobile: b.mobile,
      }));
      await deliveryAssignment.populate("order");
      await deliveryAssignment.populate("shop");

      const io = req.app.get("io");
      if (io) {
        availableBoys.forEach((boy) => {
          const boySocketId = boy.socketId;
          if (boySocketId) {
            io.to(boySocketId).emit("newAssignment", {
              sentTo:boy._id,
              assignmentId: deliveryAssignment._id,
              orderId: deliveryAssignment.order._id,
              shopName: deliveryAssignment.shop.name,
              deliveryAddress: deliveryAssignment.order.deliveryAddress,
              items:deliveryAssignment.order.shopOrders.find((so) => so._id.equals(deliveryAssignment.shopOrderId)) .shopOrderItems || [],
              subtotal: deliveryAssignment.order.shopOrders.find((so) =>so._id.equals(deliveryAssignment.shopOrderId))?.subtotal,
            });
          }
        });
      }
    }

    await order.save();
    const updatedShopOrder = order.shopOrders.find((o) => o.shop == shopId);
    await order.populate("shopOrders.shop", "name");
    await order.populate(
      "shopOrders.assignedDeliveryBoy",
      "fullName email mobile"
    );
    await order.populate("user", "socketId");

    const io = req.app.get("io");
    if (io) {
      const userSocketId = order.user.socketId;
      if (userSocketId) {
        io.to(userSocketId).emit("update-status", {
          orderId: order._id,
          shopId: updatedShopOrder.shop._id,
          status: updatedShopOrder.status,
          userId: order.user._id,
        });
      }
    }

    return res.status(200).json({
      shopOrder: updatedShopOrder,
      assignedDeliveryBoy: updatedShopOrder?.assignedDeliveryBoy,
      availableBoys: deliveryBoysPayload,
      assignment: updatedShopOrder?.assignment._id,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: ` order status error ${error.message}` });
  }
};


//Get Delivery Boy Assignment
export const getDeliveryBoyAssignment = async (req, res) => {
  try {
    const deliveryBoyId = req.userId;

    const assignments = await DeliveryAssignment.find({
      broadcastedTo: deliveryBoyId,
      status: "broadcasted",
    })
      .populate("order")
      .populate("shop");

    const formate = assignments.map((a) => ({
      assignmentId: a._id,
      orderId: a.order._id,
      shopName: a.shop.name,
      deliveryAddress: a.order.deliveryAddress,
      items:
        a.order.shopOrders.find((so) => so._id.equals(a.shopOrderId))
          .shopOrderItems || [],
      subtotal: a.order.shopOrders.find((so) => so._id.equals(a.shopOrderId))
        ?.subtotal,
    }));

    return res.status(200).json(formate);
  } catch (error) {
    return res.status(500).json({
      message: `get Assignment error ${error}`,
    });
  }
};


//Accept Order
export const acceptOrder = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    const assignment = await DeliveryAssignment.findById(assignmentId);
    if (!assignment) {
      return res.status(400).json({ message: "assignment not found" });
    }

    if (assignment.status !== "broadcasted") {
      return res.status(400).json({ message: "assignment is expired" });
    }

    if (!assignment.broadcastedTo.includes(req.userId)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const alreadyAssigned = await DeliveryAssignment.findOne({
      assignedTo: req.userId,
      status: { $nin: ["broadcasted", "completed"] },
    });

    if (alreadyAssigned) {
      return res
        .status(400)
        .json({ message: "You are already assigned to another order" });
    }

    assignment.assignedTo = req.userId;
    assignment.status = "assigned";
    assignment.acceptedAt = new Date();
    await assignment.save();

    const order = await Order.findById(assignment.order);
    if (!order) {
      return res.status(400).json({ message: "order not found" });
    }

    const shopOrder = order.shopOrders.id(assignment.shopOrderId);
    if (!shopOrder) {
      return res.status(400).json({ message: "shop order not found" });
    }

    shopOrder.assignedDeliveryBoy = req.userId;
    await order.save();

    const io = req.app.get("io");
    if (io) {
      await order.populate("user", "socketId");
      const userSocketId = order.user?.socketId;
      if (userSocketId) {
        io.to(userSocketId).emit("update-status", {
          orderId: order._id,
          shopId: shopOrder.shop,
          status: shopOrder.status,
          userId: order.user._id,
        });
      }
    }

    return res.status(200).json({ message: "order accepted" });
  } catch (error) {
    console.error("Accept Order Error:", error);
    return res.status(500).json({
      message: `accept order error ${error.message}`,
    });
  }
};


//Get Current Order for Delivery Boy
export const getCurrentOrder = async (req, res) => {
  try {
    const assignment = await DeliveryAssignment.findOne({
      assignedTo: req.userId,
      status: "assigned",
    })
      .populate("shop")
      .populate("assignedTo", "fullName email mobile location")
      .populate({
        path: "order",
        populate: [
          { path: "user", select: "fullName email location mobile" },
          { path: "shopOrders.shop" },
        ],
      });

    if (!assignment) {
      return res.status(400).json({ message: "assignment not found" });
    }
    if (!assignment.order) {
      return res.status(400).json({ message: "order not found" });
    }

    const shopOrder = assignment.order.shopOrders.find(
      (so) => String(so._id) == String(assignment.shopOrderId)
    );

    if (!shopOrder) {
      return res.status(400).json({ message: "shopOrder not found" });
    }

    let deliveryBoyLocation = { lat: null, lon: null };
    if (assignment.assignedTo.location.coordinates.length == 2) {
      deliveryBoyLocation.lat = assignment.assignedTo.location.coordinates[1];
      deliveryBoyLocation.lon = assignment.assignedTo.location.coordinates[0];
    }

    let customerLocation = { lat: null, lon: null };
    if (assignment.order.deliveryAddress) {
      customerLocation.lat = assignment.order.deliveryAddress.latitude;
      customerLocation.lon = assignment.order.deliveryAddress.longitude;
    }

    return res.status(200).json({
      _id: assignment.order._id,
      user: assignment.order.user,
      shopOrder,
      deliveryAddress: assignment.order.deliveryAddress,
      deliveryBoyLocation,
      customerLocation,
    });
  } catch (error) {
    return res.status(500).json({
      message: `current order error ${error.message}`,
    });
  }
};


//Get Order by Id
export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId)
      .populate("user")
      .populate({
        path: "shopOrders.shop",
        model: "Shop",
      })
      .populate({
        path: "shopOrders.assignedDeliveryBoy",
        model: "User",
      })
      .populate({
        path: "shopOrders.shopOrderItems.item",
        model: "Item",
      })
      .lean();
    if (!order) {
      return res.status(400).json({ message: "order not found" });
    }

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({
      message: `get by id order error ${error.message}`,
    });
  }
};


//Send Delivery OTP
export const sendDeliveryOtp = async (req, res) => {
  try {
    const { orderId, shopOrderId } = req.body;
    const order = await Order.findById(orderId).populate("user");
    const shopOrder = order.shopOrders.id(shopOrderId);
    if (!order || !shopOrder) {
      return res.status(400).json({ message: "enter valid order/shopOrderid" });
    }
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    shopOrder.deliveryOtp = otp;
    shopOrder.otpExpires = Date.now() + 5 * 60 * 1000;
    await order.save();
    await sendDeliveryOtpMail(order.user, otp);
    return res
      .status(200)
      .json({ message: `OTP send Successfuly to ${order?.user?.fullName}` });
  } catch (error) {
    return res.status(500).json({
      message: `Delivery OTP error ${error.message}`,
    });
  }
};


//Verify Delivery OTP
export const verifyDeliveryOtp = async (req, res) => {
  try {
    const { orderId, shopOrderId, otp } = req.body;

    const order = await Order.findById(orderId).populate("user");
    const shopOrder = order.shopOrders.id(shopOrderId);

    if (!order || !shopOrder) {
      return res.status(400).json({ message: "enter valid order/shopOrderId" });
    }

    // OTP validation
    if (
      shopOrder.deliveryOtp !== otp ||
      !shopOrder.otpExpires ||
      shopOrder.otpExpires < Date.now()
    ) {
      return res.status(400).json({ message: "Invalid / Expired OTP" });
    }

    // Update status
    shopOrder.status = "delivered";
    shopOrder.deliveredAt = Date.now();

    // Clear OTP so it can't be reused...................................................
    // shopOrder.deliveryOtp = null;
    // shopOrder.otpExpires = null;

    await order.save();

    // Clear DeliveryAssignment
    await DeliveryAssignment.deleteOne({
      shopOrderId: shopOrder._id,
      order: order._id,
      assignedTo: shopOrder.assignedDeliveryBoy,
    });

    const io = req.app.get("io");
    if (io && order.user?.socketId) {
      io.to(order.user.socketId).emit("update-status", {
        orderId: order._id,
        shopId: shopOrder.shop,
        status: "delivered",
        userId: order.user._id,
      });
    }

    return res.status(200).json({
      message: "Order delivered successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: `verify delivery otp error ${error}` });
  }
};

//Get Today's Deliveries for Delivery Boy
export const getTodayDeliveries = async (req, res) => {
  try {
    const deliveryBoyId = req.userId
    const startsOfDay = new Date()
    startsOfDay.setHours(0, 0, 0, 0)

    const orders = await Order.find({
      "shopOrders.assignedDeliveryBoy": deliveryBoyId,
      "shopOrders.status": "delivered",
      "shopOrders.deliveredAt": { $gte: startsOfDay }
    }).lean()

    let todaysDeliveries = []

    orders.forEach(order => {
      order.shopOrders.forEach(shopOrder => {
        if(shopOrder.assignedDeliveryBoy==deliveryBoyId &&
          shopOrder.status=="delivered" &&
          shopOrder.deliveredAt &&
          shopOrder.deliveredAt>=startsOfDay
        ){
          todaysDeliveries.push(shopOrder)
        }
      })
    })

    let stats={}
    todaysDeliveries.forEach(shopOrder=>{
      const hour=new Date(shopOrder.deliveredAt).getHours()
      stats[hour]= (stats[hour] || 0) +1
    })

    let formattedStats=Object.keys(stats).map(hour=>({
      hour:parseInt(hour),
      count:stats[hour]
    }))

    formattedStats.sort((a,b)=>a.hour - b.hour)
    return res.status(200).json(formattedStats)

  } catch (error) {
    res.status(500).json({ message: `today deliveries error ${error}` });
  }
}

// Get Dijkstra Shortest Delivery Route for Order
export const getOrderDeliveryRoute = async (req, res) => {
  try {
    const { orderId, shopId } = req.params;
    const targetShopId = shopId || req.query.shopId;
    const {
      deliveryBoyLat,
      deliveryBoyLon,
      customerLat: queryCustLat,
      customerLon: queryCustLon,
    } = req.query;

    const order = await Order.findById(orderId)
      .populate("shopOrders.shop")
      .populate("shopOrders.assignedDeliveryBoy")
      .populate("user");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    let selectedShopOrder = null;
    if (targetShopId) {
      selectedShopOrder = order.shopOrders.find(
        (so) => String(so.shop?._id || so.shop) === String(targetShopId)
      );
    } else {
      selectedShopOrder = order.shopOrders[0];
    }

    if (!selectedShopOrder || !selectedShopOrder.shop) {
      return res.status(404).json({ message: "Shop not found for this order" });
    }

    const shop = selectedShopOrder.shop;
    const shopLat = shop.location?.coordinates?.[1];
    const shopLon = shop.location?.coordinates?.[0];

    if (
      shopLat === undefined ||
      shopLon === undefined ||
      (Number(shopLat) === 0 && Number(shopLon) === 0)
    ) {
      return res.status(400).json({
        message:
          "Shop coordinates not configured yet. Please update shop location in owner dashboard.",
      });
    }

    // If order is delivered, active route tracking stops
    if (selectedShopOrder.status === "delivered") {
      return res.status(200).json({
        success: true,
        orderId: order._id,
        shopId: shop._id,
        shopName: shop.name,
        status: "delivered",
        routeType: "delivered",
        activeTracking: false,
        message: "Order has already been delivered",
        coordinates: [],
        path: [],
        distance: 0,
      });
    }

    // If order is pending, shop has not accepted yet -> active tracking has not started
    if (selectedShopOrder.status === "pending") {
      return res.status(200).json({
        success: true,
        orderId: order._id,
        shopId: shop._id,
        shopName: shop.name,
        status: "pending",
        routeType: "pending",
        activeTracking: false,
        message: "Order is pending acceptance by shop",
        coordinates: [],
        path: [],
        distance: null,
      });
    }

    // STAGE 1: Status = "preparing" -> Delivery Boy LIVE LOCATION -> Shop
    if (selectedShopOrder.status === "preparing") {
      // If delivery boy has not accepted yet
      if (!selectedShopOrder.assignedDeliveryBoy) {
        return res.status(200).json({
          success: true,
          orderId: order._id,
          shopId: shop._id,
          shopName: shop.name,
          status: "preparing",
          routeType: "deliveryBoyToShop",
          waitingForAcceptance: true,
          message: "Waiting for delivery boy to accept",
          shopLocation: { lat: Number(shopLat), lon: Number(shopLon) },
          distance: null,
          path: [],
          coordinates: [],
        });
      }

      // Delivery boy is assigned -> retrieve live coordinates
      const assignedBoy = selectedShopOrder.assignedDeliveryBoy;
      const boyLat =
        deliveryBoyLat !== undefined && deliveryBoyLat !== ""
          ? Number(deliveryBoyLat)
          : assignedBoy.location?.coordinates?.[1];
      const boyLon =
        deliveryBoyLon !== undefined && deliveryBoyLon !== ""
          ? Number(deliveryBoyLon)
          : assignedBoy.location?.coordinates?.[0];

      if (
        boyLat === undefined ||
        boyLon === undefined ||
        isNaN(Number(boyLat)) ||
        isNaN(Number(boyLon)) ||
        (Number(boyLat) === 0 && Number(boyLon) === 0)
      ) {
        return res.status(400).json({
          message: "Delivery boy live coordinates are currently unavailable",
        });
      }

      const routeResult = calculateDeliveryBoyToShopRoute(
        [Number(boyLon), Number(boyLat)], // GeoJSON [longitude, latitude]
        [Number(shopLon), Number(shopLat)]  // GeoJSON [longitude, latitude]
      );

      return res.status(200).json({
        success: true,
        orderId: order._id,
        shopId: shop._id,
        shopName: shop.name,
        status: "preparing",
        routeType: "deliveryBoyToShop",
        distance: routeResult.distance,
        unit: routeResult.unit,
        path: routeResult.path,
        pathDetails: routeResult.pathDetails,
        coordinates: routeResult.coordinates, // array of [lat, lon] for Leaflet
        deliveryBoyLocation: { lat: Number(boyLat), lon: Number(boyLon) },
        shopLocation: { lat: Number(shopLat), lon: Number(shopLon) },
      });
    }

    // STAGE 2: Status = "out of delivery" (or default) -> Shop -> Customer LIVE LOCATION
    let effectiveCustLat = null;
    let effectiveCustLon = null;

    // 1. Check query parameters (if client passes live customer GPS)
    if (
      queryCustLat !== undefined &&
      queryCustLon !== undefined &&
      queryCustLat !== "" &&
      queryCustLon !== "" &&
      !isNaN(Number(queryCustLat)) &&
      !isNaN(Number(queryCustLon)) &&
      Number(queryCustLat) >= -90 &&
      Number(queryCustLat) <= 90 &&
      Number(queryCustLon) >= -180 &&
      Number(queryCustLon) <= 180 &&
      !(Number(queryCustLat) === 0 && Number(queryCustLon) === 0)
    ) {
      effectiveCustLat = Number(queryCustLat);
      effectiveCustLon = Number(queryCustLon);
    }
    // 2. Check customer user document live location
    else if (
      order.user?.location?.coordinates &&
      Array.isArray(order.user.location.coordinates) &&
      order.user.location.coordinates.length >= 2
    ) {
      const uLon = Number(order.user.location.coordinates[0]);
      const uLat = Number(order.user.location.coordinates[1]);
      if (
        !isNaN(uLat) &&
        !isNaN(uLon) &&
        uLat >= -90 &&
        uLat <= 90 &&
        uLon >= -180 &&
        uLon <= 180 &&
        !(uLat === 0 && uLon === 0)
      ) {
        effectiveCustLat = uLat;
        effectiveCustLon = uLon;
      }
    }

    // 3. Fallback to static order deliveryAddress coordinates
    if (effectiveCustLat === null || effectiveCustLon === null) {
      const addrLat = Number(order.deliveryAddress?.latitude);
      const addrLon = Number(order.deliveryAddress?.longitude);
      if (
        !isNaN(addrLat) &&
        !isNaN(addrLon) &&
        addrLat >= -90 &&
        addrLat <= 90 &&
        addrLon >= -180 &&
        addrLon <= 180 &&
        !(addrLat === 0 && addrLon === 0)
      ) {
        effectiveCustLat = addrLat;
        effectiveCustLon = addrLon;
      }
    }

    if (effectiveCustLat === null || effectiveCustLon === null) {
      return res.status(400).json({
        message: "Customer delivery coordinates not found or invalid in order",
      });
    }

    const routeResult = calculateShopToCustomerRoute(
      [Number(shopLon), Number(shopLat)], // GeoJSON [longitude, latitude]
      [Number(effectiveCustLon), Number(effectiveCustLat)] // GeoJSON [longitude, latitude]
    );

    // Delivery boy live coordinates (if assigned)
    const assignedBoy = selectedShopOrder.assignedDeliveryBoy;
    const currentBoyLat =
      deliveryBoyLat !== undefined && deliveryBoyLat !== ""
        ? Number(deliveryBoyLat)
        : assignedBoy?.location?.coordinates?.[1];
    const currentBoyLon =
      deliveryBoyLon !== undefined && deliveryBoyLon !== ""
        ? Number(deliveryBoyLon)
        : assignedBoy?.location?.coordinates?.[0];

    const deliveryBoyLocation =
      currentBoyLat && currentBoyLon && !(Number(currentBoyLat) === 0 && Number(currentBoyLon) === 0)
        ? { lat: Number(currentBoyLat), lon: Number(currentBoyLon) }
        : null;

    return res.status(200).json({
      success: true,
      orderId: order._id,
      shopId: shop._id,
      shopName: shop.name,
      status: selectedShopOrder.status,
      routeType: "shopToCustomer",
      distance: routeResult.distance,
      unit: routeResult.unit,
      path: routeResult.path,
      pathDetails: routeResult.pathDetails,
      coordinates: routeResult.coordinates, // array of [lat, lon] for Leaflet
      customerLocation: { lat: Number(effectiveCustLat), lon: Number(effectiveCustLon) },
      shopLocation: { lat: Number(shopLat), lon: Number(shopLon) },
      deliveryBoyLocation,
    });
  } catch (error) {
    console.error("Get order delivery route error:", error);
    return res.status(500).json({
      message: `Error calculating delivery route: ${error.message}`,
    });
  }
};



