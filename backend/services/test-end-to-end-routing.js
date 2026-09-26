// test-end-to-end-routing.js - Complete Delivery Routing Lifecycle End-to-End Test Suite
import dijkstra from "./dijkstra.js";
import {
    calculateDeliveryBoyToShopRoute,
    calculateShopToCustomerRoute,
    normalizeCoordinates,
} from "./roadGraph.js";

console.log("==================================================");
console.log("  STEP 6: COMPLETE E2E DELIVERY ROUTING LIFECYCLE ");
console.log("==================================================\n");

let passed = 0;
let total = 0;

function assert(condition, message) {
    total++;
    if (condition) {
        console.log(`[PASS] Test ${total}: ${message}`);
        passed++;
    } else {
        console.error(`[FAIL] Test ${total}: ${message}`);
    }
}

// Fixed reference coordinates
const SHOP_GEOJSON = [77.2090, 28.6139];        // Connaught Place Shop [lon, lat]
const SHOP_LEAFLET = [28.6139, 77.2090];        // Shop [lat, lon]
const BOY_INITIAL_GEOJSON = [77.2190, 28.6310]; // Delivery Boy start [lon, lat]
const BOY_INITIAL_LEAFLET = [28.6310, 77.2190]; // Delivery Boy start [lat, lon]
const BOY_MOVED_GEOJSON = [77.2120, 28.6180];   // Delivery Boy moved closer [lon, lat]
const CUST_INITIAL_GEOJSON = [77.2400, 28.5800];// Customer initial [lon, lat]
const CUST_INITIAL_LEAFLET = [28.5800, 77.2400];// Customer initial [lat, lon]
const CUST_MOVED_GEOJSON = [77.2250, 28.5950];  // Customer moved [lon, lat]

// -------------------------------------------------------------
// STAGE 0: PENDING STATUS
// -------------------------------------------------------------
// Simulating the controller logic for pending status
function simulateRouteController(status, assignedBoy, boyCoords, custCoords, deliveryAddress) {
    if (status === "delivered") {
        return {
            success: true,
            status: "delivered",
            routeType: "delivered",
            activeTracking: false,
            message: "Order has already been delivered",
            coordinates: [],
            path: [],
            distance: 0,
        };
    }

    if (status === "pending") {
        return {
            success: true,
            status: "pending",
            routeType: "pending",
            activeTracking: false,
            message: "Order is pending acceptance by shop",
            coordinates: [],
            path: [],
            distance: null,
        };
    }

    if (status === "preparing") {
        if (!assignedBoy) {
            return {
                success: true,
                status: "preparing",
                routeType: "deliveryBoyToShop",
                waitingForAcceptance: true,
                message: "Waiting for delivery boy to accept",
                distance: null,
                path: [],
                coordinates: [],
            };
        }

        const routeResult = calculateDeliveryBoyToShopRoute(boyCoords, SHOP_GEOJSON);
        return {
            success: true,
            status: "preparing",
            routeType: "deliveryBoyToShop",
            distance: routeResult.distance,
            unit: routeResult.unit,
            path: routeResult.path,
            coordinates: routeResult.coordinates,
        };
    }

    if (status === "out of delivery") {
        // Fallback priority: custCoords -> deliveryAddress
        const targetCust = custCoords || (deliveryAddress ? [deliveryAddress.longitude, deliveryAddress.latitude] : null);
        const routeResult = calculateShopToCustomerRoute(SHOP_GEOJSON, targetCust);
        return {
            success: true,
            status: "out of delivery",
            routeType: "shopToCustomer",
            distance: routeResult.distance,
            unit: routeResult.unit,
            path: routeResult.path,
            coordinates: routeResult.coordinates,
        };
    }

    throw new Error(`Unknown status: ${status}`);
}

// -------------------------------------------------------------
// Test 1: PENDING - Active tracking is stopped
// -------------------------------------------------------------
const pendingRes = simulateRouteController("pending", null, null, null, null);
assert(
    pendingRes.success &&
    pendingRes.activeTracking === false &&
    pendingRes.routeType === "pending" &&
    pendingRes.coordinates.length === 0,
    "LIFECYCLE 1: Status=pending -> activeTracking is false, coordinates are empty"
);

