// test-route-service.js - Comprehensive Tests for Dijkstra Road Graph Service
import dijkstra from "./dijkstra.js";
import {
    calculateHaversineDistance,
    buildRoadNetwork,
    calculateDeliveryRoute,
} from "./roadGraph.js";

console.log("========================================");
console.log("  QUICKBITE DIJKSTRA ROUTE SERVICE TESTS ");
console.log("========================================\n");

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
// Test 1: Baseline Dijkstra Algorithm Test (existing behavior)
// -------------------------------------------------------------
const testGraph1 = {
    Shop: { A: 2, B: 5 },
    A: { Shop: 2, C: 2, D: 4 },
    B: { Shop: 5, D: 1 },
    C: { A: 2, Customer: 3 },
    D: { A: 4, B: 1, Customer: 2 },
    Customer: { C: 3, D: 2 },
};

const result1 = dijkstra(testGraph1, "Shop", "Customer");
assert(
    result1.distance === 7 && result1.path.join("->") === "Shop->A->C->Customer",
    `Existing Dijkstra baseline test (distance: ${result1.distance}, path: ${result1.path.join(" -> ")})`
);

// -------------------------------------------------------------
// Test 2: Different Route When Weights Change
// -------------------------------------------------------------
// If edge B -> D is reduced or A -> C becomes congested (higher weight)
const testGraph2 = {
    Shop: { A: 2, B: 3 },
    A: { Shop: 2, C: 10, D: 4 },
    B: { Shop: 3, D: 1 },
    C: { A: 10, Customer: 3 },
    D: { A: 4, B: 1, Customer: 1 },
    Customer: { C: 3, D: 1 },
};

const result2 = dijkstra(testGraph2, "Shop", "Customer");
assert(
    result2.distance === 5 && result2.path.join("->") === "Shop->B->D->Customer",
    `Alternative route selected when weights change (distance: ${result2.distance}, path: ${result2.path.join(" -> ")})`
);

// -------------------------------------------------------------
// Test 3: Unreachable Destination Handling
// -------------------------------------------------------------
const disconnectedGraph = {
    Shop: { A: 2 },
    A: { Shop: 2 },
    Customer: { B: 1 },
    B: { Customer: 1 },
};

const result3 = dijkstra(disconnectedGraph, "Shop", "Customer");
assert(
    result3.distance === Infinity,
    `Unreachable destination correctly returns distance Infinity`
);

// -------------------------------------------------------------
// Test 4: Missing Coordinates Error Handling
// -------------------------------------------------------------
let errorThrown = false;
try {
    calculateDeliveryRoute(null, { latitude: 28.6, longitude: 77.2 });
} catch (e) {
    errorThrown = true;
}
assert(errorThrown, "Missing shop coordinates throws proper error");

errorThrown = false;
try {
    calculateDeliveryRoute({ latitude: 28.6, longitude: 77.2 }, null);
} catch (e) {
    errorThrown = true;
}
assert(errorThrown, "Missing customer coordinates throws proper error");

// -------------------------------------------------------------
// Test 5: Real QuickBite Shop to Customer Delivery Route
// -------------------------------------------------------------
const quickBiteShop = { latitude: 28.6139, longitude: 77.2090 }; // Connaught Place, New Delhi
const quickBiteCustomer = { latitude: 28.6304, longitude: 77.2177 }; // New Delhi Railway Station Area

const routeResult = calculateDeliveryRoute(quickBiteShop, quickBiteCustomer);

assert(
    routeResult.success === true &&
    routeResult.distance > 0 &&
    routeResult.path.length >= 3 &&
    routeResult.path[0] === "Shop" &&
    routeResult.path[routeResult.path.length - 1] === "Customer",
    `Real QuickBite delivery route calculated (Distance: ${routeResult.distance} ${routeResult.unit}, Path: ${routeResult.path.join(" -> ")})`
);

assert(
    Array.isArray(routeResult.coordinates) &&
    routeResult.coordinates.length === routeResult.path.length &&
    Array.isArray(routeResult.coordinates[0]) &&
    routeResult.coordinates[0][0] === quickBiteShop.latitude,
    `Leaflet coordinate points generated correctly (${routeResult.coordinates.length} waypoints ready for Polyline)`
);

console.log("\n========================================");
console.log(`RESULTS: ${passed} / ${total} tests passed!`);
console.log("========================================\n");

if (passed === total) {
    process.exit(0);
} else {
    process.exit(1);
}
