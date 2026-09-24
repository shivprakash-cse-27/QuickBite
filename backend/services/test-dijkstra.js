// test-dijkstra.js

import dijkstra from "./dijkstra.js";

// -----------------------------------
// Road Graph
// -----------------------------------

const graph = {
    Shop: {
        A: 2,
        B: 5
    },

    A: {
        Shop: 2,
        C: 2,
        D: 4
    },

    B: {
        Shop: 5,
        D: 1
    },

    C: {
        A: 2,
        Customer: 3
    },

    D: {
        A: 4,
        B: 1,
        Customer: 2
    },

    Customer: {
        C: 3,
        D: 2
    }
};

// -----------------------------------
// Run Dijkstra
// -----------------------------------

const result = dijkstra(
    graph,
    "Shop",
    "Customer"
);

// -----------------------------------
// Display Result
// -----------------------------------

console.log("--------------------------------");
console.log("      DIJKSTRA TEST");
console.log("--------------------------------");

console.log("Start      :", "Shop");
console.log("Destination:", "Customer");

console.log("Distance   :", result.distance);

console.log(
    "Path       :",
    result.path.join(" -> ")
);

console.log("--------------------------------");