// -------------------------------------------------------------
// Test 2: PREPARING (Unassigned) - Waiting for acceptance
// -------------------------------------------------------------
const preparingUnassignedRes = simulateRouteController("preparing", false, null, null, null);
assert(
    preparingUnassignedRes.success &&
    preparingUnassignedRes.routeType === "deliveryBoyToShop" &&
    preparingUnassignedRes.waitingForAcceptance === true &&
    preparingUnassignedRes.coordinates.length === 0,
    "LIFECYCLE 2: Status=preparing (unassigned) -> waitingForAcceptance is true"
);

// -------------------------------------------------------------
// Test 3: PREPARING (Assigned) - Delivery Boy -> Shop Route
// -------------------------------------------------------------
const preparingAssignedRes = simulateRouteController("preparing", true, BOY_INITIAL_GEOJSON, null, null);
assert(
    preparingAssignedRes.success &&
    preparingAssignedRes.routeType === "deliveryBoyToShop" &&
    preparingAssignedRes.path[0] === "DeliveryBoy" &&
    preparingAssignedRes.path[preparingAssignedRes.path.length - 1] === "Shop" &&
    preparingAssignedRes.distance > 0,
    `LIFECYCLE 3: Status=preparing (assigned) -> Route Delivery Boy -> Shop calculated (${preparingAssignedRes.distance}km, path: ${preparingAssignedRes.path.join(" -> ")})`
);

// -------------------------------------------------------------
// Test 4: PREPARING - Leaflet Format Verification
// -------------------------------------------------------------
const boyStartLeaflet = preparingAssignedRes.coordinates[0];
const boyEndLeaflet = preparingAssignedRes.coordinates[preparingAssignedRes.coordinates.length - 1];
assert(
    boyStartLeaflet[0] === BOY_INITIAL_LEAFLET[0] &&
    boyStartLeaflet[1] === BOY_INITIAL_LEAFLET[1] &&
    boyEndLeaflet[0] === SHOP_LEAFLET[0] &&
    boyEndLeaflet[1] === SHOP_LEAFLET[1],
    `LIFECYCLE 4: Leaflet coordinates format verified: Start=[${boyStartLeaflet}] (Delivery Boy Lat/Lon), End=[${boyEndLeaflet}] (Shop Lat/Lon)`
);

// -------------------------------------------------------------
// Test 5: PREPARING - Delivery Boy Movement Recalculation
// -------------------------------------------------------------
const preparingMovedRes = simulateRouteController("preparing", true, BOY_MOVED_GEOJSON, null, null);
assert(
    preparingMovedRes.success &&
    preparingMovedRes.distance < preparingAssignedRes.distance &&
    preparingMovedRes.coordinates[0][0] === 28.6180 &&
    preparingMovedRes.coordinates[0][1] === 77.2120,
    `LIFECYCLE 5: Delivery boy movement dynamically recalculated route: distance decreased from ${preparingAssignedRes.distance}km to ${preparingMovedRes.distance}km`
);

// -------------------------------------------------------------
// Test 6: OUT OF DELIVERY - Route Switches to Shop -> Customer
// -------------------------------------------------------------
const outOfDeliveryRes = simulateRouteController("out of delivery", true, BOY_MOVED_GEOJSON, CUST_INITIAL_GEOJSON, null);
assert(
    outOfDeliveryRes.success &&
    outOfDeliveryRes.routeType === "shopToCustomer" &&
    outOfDeliveryRes.path[0] === "Shop" &&
    outOfDeliveryRes.path[outOfDeliveryRes.path.length - 1] === "Customer" &&
    outOfDeliveryRes.coordinates[0][0] === SHOP_LEAFLET[0] &&
    outOfDeliveryRes.coordinates[outOfDeliveryRes.coordinates.length - 1][0] === CUST_INITIAL_LEAFLET[0],
    `LIFECYCLE 6: Status=out of delivery -> Route successfully switched to Shop -> Customer (Start=${outOfDeliveryRes.path[0]}, End=${outOfDeliveryRes.path[outOfDeliveryRes.path.length - 1]}, distance: ${outOfDeliveryRes.distance}km)`
);

