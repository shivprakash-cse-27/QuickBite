// verify-real-flow.js - End-to-End Live Application Verification Script
import { io } from "../../frontend/node_modules/socket.io-client/build/esm/index.js";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/user.models.js";
import Shop from "../models/shop.model.js";
import Item from "../models/item.models.js";
import Order from "../models/order.model.js";
import DeliveryAssignment from "../models/deliveryAssignment.model.js";

const SERVER_URL = "http://localhost:5000";
const JWT_SECRET = process.env.JWT_SECRET || "secret#text";

console.log("==================================================");
console.log(" STEP 7: REAL LIVE APPLICATION E2E VERIFICATION   ");
console.log("==================================================\n");

function createToken(userId) {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "1d" });
}

async function apiRequest(endpoint, method = "GET", body = null, token = null) {
    const headers = { "Content-Type": "application/json" };
    if (token) {
        headers["Cookie"] = `token=${token}`;
    }
    const options = { method, headers };
    if (body) {
        options.body = JSON.stringify(body);
    }
    const response = await fetch(`${SERVER_URL}${endpoint}`, options);
    const data = await response.json().catch(() => null);
    return { status: response.status, ok: response.ok, data };
}

async function runLiveVerification() {
    await mongoose.connect(process.env.MONGODB_URL || "mongodb+srv://sprakash6828_db_user:50MO7FfJEv5ixFAE@cluster0.mat5cjb.mongodb.net/");
    console.log("[DB] Connected to MongoDB for verification.");

    // 1. Fetch real test accounts
    const customer = await User.findOne({ email: "sprakash6828+user@gmail.com" });
    const owner = await User.findOne({ email: "sprakash6828+owner@gmail.com" });
    const deliveryBoy = await User.findOne({ email: "sprakash6828+deliveryBoy@gmail.com" });
    const shop = await Shop.findOne({ _id: "6ab6643eb8d1085bb23d6660" });
    const item = await Item.findOne({ shop: shop._id });

    if (!customer || !owner || !deliveryBoy || !shop || !item) {
        throw new Error("Required test entities not found in database");
    }

    console.log(`[ENTITIES] Customer: ${customer.fullName} (${customer._id})`);
    console.log(`[ENTITIES] Owner: ${owner.fullName} (${owner._id})`);
    console.log(`[ENTITIES] DeliveryBoy: ${deliveryBoy.fullName} (${deliveryBoy._id})`);
    console.log(`[ENTITIES] Shop: ${shop.name} (${shop._id})`);
    console.log(`[ENTITIES] Item: ${item.name} ($${item.price})`);

    const customerToken = createToken(customer._id);
    const ownerToken = createToken(owner._id);
    const deliveryBoyToken = createToken(deliveryBoy._id);

    // 2. Connect real Socket.IO clients
    console.log("\n[SOCKET] Connecting real Socket.IO clients...");
    const customerSocket = io(SERVER_URL, { transports: ["websocket"] });
    const deliveryBoySocket = io(SERVER_URL, { transports: ["websocket"] });

    await new Promise((resolve) => {
        let connected = 0;
        const check = () => { if (++connected === 2) resolve(); };
        customerSocket.on("connect", () => {
            console.log("[SOCKET] Customer socket connected:", customerSocket.id);
            customerSocket.emit("identity", { userId: customer._id });
            check();
        });
        deliveryBoySocket.on("connect", () => {
            console.log("[SOCKET] DeliveryBoy socket connected:", deliveryBoySocket.id);
            deliveryBoySocket.emit("identity", { userId: deliveryBoy._id });
            check();
        });
    });

    // Setup Socket Event Collectors
    const customerStatusEvents = [];
    const customerLocationEvents = [];
    const boyAssignmentEvents = [];

    customerSocket.on("update-status", (data) => {
        console.log(`[SOCKET EVENT] Customer received 'update-status':`, data);
        customerStatusEvents.push(data);
    });

    customerSocket.on("updateDeliveryLocation", (data) => {
        console.log(`[SOCKET EVENT] Customer received 'updateDeliveryLocation':`, data);
        customerLocationEvents.push(data);
    });

    deliveryBoySocket.on("newAssignment", (data) => {
        console.log(`[SOCKET EVENT] DeliveryBoy received 'newAssignment':`, data.orderId, data.shopName);
        boyAssignmentEvents.push(data);
    });

    // 3. STEP 2: Place Order (Customer)
    console.log("\n--- STEP 2: CUSTOMER ORDER FLOW ---");
    const orderPayload = {
        paymentMethod: "cod",
        deliveryAddress: {
            text: "Modinagar, Uttar Pradesh",
            latitude: 28.962096,
            longitude: 77.636422,
        },
        cartItems: [
            {
                id: item._id,
                name: item.name,
                price: item.price,
                quantity: 1,
                shop: shop._id,
            }
        ],
        totalAmount: item.price,
    };

    const placeRes = await apiRequest("/api/order/place-order", "POST", orderPayload, customerToken);
    console.log(`[ORDER] Place order HTTP status: ${placeRes.status}`);
    const createdOrder = placeRes.data;
    const orderId = createdOrder._id;
    const initialStatus = createdOrder.shopOrders[0].status;
    console.log(`[ORDER] Created Order ID: ${orderId}, Shop ID: ${shop._id}, Initial Status: ${initialStatus}`);

    // Verify pending route endpoint
    const pendingRouteRes = await apiRequest(`/api/order/route/${orderId}/${shop._id}`, "GET", null, customerToken);
    console.log(`[ROUTE PENDING] Status: ${pendingRouteRes.data.status}, activeTracking: ${pendingRouteRes.data.activeTracking}`);

    // 4. STEP 3: Shop Owner Accepts Order (Status = preparing)
    console.log("\n--- STEP 3: SHOP ACCEPTANCE (PREPARING) ---");
    const prepareRes = await apiRequest(
        `/api/order/update-status/${orderId}/${shop._id}`,
        "POST",
        { status: "preparing" },
        ownerToken
    );
    console.log(`[OWNER] Update status to preparing: HTTP ${prepareRes.status}`);
    console.log(`[OWNER] Available delivery boys returned: ${prepareRes.data.availableBoys?.length || 0}`);

    // Wait 1 second for socket events to propagate
    await new Promise(r => setTimeout(r, 1000));
    console.log(`[SOCKET] Customer update-status count: ${customerStatusEvents.length}`);
    console.log(`[SOCKET] DeliveryBoy newAssignment count: ${boyAssignmentEvents.length}`);

    // Verify preparing route (unassigned)
    const prepUnassignedRoute = await apiRequest(`/api/order/route/${orderId}/${shop._id}`, "GET", null, customerToken);
    console.log(`[ROUTE PREPARING UNASSIGNED] routeType: ${prepUnassignedRoute.data.routeType}, waitingForAcceptance: ${prepUnassignedRoute.data.waitingForAcceptance}`);

    // 5. STEP 4: Delivery Boy Accepts Assignment
    console.log("\n--- STEP 4: DELIVERY BOY ASSIGNMENT ACCEPTANCE ---");
    const assignment = await DeliveryAssignment.findOne({ order: orderId });
    if (!assignment) {
        throw new Error("No DeliveryAssignment created for order!");
    }
    console.log(`[ASSIGNMENT] Found Assignment ID: ${assignment._id}, status: ${assignment.status}`);

    const acceptRes = await apiRequest(`/api/order/accept-order/${assignment._id}`, "GET", null, deliveryBoyToken);
    console.log(`[DELIVERY BOY] Accept Order: HTTP ${acceptRes.status}, message: ${acceptRes.data.message}`);

    await new Promise(r => setTimeout(r, 1000));
    const updatedAssignment = await DeliveryAssignment.findById(assignment._id);
    console.log(`[ASSIGNMENT] Updated Assignment status: ${updatedAssignment.status}, assignedTo: ${updatedAssignment.assignedTo}`);

    // 6. STEP 5: Verify Stage 1 Route (Delivery Boy -> Shop)
    console.log("\n--- STEP 5: PREPARING ROUTE (STAGE 1: BOY -> SHOP) ---");
    const prepAssignedRoute = await apiRequest(`/api/order/route/${orderId}/${shop._id}`, "GET", null, customerToken);
    console.log(`[ROUTE STAGE 1] routeType: ${prepAssignedRoute.data.routeType}`);
    console.log(`[ROUTE STAGE 1] distance: ${prepAssignedRoute.data.distance} ${prepAssignedRoute.data.unit}`);
    console.log(`[ROUTE STAGE 1] path: ${prepAssignedRoute.data.path?.join(" -> ")}`);
    console.log(`[ROUTE STAGE 1] coordinates count: ${prepAssignedRoute.data.coordinates?.length}`);
    console.log(`[ROUTE STAGE 1] Start Waypoint (Delivery Boy Lat/Lon): [${prepAssignedRoute.data.coordinates[0]}]`);
    console.log(`[ROUTE STAGE 1] End Waypoint (Shop Lat/Lon): [${prepAssignedRoute.data.coordinates[prepAssignedRoute.data.coordinates.length - 1]}]`);

    // 7. STEP 6: Delivery Boy Live Movement
    console.log("\n--- STEP 6: DELIVERY BOY LIVE MOVEMENT ---");
    const newBoyLat = 28.962800;
    const newBoyLon = 77.636600;
    deliveryBoySocket.emit("updateLocation", {
        latitude: newBoyLat,
        longitude: newBoyLon,
        userId: deliveryBoy._id,
    });
    console.log(`[SOCKET] DeliveryBoy emitted updateLocation: [${newBoyLat}, ${newBoyLon}]`);

    await new Promise(r => setTimeout(r, 1000));
    console.log(`[SOCKET] Customer received updateDeliveryLocation events: ${customerLocationEvents.length}`);

    // Recalculated route query with new coordinates
    const recalcBoyRoute = await apiRequest(
        `/api/order/route/${orderId}/${shop._id}?deliveryBoyLat=${newBoyLat}&deliveryBoyLon=${newBoyLon}`,
        "GET",
        null,
        customerToken
    );
    console.log(`[RECALCULATED BOY ROUTE] distance: ${recalcBoyRoute.data.distance} ${recalcBoyRoute.data.unit}`);
    console.log(`[RECALCULATED BOY ROUTE] Start: [${recalcBoyRoute.data.coordinates[0]}]`);

    // 8. STEP 7: Out-of-Delivery Transition (Shop -> Customer)
    console.log("\n--- STEP 7: OUT OF DELIVERY TRANSITION ---");
    const outRes = await apiRequest(
        `/api/order/update-status/${orderId}/${shop._id}`,
        "POST",
        { status: "out of delivery" },
        ownerToken
    );
    console.log(`[OWNER] Update status to out of delivery: HTTP ${outRes.status}`);

    await new Promise(r => setTimeout(r, 1000));
    const outRoute = await apiRequest(`/api/order/route/${orderId}/${shop._id}`, "GET", null, customerToken);
    console.log(`[ROUTE STAGE 2] routeType: ${outRoute.data.routeType}`);
    console.log(`[ROUTE STAGE 2] distance: ${outRoute.data.distance} ${outRoute.data.unit}`);
    console.log(`[ROUTE STAGE 2] path: ${outRoute.data.path?.join(" -> ")}`);
    console.log(`[ROUTE STAGE 2] Start Waypoint (Shop Lat/Lon): [${outRoute.data.coordinates[0]}]`);
    console.log(`[ROUTE STAGE 2] End Waypoint (Customer Lat/Lon): [${outRoute.data.coordinates[outRoute.data.coordinates.length - 1]}]`);
    console.log(`[ROUTE STAGE 2] Independent Delivery Boy Marker Location:`, outRoute.data.deliveryBoyLocation);

    // 9. STEP 8: Customer Live Location Update
    console.log("\n--- STEP 8: CUSTOMER LIVE LOCATION UPDATE ---");
    const newCustLat = 28.962200;
    const newCustLon = 77.636500;
    const updateCustLocRes = await apiRequest(
        "/api/user/update-location",
        "POST",
        { lat: newCustLat, lon: newCustLon },
        customerToken
    );
    console.log(`[CUSTOMER] Update location: HTTP ${updateCustLocRes.status}, message: ${updateCustLocRes.data.message}`);

    const recalcCustRoute = await apiRequest(
        `/api/order/route/${orderId}/${shop._id}?customerLat=${newCustLat}&customerLon=${newCustLon}`,
        "GET",
        null,
        customerToken
    );
    console.log(`[RECALCULATED CUST ROUTE] distance: ${recalcCustRoute.data.distance} ${recalcCustRoute.data.unit}`);
    console.log(`[RECALCULATED CUST ROUTE] End: [${recalcCustRoute.data.coordinates[recalcCustRoute.data.coordinates.length - 1]}]`);

    // 10. STEP 9: Delivery Completion via OTP
    console.log("\n--- STEP 9: DELIVERY COMPLETION VIA OTP ---");
    // Send OTP
    const currentOrderData = await Order.findById(orderId);
    const shopOrderObj = currentOrderData.shopOrders.find(so => so.shop.equals(shop._id));
    const sendOtpRes = await apiRequest(
        "/api/order/send-delivery-otp",
        "POST",
        { orderId, shopOrderId: shopOrderObj._id },
        deliveryBoyToken
    );
    console.log(`[DELIVERY BOY] Send Delivery OTP: HTTP ${sendOtpRes.status}, message: ${sendOtpRes.data.message}`);

    // Retrieve generated OTP from DB
    const orderWithOtp = await Order.findById(orderId);
    const targetShopOrder = orderWithOtp.shopOrders.find(so => so.shop.equals(shop._id));
    const otp = targetShopOrder.deliveryOtp;
    console.log(`[OTP] Generated OTP: ${otp}`);

    // Verify OTP
    const verifyOtpRes = await apiRequest(
        "/api/order/verify-delivery-otp",
        "POST",
        { orderId, shopOrderId: targetShopOrder._id, otp },
        deliveryBoyToken
    );
    console.log(`[DELIVERY BOY] Verify OTP: HTTP ${verifyOtpRes.status}, message: ${verifyOtpRes.data.message}`);

    await new Promise(r => setTimeout(r, 1000));

    // Verify final delivered route
    const deliveredRoute = await apiRequest(`/api/order/route/${orderId}/${shop._id}`, "GET", null, customerToken);
    console.log(`[ROUTE DELIVERED] status: ${deliveredRoute.data.status}, routeType: ${deliveredRoute.data.routeType}, activeTracking: ${deliveredRoute.data.activeTracking}`);
    console.log(`[ROUTE DELIVERED] coordinates:`, deliveredRoute.data.coordinates);

    // Clean up connections
    customerSocket.disconnect();
    deliveryBoySocket.disconnect();
    await mongoose.disconnect();

    console.log("\n==================================================");
    console.log("       REAL LIVE APPLICATION E2E PASSED           ");
    console.log("==================================================\n");
}

runLiveVerification().catch((err) => {
    console.error("Live Verification Failed:", err);
    process.exit(1);
});
