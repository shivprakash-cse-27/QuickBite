# QuickBite: Full Project Architecture & Technical Explanation

QuickBite is a multi-vendor, real-time food delivery web application. The platform connects three primary stakeholders—**Customers (Users)**, **Merchant/Shop Owners**, and **Delivery Agents**—by leveraging a modern web stack, real-time geolocated tracking, secure OTP validations, and automated payment gateways.

---

## 1. System Architecture Overview

```mermaid
graph TD
    Client[React Frontend Application] <-->|HTTP REST APIs| Server[Node/Express Backend Server]
    Client <-->|WebSockets| SocketServer[Socket.io Integration]
    Server <-->|ODM| Database[(MongoDB Database)]
    Server -->|Uploads| Cloudinary[Cloudinary CDN]
    Server -->|Transactional Emails| Nodemailer[SMTP Gmail Server]
    Server -->|Payments| Razorpay[Razorpay API]
```

---

## 2. Technology Stack

### Backend Services
- **Runtime Environment**: [Node.js](https://nodejs.org/)
- **Application Framework**: [Express.js](https://expressjs.com/) (v5.x)
- **Database Engine**: [MongoDB](https://www.mongodb.com/) (using Mongoose ODM)
- **Real-Time Layer**: [Socket.io](https://socket.io/) (WebSockets)
- **File Management**: [Multer](https://github.com/expressjs/multer) & [Cloudinary](https://cloudinary.com/) (Image hosting)
- **Mailer Engine**: [Nodemailer](https://nodemailer.com/) (via secure SMTP)
- **Payment Processing**: [Razorpay](https://razorpay.com/) (Online payments) & Stripe SDK
- **Security Utilities**: [bcryptjs](https://github.com/dcodeIO/bcrypt.js/) (Password hashing), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) (Auth tokens)

### Frontend Client
- **Core Library**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vite.dev/)
- **State Management**: [Redux Toolkit](https://redux-toolkit.js.org/) & [React-Redux](https://react-redux.js.org/)
- **Styling & UI**: [Tailwind CSS v4](https://tailwindcss.com/) & [React Icons](https://react-icons.github.io/react-icons/)
- **Mapping & Geolocation**: [Leaflet](https://leafletjs.com/) & [React-Leaflet](https://react-leaflet.js.org/)
- **Interactive Charts**: [Recharts](https://recharts.org/)
- **WebSockets Client**: [Socket.io Client](https://socket.io/docs/v4/client-api/)
- **Third-party Auth**: [Firebase Web SDK](https://firebase.google.com/) (Google Sign-In)

---

## 3. Database Schema & Data Models

### 3.1 User Schema (`user.models.js`)
Stores account information, user roles, security tokens, and real-time status.
```js
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String }, // Optional for OAuth
    mobile: { type: String, required: true },
    role: { type: String, enum: ["user", "owner", "deliveryBoy"], required: true },
    resetOtp: { type: String },
    isOtpVerified: { type: Boolean, default: false },
    otpExpires: { type: Date },
    socketId: { type: String },
    isOnline: { type: Boolean, default: false },
    location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number] } // [longitude, latitude]
    }
}, { timestamps: true });
```

### 3.2 Shop Schema (`shop.model.js`)
Defines the shop layout, metadata, location parameters, and catalog references.
```js
const shopSchema = new mongoose.Schema({
    name: { type: String, required: true },
    image: { type: String, required: true }, // Hosted on Cloudinary
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    address: { type: String, required: true },
    items: [{ type: mongoose.Schema.Types.ObjectId, ref: "Item" }]
}, { timestamps: true });
```

### 3.3 Item Schema (`item.models.js`)
Manages food catalog items, categories, pricing, types, and rating counters.
```js
const itemSchema = new mongoose.Schema({
    name: { type: String, required: true },
    image: { type: String, required: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop" },
    category: {
        type: String,
        enum: ["Snacks", "Main Course", "Desserts", "pizza", "Burger", "Sandwiches", "South Indian", "North Indian", "Chinese", "Fast Food", "Others"],
        required: true
    },
    price: { type: Number, min: 0, required: true },
    foodType: { type: String, enum: ["veg", "non-veg"], required: true },
    rating: {
        average: { type: Number, default: 0 },
        count: { type: Number, default: 0 }
    }
}, { timestamps: true });
```

### 3.4 Order Schema (`order.model.js`)
To support checkout from multiple shops at once, the system groups items into shop-level sub-orders under a single transaction.
```js
const shopOrderItemSchema = new mongoose.Schema({
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
    name: String,
    price: Number,
    quantity: Number
});

const shopOrderSchema = new mongoose.Schema({
    shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subtotal: Number,
    shopOrderItems: [shopOrderItemSchema],
    status: {
        type: String,
        enum: ["pending", "preparing", "out of delivery", "delivered"],
        default: "pending"
    },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryAssignment", default: null },
    assignedDeliveryBoy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    deliveryOtp: { type: String, default: null },
    otpExpires: { type: Date, default: null },
    deliveredAt: { type: Date, default: null }
});

const orderSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    paymentMethod: { type: String, enum: ["cod", "online"], required: true },
    deliveryAddress: {
        text: String,
        latitude: Number,
        longitude: Number
    },
    totalAmount: Number,
    shopOrders: [shopOrderSchema],
    payment: { type: Boolean, default: false },
    razorpayOrderId: { type: String, default: "" },
    razorpayPaymentId: { type: String, default: "" }
}, { timestamps: true });
```

### 3.5 Delivery Assignment Schema (`deliveryAssignment.model.js`)
Tracks the real-time broadcasting status of sub-orders to nearby delivery boys.
```js
const deliveryAssignmentSchema = new mongoose.Schema({
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop" },
    shopOrderId: { type: mongoose.Schema.Types.ObjectId, required: true },
    broadcastedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: {
        type: String,
        enum: ["broadcasted", "assigned", "completed"],
        default: "broadcasted"
    },
    acceptedAt: Date
}, { timestamps: true });
```

---

## 4. Backend API Architecture

### 4.1 Authentication Service (`/api/auth`)
- **`POST /signup`**: Parses `fullName`, `email`, `password`, `mobile`, and `role`. Hashes the password via bcrypt (10 rounds), saves the profile, generates a JWT token, and sends it back in an HTTP-only cookie.
- **`POST /signin`**: Validates the email and password, generating a session cookie.
- **`POST /signout`**: Clears the authentication cookie.
- **`POST /forgot-password`**: Generates a 6-digit numeric OTP, saves it in the database with a 5-minute TTL, and sends it via Nodemailer to the user's email.
- **`POST /verify-otp`**: Compares the user-provided code with the cached OTP and verifies the user.
- **`POST /reset-password`**: Re-hashes the password and resets the OTP states.
- **`POST /google`**: Integrates OAuth-validated credentials, creating or logging in the user account.

### 4.2 User Management (`/api/user`)
- **`GET /current`**: Uses `isAuth` middleware to read the session cookie, returning the current user metadata.
- **`POST /update-location`**: Updates the GeoJSON point (`coordinates: [longitude, latitude]`) of the active user.

### 4.3 Merchant Shop Service (`/api/shop`)
- **`POST /create-edit`**: Registers or updates a merchant's shop details. Uses Multer storage middleware to intercept files locally, uploads them to Cloudinary, deletes local scratch files, and saves the Cloudinary URL.
- **`GET /get-my`**: Returns the shop details owned by the active merchant user.
- **`GET /get-by-city/:city`**: Fetches all shops located in a specified city.

### 4.4 Item/Catalog Service (`/api/item`)
- **`POST /add`**: Adds a food item to the shop catalog.
- **`PUT /edit/:itemId`**: Updates price, category, image, and availability parameters.
- **`DELETE /delete/:itemId`**: Removes the item reference from the database.
- **`GET /get-by-city/:city`**: Fetches all items belonging to shops in the user's current city.
- **`GET /get-by-shop/:shopId`**: Returns the menu item list for a target shop.
- **`GET /search`**: Matches city-based items using case-insensitive regex against names or categories.
- **`POST /rating`**: Accepts a numeric rating value (1-5), updating the item's running average dynamically:
  $$\text{New Average} = \frac{(\text{Average} \times \text{Count}) + \text{New Rating}}{\text{Count} + 1}$$

### 4.5 Order & Delivery Dispatcher (`/api/order`)
- **`POST /place-order`**: 
  1. Iterates over card items, grouping them by `shopId`.
  2. Resolves each shop's details to identify its owner.
  3. Formulates subtotal calculations for each sub-order.
  4. For Cash on Delivery (COD), order objects are saved directly, and delivery assignment broadcasts are initialized.
  5. For Online payments, the system triggers the Razorpay SDK instance to generate a secure `order_id` with currency settings, returning transaction hashes to the client.
- **`POST /verify-payment`**: Compares signature validation hashes (`hmac-sha256`) sent by Razorpay. On validation, the database flag `payment` is marked as true, and delivery assignments are initialized.
- **`GET /accept-order/:assignmentId`**: Locks the delivery agent's ID to a pending `DeliveryAssignment` sub-order, sets the assignment status to `assigned`, and updates the sub-order status to `preparing`.
- **`POST /send-delivery-otp`**: Generates a delivery OTP, sends it to the customer, and caches it in the sub-order schema.
- **`POST /verify-delivery-otp`**: Validates the code, sets status to `delivered`, registers `deliveredAt`, and marks the delivery assignment as `completed`.

---

## 5. WebSockets & Real-Time Tracking Architecture

QuickBite utilizes bidirectional persistent connections using WebSockets to facilitate live driver tracking, location updates, and state synchronizations.

```mermaid
sequenceDiagram
    autonumber
    actor Driver as Delivery Boy Client
    participant Server as Socket.io Server
    actor Customer as User Client

    Driver->>Server: identity event { userId: "DRV_123" }
    Note over Server: Updates User DB with socket.id & online status
    
    loop Every few seconds (watchPosition)
        Driver->>Server: updateLocation event { latitude: X, longitude: Y, userId: "DRV_123" }
        Server->>Server: Update driver's location in MongoDB
        Server->>Customer: updateDeliveryLocation event { deliveryBoyId: "DRV_123", latitude: X, longitude: Y }
        Note over Customer: Repositions driver icon on Leaflet map in real time
    end

    Driver->>Server: disconnect
    Note over Server: Clears socket.id & sets isOnline: false
```

---

## 6. Frontend Client Framework

### 6.1 State Management System (Redux)
- **`store.js`**: Houses three main state slices:
  - **`userSlice.js`**: Tracks user profiles, geolocated address variables, city-based item displays, active cart items, checkout calculations, global order histories, and the socket client instance.
  - **`ownerSlice.js`**: Tracks merchant profiles, shop statistics, and inventory list items.
  - **`mapSlice.js`**: Stores spatial points `[lat, lon]` and text addresses.

### 6.2 Frontend Custom Hooks
- **`useGetCurrentUser.jsx`**: Auto-resolves user state on page load/refresh.
- **`useUpdateLocation.jsx`**: Periodically tracks the client's current geolocation using `navigator.geolocation.watchPosition` and updates the coordinates on the backend.
- **`useGetCity.jsx`**: Resolves latitude/longitude coordinates into a user-friendly city, state, and street address using the **Geoapify Reverse Geocoding API**.
- **`useGetMyShop.jsx`**, **`useGetShopByCity.jsx`**, **`useGetItemsByCity.jsx`**, **`useGetMyOrders.jsx`**: Automate REST API fetches and sync variables into the Redux state tree.

### 6.3 Core Component & Interface Layout
- **`SignIn.jsx` / `SignUp.jsx`**: Dynamic input screens supporting validation states and Google Auth integration.
- **`Home.jsx`**: Serves as the application hub, branching out depending on the user role:
  - **`UserDashboard.jsx`**: Displays a category slider, active shops, food catalog search bar, and item lists.
  - **`OwnerDashboard.jsx`**: Serves as the merchant cockpit. Handles inventory additions, pricing updates, and order status transitions (e.g., preparing to out of delivery).
  - **`DeliveryBoy.jsx`**: Displays incoming broadcasts, accepted orders, and a bar chart showing delivery stats (via Recharts).
- **`CheckOut.jsx`**: Integrates an interactive Leaflet map marker, allowing customers to drag and drop a pin to select their exact delivery address coordinates.
- **`TrackOrderPage.jsx`**: Reads coordinates broadcasted via the socket client and plots the path between driver and customer icons in real time.
- **`CartPage.jsx`**: Calculates quantities, totals, and groups order items.

---

## 7. Interactive Order Checkout & Delivery Cycle

```mermaid
stateDiagram-v2
    [*] --> Cart: Customer adds items
    Cart --> Checkout: Selects address & confirms payment method
    Checkout --> OrderPlaced: COD selected or Razorpay payment verified
    OrderPlaced --> Broadcasted: Sub-orders split by shop & broadcasted to nearby drivers
    
    state Broadcasted {
        [*] --> DeliveryBoy_Accepts: Delivery boy clicks Accept Assignment
        DeliveryBoy_Accepts --> Assigned: DB marks status as 'assigned'
    }
    
    Assigned --> Preparing: Owner updates status to 'preparing'
    Preparing --> Out_Of_Delivery: Owner updates status to 'out of delivery'
    
    state Out_Of_Delivery {
        [*] --> Send_OTP: Driver arrives, requests delivery OTP
        Send_OTP --> OTP_Sent_To_Customer: Mail sent to customer
    }
    
    OTP_Sent_To_Customer --> Verified: Driver enters OTP on client app
    Verified --> Delivered: Status updated to 'delivered'
    Delivered --> [*]
```