// -------------------------------------------------------------
// Test 7: OUT OF DELIVERY - Customer Movement Recalculation
// -------------------------------------------------------------
const outOfDeliveryCustMovedRes = simulateRouteController("out of delivery", true, BOY_MOVED_GEOJSON, CUST_MOVED_GEOJSON, null);
assert(
    outOfDeliveryCustMovedRes.success &&
    outOfDeliveryCustMovedRes.distance < outOfDeliveryRes.distance &&
    outOfDeliveryCustMovedRes.coordinates[outOfDeliveryCustMovedRes.coordinates.length - 1][0] === 28.5950,
    `LIFECYCLE 7: Customer movement dynamically recalculated route: distance decreased from ${outOfDeliveryRes.distance}km to ${outOfDeliveryCustMovedRes.distance}km`
);

// -------------------------------------------------------------
// Test 8: OUT OF DELIVERY - Static Address Fallback Hierarchy
// -------------------------------------------------------------
const staticDeliveryAddress = { latitude: 28.5800, longitude: 77.2400 };
const outOfDeliveryFallbackRes = simulateRouteController("out of delivery", true, BOY_MOVED_GEOJSON, null, staticDeliveryAddress);
assert(
    outOfDeliveryFallbackRes.success &&
    outOfDeliveryFallbackRes.routeType === "shopToCustomer" &&
    outOfDeliveryFallbackRes.distance === outOfDeliveryRes.distance,
    `LIFECYCLE 8: Fallback hierarchy works: static deliveryAddress { lat, lon } used seamlessly when live GPS is absent`
);

// -------------------------------------------------------------
// Test 9: DELIVERED - Active Tracking Stops
// -------------------------------------------------------------
const deliveredRes = simulateRouteController("delivered", true, BOY_MOVED_GEOJSON, CUST_INITIAL_GEOJSON, null);
assert(
    deliveredRes.success &&
    deliveredRes.status === "delivered" &&
    deliveredRes.activeTracking === false &&
    deliveredRes.coordinates.length === 0,
    "LIFECYCLE 9: Status=delivered -> Active route tracking cleanly stopped (activeTracking: false, coordinates: [])"
);

// -------------------------------------------------------------
// Test 10: Coordinate Bounds and [0, 0] Rejection
// -------------------------------------------------------------
let rejectedZero = false;
try {
    calculateShopToCustomerRoute(SHOP_GEOJSON, [0, 0]);
} catch (e) {
    rejectedZero = e.message.includes("not configured");
}
assert(rejectedZero, "SAFETY: [0, 0] coordinates rejected without inventing fake coordinates");

let rejectedBounds = false;
try {
    calculateDeliveryBoyToShopRoute([77.2, 105.0], SHOP_GEOJSON);
} catch (e) {
    rejectedBounds = e.message.includes("latitude must be between -90 and 90");
}
assert(rejectedBounds, "SAFETY: Out-of-bounds coordinates (lat: 105) rejected with clear error");

// -------------------------------------------------------------
// Test 11: Dijkstra Algorithm Unmodified Baseline
// -------------------------------------------------------------
const graph = {
    Shop: { A: 2, B: 5 },
    A: { Shop: 2, C: 2, D: 4 },
    B: { Shop: 5, D: 1 },
    C: { A: 2, Customer: 3 },
    D: { A: 4, B: 1, Customer: 2 },
    Customer: { C: 3, D: 2 }
};
const baselineResult = dijkstra(graph, "Shop", "Customer");
assert(
    baselineResult.distance === 7 &&
    baselineResult.path.join(" -> ") === "Shop -> A -> C -> Customer",
    `DIJKSTRA BASELINE: Shortest path unchanged = ${baselineResult.path.join(" -> ")} (distance: ${baselineResult.distance}km)`
);

console.log(`\n==================================================`);
console.log(`  ALL ${total} TESTS COMPLETED: ${passed}/${total} PASSED`);
console.log(`==================================================\n`);

if (passed !== total) {
    process.exit(1);
}
