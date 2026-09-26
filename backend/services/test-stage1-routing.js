// test-stage1-routing.js - Verification of STAGE 1 (preparing) Delivery Boy -> Shop Routing
import dijkstra from "./dijkstra.js";
import {
    calculateDeliveryBoyToShopRoute,
    calculateShopToCustomerRoute,
} from "./roadGraph.js";

console.log("==================================================");
console.log("  STEP 4: STAGE 1 (PREPARING) ROUTING TEST SUITE  ");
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
// Test 1: Delivery Boy LIVE LOCATION -> Shop Route Calculation
// -------------------------------------------------------------
// Delivery boy at Connaught Place Outer Circle, Shop at Inner Circle
const deliveryBoyGeoJson = [77.2190, 28.6310]; // GeoJSON [longitude, latitude]
const shopGeoJson = [77.2090, 28.6139];        // GeoJSON [longitude, latitude]

const result1 = calculateDeliveryBoyToShopRoute(deliveryBoyGeoJson, shopGeoJson);

assert(
    result1.success === true &&
    result1.routeType === "deliveryBoyToShop" &&
    result1.distance > 0 &&
    result1.path[0] === "DeliveryBoy" &&
    result1.path[result1.path.length - 1] === "Shop",
    `Stage 1 Route: Delivery Boy -> Shop calculated (type="${result1.routeType}", distance=${result1.distance}km, path="${result1.path.join(" -> ")}")`
);

// -------------------------------------------------------------
// Test 2: Leaflet Coordinates Output Format
// -------------------------------------------------------------
const firstCoord = result1.coordinates[0];
const lastCoord = result1.coordinates[result1.coordinates.length - 1];

assert(
    Array.isArray(result1.coordinates) &&
    result1.coordinates.length >= 2 &&
    firstCoord[0] === 28.6310 && firstCoord[1] === 77.2190 && // Delivery Boy Lat, Lon
    lastCoord[0] === 28.6139 && lastCoord[1] === 77.2090,     // Shop Lat, Lon
    `Leaflet waypoints correctly formatted as [latitude, longitude] pairs: Start=[${firstCoord}], End=[${lastCoord}]`
);

// -------------------------------------------------------------
// Test 3: Route Recalculation When Delivery Boy Moves
// -------------------------------------------------------------
// Delivery boy moves closer to the shop
const movedDeliveryBoyGeoJson = [77.2120, 28.6180];
const result3 = calculateDeliveryBoyToShopRoute(movedDeliveryBoyGeoJson, shopGeoJson);

assert(
    result3.success === true &&
    result3.routeType === "deliveryBoyToShop" &&
    result3.distance < result1.distance &&
    result3.coordinates[0][0] === 28.6180 &&
    result3.coordinates[0][1] === 77.2120,
    `Route recalculation on movement: Distance decreased from ${result1.distance}km to ${result3.distance}km as delivery boy moved closer`
);

// -------------------------------------------------------------
// Test 4: Missing Delivery Boy Coordinates Handled Safely
// -------------------------------------------------------------
let missingBoyErr = false;
try {
    calculateDeliveryBoyToShopRoute(null, shopGeoJson);
} catch (e) {
    missingBoyErr = e.message.includes("Delivery Boy are missing");
}
assert(missingBoyErr, `Missing delivery boy coordinates safely caught and rejected without inventing coordinates`);

// -------------------------------------------------------------
// Test 5: Missing Shop Coordinates Handled Safely
// -------------------------------------------------------------
let missingShopErr = false;
try {
    calculateDeliveryBoyToShopRoute(deliveryBoyGeoJson, null);
} catch (e) {
    missingShopErr = e.message.includes("Shop are missing");
}
assert(missingShopErr, `Missing shop coordinates safely caught and rejected without inventing coordinates`);

// -------------------------------------------------------------
// Test 6: Default [0, 0] Coordinates Treated As Unconfigured
// -------------------------------------------------------------
let zeroCoordErr = false;
try {
    calculateDeliveryBoyToShopRoute([0, 0], shopGeoJson);
} catch (e) {
    zeroCoordErr = e.message.includes("not configured");
}
assert(zeroCoordErr, `Default unconfigured coordinates [0, 0] safely rejected`);

// -------------------------------------------------------------
// Test 7: Out-of-Delivery Route Still Preserved
// -------------------------------------------------------------
const customerGeoJson = [77.2400, 28.5800];
const outOfDeliveryResult = calculateShopToCustomerRoute(shopGeoJson, customerGeoJson);

assert(
    outOfDeliveryResult.success === true &&
    outOfDeliveryResult.routeType === "shopToCustomer" &&
    outOfDeliveryResult.path[0] === "Shop" &&
    outOfDeliveryResult.path[outOfDeliveryResult.path.length - 1] === "Customer",
    `Existing out of delivery behavior preserved: Shop -> Customer (distance=${outOfDeliveryResult.distance}km)`
);

console.log(`\n==================================================`);
console.log(`  ALL ${total} TESTS COMPLETED: ${passed}/${total} PASSED`);
console.log(`==================================================\n`);
