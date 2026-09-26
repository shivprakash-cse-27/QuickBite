// roadGraph.js - Road Network Graph and Route Service for Dijkstra
import dijkstra from "./dijkstra.js";

/**
 * Calculate the great-circle distance between two geographic coordinates
 * using the Haversine formula (returns distance in kilometers).
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const toRad = (value) => (Number(value) * Math.PI) / 180;
    const R = 6371; // Earth radius in km

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return Number(distance.toFixed(3)); // precision to meters
}

/**
 * Predefined reference road network intersections with geographic coordinates.
 * Can be extended or replaced with OpenStreetMap / external GIS data.
 */
export const DEFAULT_ROAD_NODES = {
    Junction_North: { latitude: 28.6185, longitude: 77.2080, name: "North Junction" },
    Junction_Central: { latitude: 28.6150, longitude: 77.2120, name: "Central Crossing" },
    Junction_South: { latitude: 28.6110, longitude: 77.2150, name: "South Intersection" },
    Junction_East: { latitude: 28.6140, longitude: 77.2210, name: "East Ring" },
    Junction_West: { latitude: 28.6160, longitude: 77.2020, name: "West Avenue" },
};

/**
 * Validates and normalizes coordinate inputs into a standard object.
 * Supports:
 * - GeoJSON coordinate array: [longitude, latitude]
 * - Object with coordinates array: { coordinates: [lon, lat] }
 * - Object with latitude & longitude or lat & lon: { latitude, longitude } / { lat, lon }
 *
 * @param {Array|Object} coords - Coordinate representation
 * @param {string} label - Context label for error messages
 * @returns {Object} { latitude, longitude, geoJson: [lon, lat] }
 */
export function normalizeCoordinates(coords, label = "Coordinates") {
    if (!coords) {
        throw new Error(`${label} are missing`);
    }

    let lat, lon;

    // Format 1: GeoJSON array [longitude, latitude]
    if (Array.isArray(coords)) {
        if (coords.length < 2) {
            throw new Error(`Invalid ${label}: array must contain [longitude, latitude]`);
        }
        lon = Number(coords[0]);
        lat = Number(coords[1]);
    }
    // Format 2: Object containing GeoJSON location { coordinates: [lon, lat] }
    else if (coords.coordinates && Array.isArray(coords.coordinates)) {
        if (coords.coordinates.length < 2) {
            throw new Error(`Invalid ${label}: coordinates array must contain [longitude, latitude]`);
        }
        lon = Number(coords.coordinates[0]);
        lat = Number(coords.coordinates[1]);
    }
    // Format 3: Object with latitude / longitude or lat / lon
    else if (typeof coords === "object") {
        lat = Number(coords.latitude ?? coords.lat);
        lon = Number(coords.longitude ?? coords.lon);
    } else {
        throw new Error(`Invalid ${label} format: must be GeoJSON array [lon, lat] or object`);
    }

    if (isNaN(lat) || isNaN(lon)) {
        throw new Error(`Invalid ${label}: numeric latitude and longitude required`);
    }

    if (lat < -90 || lat > 90) {
        throw new Error(`Invalid ${label}: latitude must be between -90 and 90 (received ${lat})`);
    }

    if (lon < -180 || lon > 180) {
        throw new Error(`Invalid ${label}: longitude must be between -180 and 180 (received ${lon})`);
    }

    // Default [0, 0] represents unconfigured location
    if (lat === 0 && lon === 0) {
        throw new Error(`${label} are not configured ([0, 0] received)`);
    }

    return {
        latitude: lat,
        longitude: lon,
        geoJson: [lon, lat],
    };
}

/**
 * Builds an interconnected road network graph between Start and End points.
 * Simulates city arterial roads with intermediate junctions and cross-connections.
 */
