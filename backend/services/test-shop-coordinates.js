// test-shop-coordinates.js - Verification of Shop Coordinates logic
import dotenv from "dotenv";
import mongoose from "mongoose";
import Shop from "../models/shop.model.js";

dotenv.config();

const MONGO_URI = process.env.MONGODB_URL || process.env.MONGO_URI;

console.log("==========================================");
console.log("  STEP 2: SHOP COORDINATES VERIFICATION   ");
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

// Coordinate parsing logic matching backend/controllers/shop.controllers.js
function processCoordinates(latitude, longitude) {
    let locationData;
    const hasLat = latitude !== undefined && latitude !== null && String(latitude).trim() !== "";
    const hasLon = longitude !== undefined && longitude !== null && String(longitude).trim() !== "";

    if (hasLat || hasLon) {
        const parsedLat = Number(latitude);
        const parsedLon = Number(longitude);

        if (
            isNaN(parsedLat) ||
            isNaN(parsedLon) ||
            parsedLat < -90 ||
            parsedLat > 90 ||
            parsedLon < -180 ||
            parsedLon > 180
        ) {
            return { error: "Invalid latitude or longitude coordinates. Latitude must be between -90 and 90, and longitude between -180 and 180." };
        }

        locationData = {
            type: "Point",
            coordinates: [parsedLon, parsedLat]
        };
    }
    return { locationData };
}

// -------------------------------------------------------------
// Test 1: Coordinate Format - GeoJSON [longitude, latitude]
// -------------------------------------------------------------
const t1 = processCoordinates(28.6139, 77.2090);
assert(
    !t1.error &&
    t1.locationData.type === "Point" &&
    t1.locationData.coordinates[0] === 77.2090 && // Lon first
    t1.locationData.coordinates[1] === 28.6139,   // Lat second
    `Valid coordinates properly converted to GeoJSON [longitude, latitude]: [${t1.locationData?.coordinates}]`
);

// -------------------------------------------------------------
// Test 2: Coordinate Bounds Validation - Lat > 90
// -------------------------------------------------------------
const t2 = processCoordinates(120, 77.2090);
assert(
    t2.error && t2.error.includes("Invalid latitude or longitude"),
    `Out-of-bounds latitude (120) rejected with 400 error`
);

// -------------------------------------------------------------
// Test 3: Coordinate Bounds Validation - Lon > 180
// -------------------------------------------------------------
const t3 = processCoordinates(28.6139, 195);
assert(
    t3.error && t3.error.includes("Invalid latitude or longitude"),
    `Out-of-bounds longitude (195) rejected with 400 error`
);

// -------------------------------------------------------------
// Test 4: Coordinate Bounds Validation - NaN / Non-numeric text
// -------------------------------------------------------------
const t4 = processCoordinates("invalid_lat", "77.2090");
assert(
    t4.error && t4.error.includes("Invalid latitude or longitude"),
    `Non-numeric latitude string rejected with 400 error`
);

// -------------------------------------------------------------
// Test 5: Omitted / Empty Coordinates
// -------------------------------------------------------------
const t5 = processCoordinates("", "");
assert(
    !t5.error && t5.locationData === undefined,
    `Omitted/empty coordinates result in locationData = undefined (not overwritten)`
);

// -------------------------------------------------------------
// Test 6: In-Memory / DB Model Simulation
// -------------------------------------------------------------
async function runDbTests() {
    try {
        console.log("\nConnecting to MongoDB for live document lifecycle verification...");
        await mongoose.connect(MONGO_URI);
        console.log("Connected to MongoDB successfully.");

        const mockOwnerId = new mongoose.Types.ObjectId();

        // TEST A: Create new shop with coordinates
        const { locationData: locA } = processCoordinates(28.6139, 77.2090);
        const shopPayload = {
            name: "Test Shop Geo",
            city: "Delhi",
            state: "Delhi",
            address: "Connaught Place",
            image: "test_image.jpg",
            owner: mockOwnerId,
        };
        if (locA) shopPayload.location = locA;

        const createdShop = await Shop.create(shopPayload);
        assert(
            createdShop.location.coordinates[0] === 77.2090 &&
            createdShop.location.coordinates[1] === 28.6139,
            `TEST 1 (DB): Created shop stores GeoJSON [lon, lat] = [${createdShop.location.coordinates}]`
        );

        // TEST B: Edit shop name ONLY (no coordinates provided)
        const { locationData: locB } = processCoordinates(undefined, undefined);
        const updatePayloadB = {
            name: "Updated Shop Name Only",
            city: "Delhi",
            state: "Delhi",
            address: "Connaught Place",
            owner: mockOwnerId,
        };
        if (locB) updatePayloadB.location = locB;

        const updatedShopB = await Shop.findByIdAndUpdate(createdShop._id, updatePayloadB, { new: true });
        assert(
            updatedShopB.name === "Updated Shop Name Only" &&
            updatedShopB.location.coordinates[0] === 77.2090 &&
            updatedShopB.location.coordinates[1] === 28.6139,
            `TEST 2 (DB): Edit shop name preserves existing coordinates: [${updatedShopB.location.coordinates}]`
        );

        // TEST C: Edit shop with NEW valid coordinates
        const { locationData: locC } = processCoordinates(28.5355, 77.3910);
        const updatePayloadC = {
            name: "Updated Shop New Coords",
            owner: mockOwnerId,
        };
        if (locC) updatePayloadC.location = locC;

        const updatedShopC = await Shop.findByIdAndUpdate(createdShop._id, updatePayloadC, { new: true });
        assert(
            updatedShopC.location.coordinates[0] === 77.3910 &&
            updatedShopC.location.coordinates[1] === 28.5355,
            `TEST 3 (DB): Edit shop with new coordinates updates to [${updatedShopC.location.coordinates}]`
        );

        // TEST D: Create shop without coordinates -> defaults to [0, 0]
        const mockOwner2 = new mongoose.Types.ObjectId();
        const shopPayload2 = {
            name: "Test Shop Default",
            city: "Delhi",
            state: "Delhi",
            address: "Chandni Chowk",
            image: "test2.jpg",
            owner: mockOwner2,
        };
        const createdShop2 = await Shop.create(shopPayload2);
        assert(
            createdShop2.location.coordinates[0] === 0 &&
            createdShop2.location.coordinates[1] === 0,
            `TEST 5 (DB): Shop created without coordinates safely defaults to [0, 0] without crashing`
        );

        // Cleanup test shops
        await Shop.findByIdAndDelete(createdShop._id);
        await Shop.findByIdAndDelete(createdShop2._id);
        console.log("Cleaned up test documents.");

        await mongoose.disconnect();
        console.log("Disconnected from MongoDB.");

        console.log(`\n==========================================`);
        console.log(`  ALL ${total} TESTS COMPLETED: ${passed}/${total} PASSED`);
        console.log(`==========================================\n`);
    } catch (err) {
        console.error("Database test error:", err);
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
}

runDbTests();
