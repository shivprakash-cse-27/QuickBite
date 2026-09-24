// run-all-tests.js - Complete End-to-End Test Suite for QuickBite Dijkstra Integration
import dijkstra from "./dijkstra.js";
import {
    calculateHaversineDistance,
    buildRoadNetwork,
    calculateDeliveryRoute,
    DEFAULT_ROAD_NODES,
} from "./roadGraph.js";

console.log("\n========================================================");
console.log("       QUICKBITE DIJKSTRA FULL VERIFICATION SUITE       ");
console.log("========================================================\n");

let passedCount = 0;
let failedCount = 0;

function runTest(testName, testFn) {
    try {
        const result = testFn();
        if (result === false) {
            console.error(`❌ [FAIL] ${testName}`);
            failedCount++;
        } else {
            console.log(`✅ [PASS] ${testName}`);
            passedCount++;
        }
    } catch (error) {
        console.error(`❌ [ERROR] ${testName}: ${error.message}`);
        failedCount++;
    }
}

// -------------------------------------------------------------
// Test 1: Original Baseline Dijkstra Test
// -------------------------------------------------------------
runTest("Test 1: Original Dijkstra Baseline Algorithm", () => {
    const graph = {
        Shop: { A: 2, B: 5 },
        A: { Shop: 2, C: 2, D: 4 },
        B: { Shop: 5, D: 1 },
        C: { A: 2, Customer: 3 },
        D: { A: 4, B: 1, Customer: 2 },
        Customer: { C: 3, D: 2 },
    };
    const res = dijkstra(graph, "Shop", "Customer");
    const isCorrect = res.distance === 7 && res.path.join(" -> ") === "Shop -> A -> C -> Customer";
    console.log(`    Result: Distance = ${res.distance}, Path = ${res.path.join(" -> ")}`);
    return isCorrect;
});

// -------------------------------------------------------------
// Test 2: Different Route with Adjusted Edge Weights
// -------------------------------------------------------------
runTest("Test 2: Different Route When Road Weights Change", () => {
    const graph = {
        Shop: { A: 4, B: 1 },
        A: { Shop: 4, C: 2 },
        B: { Shop: 1, D: 2 },
        C: { A: 2, Customer: 5 },
        D: { B: 2, Customer: 2 },
        Customer: { C: 5, D: 2 },
    };
    const res = dijkstra(graph, "Shop", "Customer");
    const isCorrect = res.distance === 5 && res.path.join(" -> ") === "Shop -> B -> D -> Customer";
    console.log(`    Result: Distance = ${res.distance}, Path = ${res.path.join(" -> ")}`);
    return isCorrect;
});

// -------------------------------------------------------------
// Test 3: Unreachable Destination Handling
// -------------------------------------------------------------
runTest("Test 3: Unreachable Destination Handling", () => {
    const graph = {
        Shop: { A: 3 },
        A: { Shop: 3 },
        Customer: { B: 2 },
        B: { Customer: 2 },
    };
    const res = dijkstra(graph, "Shop", "Customer");
    const isCorrect = res.distance === Infinity;
    console.log(`    Result: Distance = ${res.distance} (Infinite distance as expected)`);
    return isCorrect;
});

// -------------------------------------------------------------
// Test 4: Missing Coordinates Validation
// -------------------------------------------------------------
runTest("Test 4: Missing Coordinates Validation", () => {
    let shopErr = false;
    let custErr = false;
    try {
        calculateDeliveryRoute(null, { latitude: 28.6, longitude: 77.2 });
    } catch (e) {
        shopErr = true;
    }

    try {
        calculateDeliveryRoute({ latitude: 28.6, longitude: 77.2 }, { latitude: undefined, longitude: 77.2 });
    } catch (e) {
        custErr = true;
    }

    console.log(`    Missing shop handled: ${shopErr}, Missing customer handled: ${custErr}`);
    return shopErr && custErr;
});

// -------------------------------------------------------------
// Test 5: Real QuickBite Shop to Customer Delivery Route
// -------------------------------------------------------------
runTest("Test 5: Real QuickBite Shop / Customer Route Calculation", () => {
    const shop = { latitude: 28.6139, longitude: 77.2090 };      // Connaught Place Shop
    const customer = { latitude: 28.6315, longitude: 77.2167 };  // Customer Address

    const result = calculateDeliveryRoute(shop, customer);
    const valid =
        result.success === true &&
        result.distance > 0 &&
        result.path[0] === "Shop" &&
        result.path[result.path.length - 1] === "Customer" &&
        Array.isArray(result.coordinates) &&
        result.coordinates.length === result.path.length;

    console.log(`    Distance: ${result.distance} ${result.unit}`);
    console.log(`    Path: ${result.path.join(" ➔ ")}`);
    console.log(`    Leaflet Waypoints Count: ${result.coordinates.length}`);
    return valid;
});

// -------------------------------------------------------------
// Test 6: Haversine Calculation Accuracy
// -------------------------------------------------------------
runTest("Test 6: Haversine Geodesic Distance Calculation", () => {
    // Distance between Delhi (28.6139, 77.2090) and Mumbai (19.0760, 72.8777) ~ 1148 km
    const dist = calculateHaversineDistance(28.6139, 77.2090, 19.0760, 72.8777);
    const isReasonable = dist > 1100 && dist < 1200;
    console.log(`    Computed Delhi-Mumbai Distance: ${dist} km`);
    return isReasonable;
});

// -------------------------------------------------------------
// Summary
// -------------------------------------------------------------
console.log("\n========================================================");
console.log(`                 TEST SUMMARY: ${passedCount} / ${passedCount + failedCount} PASSED                 `);
console.log("========================================================\n");

if (failedCount === 0) {
    console.log("🎉 ALL TESTS PASSED SUCCESSFULLY! Routing system is 100% verified.\n");
    process.exit(0);
} else {
    console.error("❌ Some tests failed.\n");
    process.exit(1);
}
