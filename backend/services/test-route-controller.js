// test-route-controller.js - Test for getOrderDeliveryRoute Controller Logic
import { calculateDeliveryRoute } from "./roadGraph.js";

console.log("========================================");
console.log("    ORDER ROUTE CONTROLLER LOGIC TEST   ");
console.log("========================================\n");

// Simulated order object with shop and customer coordinates
const mockOrder = {
    _id: "order_12345",
    deliveryAddress: {
        text: "Connaught Place, New Delhi",
        latitude: 28.6315,
        longitude: 77.2167,
    },
    shopOrders: [
        {
            _id: "shopOrder_001",
            shop: {
                _id: "shop_999",
                name: "Delhi Spices Cafe",
                location: {
                    type: "Point",
                    coordinates: [77.2090, 28.6139], // [lon, lat]
                },
            },
        },
    ],
};

const shop = mockOrder.shopOrders[0].shop;
const shopLat = shop.location.coordinates[1];
const shopLon = shop.location.coordinates[0];
const customerLat = mockOrder.deliveryAddress.latitude;
const customerLon = mockOrder.deliveryAddress.longitude;

const routeResult = calculateDeliveryRoute(
    { latitude: shopLat, longitude: shopLon },
    { latitude: customerLat, longitude: customerLon }
);

const responsePayload = {
    success: true,
    orderId: mockOrder._id,
    shopId: shop._id,
    shopName: shop.name,
    distance: routeResult.distance,
    unit: routeResult.unit,
    path: routeResult.path,
    pathDetails: routeResult.pathDetails,
    coordinates: routeResult.coordinates,
    customerLocation: { lat: customerLat, lon: customerLon },
    shopLocation: { lat: shopLat, lon: shopLon },
};

console.log("Response Payload Sample:");
console.log(JSON.stringify(responsePayload, null, 2));

if (
    responsePayload.success &&
    responsePayload.coordinates.length > 0 &&
    responsePayload.distance > 0 &&
    responsePayload.path[0] === "Shop" &&
    responsePayload.path[responsePayload.path.length - 1] === "Customer"
) {
    console.log("\n[PASS] Controller logic test passed successfully!");
    process.exit(0);
} else {
    console.error("\n[FAIL] Controller logic test failed!");
    process.exit(1);
}