export function buildRoadNetwork(startCoords, endCoords, startLabel = "Start", endLabel = "End") {
    const s = normalizeCoordinates(startCoords, startLabel);
    const e = normalizeCoordinates(endCoords, endLabel);

    const sLat = s.latitude;
    const sLon = s.longitude;
    const eLat = e.latitude;
    const eLon = e.longitude;

    const dLat = eLat - sLat;
    const dLon = eLon - sLon;

    // Road network junctions between Start and End
    // Path 1 (Northern Boulevard): Start -> Junction_A -> Junction_C -> End
    // Path 2 (Southern Express):   Start -> Junction_B -> Junction_D -> End
    // Cross-connecting roads:      Junction_A <-> Junction_D, Junction_B <-> Junction_C
    const nodeCoords = {
        [startLabel]: { latitude: sLat, longitude: sLon, name: startLabel },
        Junction_A: {
            latitude: Number((sLat + dLat * 0.35 + dLon * 0.15).toFixed(6)),
            longitude: Number((sLon + dLon * 0.30 - dLat * 0.15).toFixed(6)),
            name: "Junction A (Main Blvd)",
        },
        Junction_B: {
            latitude: Number((sLat + dLat * 0.30 - dLon * 0.20).toFixed(6)),
            longitude: Number((sLon + dLon * 0.35 + dLat * 0.20).toFixed(6)),
            name: "Junction B (Market Road)",
        },
        Junction_C: {
            latitude: Number((sLat + dLat * 0.70 + dLon * 0.10).toFixed(6)),
            longitude: Number((sLon + dLon * 0.65 - dLat * 0.10).toFixed(6)),
            name: "Junction C (Cross St)",
        },
        Junction_D: {
            latitude: Number((sLat + dLat * 0.65 - dLon * 0.15).toFixed(6)),
            longitude: Number((sLon + dLon * 0.70 + dLat * 0.15).toFixed(6)),
            name: "Junction D (Park Avenue)",
        },
        [endLabel]: { latitude: eLat, longitude: eLon, name: endLabel },
    };

    // Calculate edge weight using Haversine distance
    const dist = (node1, node2) => {
        const d = calculateHaversineDistance(
            nodeCoords[node1].latitude,
            nodeCoords[node1].longitude,
            nodeCoords[node2].latitude,
            nodeCoords[node2].longitude
        );
        return d > 0 ? d : 0.05;
    };

    // Construct Adjacency Graph with weighted bidirectional edges
    const graph = {
        [startLabel]: {
            Junction_A: dist(startLabel, "Junction_A"),
            Junction_B: dist(startLabel, "Junction_B"),
        },
        Junction_A: {
            [startLabel]: dist(startLabel, "Junction_A"),
            Junction_C: dist("Junction_A", "Junction_C"),
            Junction_D: dist("Junction_A", "Junction_D"),
        },
        Junction_B: {
            [startLabel]: dist(startLabel, "Junction_B"),
            Junction_D: dist("Junction_B", "Junction_D"),
            Junction_C: dist("Junction_B", "Junction_C"),
        },
        Junction_C: {
            Junction_A: dist("Junction_A", "Junction_C"),
            Junction_B: dist("Junction_B", "Junction_C"),
            [endLabel]: dist("Junction_C", endLabel),
        },
        Junction_D: {
            Junction_B: dist("Junction_B", "Junction_D"),
            Junction_A: dist("Junction_A", "Junction_D"),
            [endLabel]: dist("Junction_D", endLabel),
        },
        [endLabel]: {
            Junction_C: dist("Junction_C", endLabel),
            Junction_D: dist("Junction_D", endLabel),
        },
    };

    return { graph, nodeCoords, startNode: startLabel, endNode: endLabel };
}

/**
 * Calculates route for STAGE 1: Delivery Boy LIVE LOCATION -> Shop
 * Used when order.status === "preparing"
 *
 * @param {Array|Object} deliveryBoyCoords - GeoJSON [lon, lat] or coordinate object
 * @param {Array|Object} shopCoords - GeoJSON [lon, lat] or coordinate object
 * @returns {Object} Route result for Leaflet polyline and order tracking
 */
