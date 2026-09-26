// test-stage2-routing.js - Verification of STAGE 2 (out of delivery) Shop -> Customer Routing
import dijkstra from "./dijkstra.js";
import {
    calculateShopToCustomerRoute,
    calculateDeliveryBoyToShopRoute,
    normalizeCoordinates,
} from "./roadGraph.js";

console.log("==================================================");
console.log(" STEP 5: STAGE 2 (OUT OF DELIVERY) ROUTING TESTS ");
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

// -------------------------------------------------------------
// Test 1: Shop -> Customer Live Route Calculation
// -------------------------------------------------------------
const shopGeoJson = [77.2090, 28.6139];        // Connaught Place Shop [lon, lat]
const customerLiveGeoJson = [77.2400, 28.5800]; // Customer Live Location [lon, lat]

const result1 = calculateShopToCustomerRoute(shopGeoJson, customerLiveGeoJson);

assert(
    result1.success === true &&
    result1.routeType === "shopToCustomer" &&
    result1.distance > 0 &&
    result1.path[0] === "Shop" &&
    result1.path[result1.path.length - 1] === "Customer",
    `Stage 2 Route: Shop -> Customer calculated (type="${result1.routeType}", distance=${result1.distance}km, path="${result1.path.join(" -> ")}")`
);

// -------------------------------------------------------------
// Test 2: Leaflet Format Coordinates Output
// -------------------------------------------------------------
const firstCoord = result1.coordinates[0];
const lastCoord = result1.coordinates[result1.coordinates.length - 1];

assert(
    Array.isArray(result1.coordinates) &&
    result1.coordinates.length >= 2 &&
    firstCoord[0] === 28.6139 && firstCoord[1] === 77.2090 && // Shop Lat, Lon
    lastCoord[0] === 28.5800 && lastCoord[1] === 77.2400,     // Customer Lat, Lon
    `Leaflet waypoints correctly formatted as [lat, lon]: Start=[${firstCoord}], End=[${lastCoord}]`
);

// -------------------------------------------------------------
// Test 3: Customer Location Dynamic Update / Recalculation
// -------------------------------------------------------------
const customerMovedGeoJson = [77.2250, 28.5950]; // Customer moves closer to shop
const result3 = calculateShopToCustomerRoute(shopGeoJson, customerMovedGeoJson);

assert(
    result3.success === true &&
    result3.routeType === "shopToCustomer" &&
    result3.distance < result1.distance &&
    result3.coordinates[result3.coordinates.length - 1][0] === 28.5950 &&
    result3.coordinates[result3.coordinates.length - 1][1] === 77.2250,
    `Route recalculates dynamically when customer moves: Distance decreased from ${result1.distance}km to ${result3.distance}km`
);

// -------------------------------------------------------------
// Test 4: Static Delivery Address Fallback Normalization
// -------------------------------------------------------------
// When customer live GPS is unavailable, fallback address coordinates { latitude, longitude }
const fallbackAddress = { latitude: 28.5800, longitude: 77.2400 };
const normalizedFallback = normalizeCoordinates(fallbackAddress, "Customer Delivery Address");

assert(
    normalizedFallback.latitude === 28.5800 &&
    normalizedFallback.longitude === 77.2400 &&
    normalizedFallback.geoJson[0] === 77.2400 &&
    normalizedFallback.geoJson[1] === 28.5800,
    `Static delivery address successfully normalized to GeoJSON [${normalizedFallback.geoJson}] for fallback routing`
);

// -------------------------------------------------------------
// Test 5: Missing Customer Coordinates Handled Safely
// -------------------------------------------------------------
let missingCustErr = false;
try {
    calculateShopToCustomerRoute(shopGeoJson, null);
} catch (e) {
    missingCustErr = e.message.includes("Customer are missing");
}
assert(missingCustErr, `Missing customer coordinates safely caught and rejected without inventing fake coordinates`);

// -------------------------------------------------------------
// Test 6: Missing Shop Coordinates Handled Safely
// -------------------------------------------------------------
let missingShopErr = false;
try {
    calculateShopToCustomerRoute(null, customerLiveGeoJson);
} catch (e) {
    missingShopErr = e.message.includes("Shop are missing");
}
assert(missingShopErr, `Missing shop coordinates safely caught and rejected without inventing fake coordinates`);

// -------------------------------------------------------------
// Test 7: Default [0, 0] Unconfigured Coordinates Safely Rejected
// -------------------------------------------------------------
let zeroCustErr = false;
try {
    calculateShopToCustomerRoute(shopGeoJson, [0, 0]);
} catch (e) {
    zeroCustErr = e.message.includes("not configured");
}
assert(zeroCustErr, `Default unconfigured coordinates [0, 0] safely rejected for customer`);

// -------------------------------------------------------------
// Test 8: Stage 1 (Preparing) Behavior Intact & Preserved
// -------------------------------------------------------------
const deliveryBoyGeoJson = [77.2190, 28.6310];
const stage1Result = calculateDeliveryBoyToShopRoute(deliveryBoyGeoJson, shopGeoJson);

assert(
    stage1Result.success === true &&
    stage1Result.routeType === "deliveryBoyToShop" &&
    stage1Result.path[0] === "DeliveryBoy" &&
    stage1Result.path[stage1Result.path.length - 1] === "Shop",
    `Stage 1 (preparing) route intact: Delivery Boy -> Shop (distance=${stage1Result.distance}km)`
);

// -------------------------------------------------------------
// Test 9: Dijkstra Baseline Algorithm 100% Unmodified
// -------------------------------------------------------------
const graph = {
    Shop: { A: 2, B: 5 },
    A: { Shop: 2, C: 2, D: 4 },
    B: { Shop: 5, D: 1 },
    C: { A: 2, Customer: 3 },
    D: { A: 4, B: 1, Customer: 2 },
    Customer: { C: 3, D: 2 }
};
const baselineRoute = dijkstra(graph, "Shop", "Customer");

assert(
    baselineRoute.distance === 7 &&
    baselineRoute.path.join(" -> ") === "Shop -> A -> C -> Customer",
    `Baseline dijkstra.js intact: Shortest path Shop -> Customer = ${baselineRoute.path.join(" -> ")} (distance: ${baselineRoute.distance}km)`
);

console.log(`\n==================================================`);
console.log(`  ALL ${total} TESTS COMPLETED: ${passed}/${total} PASSED`);
console.log(`==================================================\n`);

if (passed !== total) {
    process.exit(1);
}
