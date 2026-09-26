// test-roadGraph.js - Test suite for roadGraph.js route calculations
import dijkstra from "./dijkstra.js";
import {
    calculateHaversineDistance,
    normalizeCoordinates,
    buildRoadNetwork,
    calculateDeliveryBoyToShopRoute,
    calculateShopToCustomerRoute,
    calculateDeliveryRoute,
} from "./roadGraph.js";

console.log("==========================================");
console.log("  STEP 3: ROAD GRAPH SERVICE TEST SUITE   ");
console.log("==========================================\n");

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
// Test 1: Coordinate Normalization - GeoJSON array [lon, lat]
// -------------------------------------------------------------
const geoJsonCoord = [77.2090, 28.6139]; // Delhi [lon, lat]
const norm1 = normalizeCoordinates(geoJsonCoord, "Shop");
assert(
    norm1.latitude === 28.6139 &&
    norm1.longitude === 77.2090 &&
    norm1.geoJson[0] === 77.2090 &&
    norm1.geoJson[1] === 28.6139,
    `GeoJSON array [lon, lat] correctly normalized (lat: ${norm1.latitude}, lon: ${norm1.longitude})`
);

// -------------------------------------------------------------
// Test 2: Coordinate Normalization - Object formats
// -------------------------------------------------------------
const objCoord1 = { latitude: 28.6200, longitude: 77.2100 };
const objCoord2 = { lat: 28.6200, lon: 77.2100 };
const norm2a = normalizeCoordinates(objCoord1, "DeliveryBoy");
const norm2b = normalizeCoordinates(objCoord2, "DeliveryBoy");
assert(
    norm2a.latitude === 28.6200 && norm2a.longitude === 77.2100 &&
    norm2b.latitude === 28.6200 && norm2b.longitude === 77.2100,
    `Object formats ({ latitude, longitude } and { lat, lon }) correctly normalized`
);

// -------------------------------------------------------------
// Test 3: Coordinate Validation - Out-of-bounds rejection
// -------------------------------------------------------------
let errLat = false;
try {
    normalizeCoordinates([77.2090, 95], "Shop"); // lat 95 > 90
} catch (e) {
    errLat = e.message.includes("latitude must be between -90 and 90");
}
assert(errLat, `Out-of-bounds latitude (95) correctly rejected`);

let errLon = false;
try {
    normalizeCoordinates([195, 28.6139], "Shop"); // lon 195 > 180
} catch (e) {
    errLon = e.message.includes("longitude must be between -180 and 180");
}
assert(errLon, `Out-of-bounds longitude (195) correctly rejected`);

// -------------------------------------------------------------
// Test 4: Coordinate Validation - [0, 0] unconfigured rejection
// -------------------------------------------------------------
let errZero = false;
try {
    normalizeCoordinates([0, 0], "Shop");
} catch (e) {
    errZero = e.message.includes("not configured");
}
assert(errZero, `Unconfigured coordinates [0, 0] correctly rejected with descriptive message`);

// -------------------------------------------------------------
// Test 5: STAGE 1 ROUTE: Delivery Boy -> Shop
// -------------------------------------------------------------
// Delivery boy at Connaught Place Outer Circle, Shop at Inner Circle
const deliveryBoyGeoJson = [77.2190, 28.6310]; // [lon, lat]
const shopGeoJson = [77.2090, 28.6139];        // [lon, lat]

const stage1Result = calculateDeliveryBoyToShopRoute(deliveryBoyGeoJson, shopGeoJson);

assert(
    stage1Result.success === true &&
    stage1Result.routeType === "deliveryBoyToShop" &&
    stage1Result.distance > 0 &&
    stage1Result.path[0] === "DeliveryBoy" &&
    stage1Result.path[stage1Result.path.length - 1] === "Shop" &&
    Array.isArray(stage1Result.coordinates) &&
    stage1Result.coordinates.length === stage1Result.path.length,
    `Stage 1 (Delivery Boy -> Shop): Type="${stage1Result.routeType}", Distance=${stage1Result.distance}km, Path="${stage1Result.path.join(" -> ")}"`
);

// Verify Leaflet polyline coordinate format: [lat, lon]
const firstCoord = stage1Result.coordinates[0];
assert(
    firstCoord[0] === 28.6310 && firstCoord[1] === 77.2190,
    `Leaflet coordinate pairs formatted as [latitude, longitude]: [${firstCoord}]`
);

// -------------------------------------------------------------
// Test 6: STAGE 2 ROUTE: Shop -> Customer
// -------------------------------------------------------------
// Shop in Delhi, Customer in Noida/South Delhi
const customerGeoJson = [77.2400, 28.5800]; // [lon, lat]

const stage2Result = calculateShopToCustomerRoute(shopGeoJson, customerGeoJson);

assert(
    stage2Result.success === true &&
    stage2Result.routeType === "shopToCustomer" &&
    stage2Result.distance > 0 &&
    stage2Result.path[0] === "Shop" &&
    stage2Result.path[stage2Result.path.length - 1] === "Customer" &&
    Array.isArray(stage2Result.coordinates) &&
    stage2Result.coordinates.length === stage2Result.path.length,
    `Stage 2 (Shop -> Customer): Type="${stage2Result.routeType}", Distance=${stage2Result.distance}km, Path="${stage2Result.path.join(" -> ")}"`
);

// -------------------------------------------------------------
// Test 7: Backward Compatibility: calculateDeliveryRoute
// -------------------------------------------------------------
const legacyResult = calculateDeliveryRoute(shopGeoJson, customerGeoJson);
assert(
    legacyResult.success === true &&
    legacyResult.routeType === "shopToCustomer" &&
    legacyResult.distance === stage2Result.distance,
    `calculateDeliveryRoute alias successfully delegates to calculateShopToCustomerRoute`
);

// -------------------------------------------------------------
// Test 8: Missing input handling
// -------------------------------------------------------------
let missingErr = false;
try {
    calculateDeliveryBoyToShopRoute(null, shopGeoJson);
} catch (e) {
    missingErr = e.message.includes("Delivery Boy are missing");
}
assert(missingErr, `Missing delivery boy coordinates safely throws informative error`);

console.log(`\n==========================================`);
console.log(`  ALL ${total} TESTS COMPLETED: ${passed}/${total} PASSED`);
console.log(`==========================================\n`);