export function calculateDeliveryBoyToShopRoute(deliveryBoyCoords, shopCoords) {
    const startNorm = normalizeCoordinates(deliveryBoyCoords, "Delivery Boy");
    const endNorm = normalizeCoordinates(shopCoords, "Shop");

    const { graph, nodeCoords, startNode, endNode } = buildRoadNetwork(
        startNorm,
        endNorm,
        "DeliveryBoy",
        "Shop"
    );

    const dijkstraResult = dijkstra(graph, startNode, endNode);

    if (!dijkstraResult || dijkstraResult.distance === Infinity || !dijkstraResult.path || dijkstraResult.path.length === 0) {
        throw new Error("No route found between Delivery Boy and Shop");
    }

    const pathDetails = dijkstraResult.path.map((nodeName) => {
        const info = nodeCoords[nodeName] || { name: nodeName, latitude: 0, longitude: 0 };
        return {
            node: nodeName,
            name: info.name || nodeName,
            latitude: info.latitude,
            longitude: info.longitude,
        };
    });

    // Leaflet Polyline format: [[lat, lon], ...]
    const coordinates = pathDetails.map((item) => [item.latitude, item.longitude]);

    return {
        success: true,
        routeType: "deliveryBoyToShop",
        distance: Number(dijkstraResult.distance.toFixed(2)),
        unit: "km",
        path: dijkstraResult.path,
        pathDetails,
        coordinates,
        startLocation: { latitude: startNorm.latitude, longitude: startNorm.longitude },
        destinationLocation: { latitude: endNorm.latitude, longitude: endNorm.longitude },
    };
}

/**
 * Calculates route for STAGE 2: Shop -> Customer LIVE LOCATION
 * Used when order.status === "out of delivery"
 *
 * @param {Array|Object} shopCoords - GeoJSON [lon, lat] or coordinate object
 * @param {Array|Object} customerCoords - GeoJSON [lon, lat] or coordinate object
 * @returns {Object} Route result for Leaflet polyline and order tracking
 */
export function calculateShopToCustomerRoute(shopCoords, customerCoords) {
    const startNorm = normalizeCoordinates(shopCoords, "Shop");
    const endNorm = normalizeCoordinates(customerCoords, "Customer");

    const { graph, nodeCoords, startNode, endNode } = buildRoadNetwork(
        startNorm,
        endNorm,
        "Shop",
        "Customer"
    );

    const dijkstraResult = dijkstra(graph, startNode, endNode);

    if (!dijkstraResult || dijkstraResult.distance === Infinity || !dijkstraResult.path || dijkstraResult.path.length === 0) {
        throw new Error("No route found between Shop and Customer");
    }

    const pathDetails = dijkstraResult.path.map((nodeName) => {
        const info = nodeCoords[nodeName] || { name: nodeName, latitude: 0, longitude: 0 };
        return {
            node: nodeName,
            name: info.name || nodeName,
            latitude: info.latitude,
            longitude: info.longitude,
        };
    });

    // Leaflet Polyline format: [[lat, lon], ...]
    const coordinates = pathDetails.map((item) => [item.latitude, item.longitude]);

    return {
        success: true,
        routeType: "shopToCustomer",
        distance: Number(dijkstraResult.distance.toFixed(2)),
        unit: "km",
        path: dijkstraResult.path,
        pathDetails,
        coordinates,
        startLocation: { latitude: startNorm.latitude, longitude: startNorm.longitude },
        destinationLocation: { latitude: endNorm.latitude, longitude: endNorm.longitude },
    };
}

/**
 * Backward compatibility alias for calculateShopToCustomerRoute
 */
export function calculateDeliveryRoute(shopCoords, customerCoords) {
    return calculateShopToCustomerRoute(shopCoords, customerCoords);
}

export default {
    calculateHaversineDistance,
    normalizeCoordinates,
    buildRoadNetwork,
    calculateDeliveryBoyToShopRoute,
    calculateShopToCustomerRoute,
    calculateDeliveryRoute,
    DEFAULT_ROAD_NODES,
};
