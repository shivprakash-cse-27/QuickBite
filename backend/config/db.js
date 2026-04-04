// Importing mongoose library to interact with MongoDB
import mongoose from "mongoose";

// Defining an asynchronous function to connect to MongoDB
const connectDB = async () => {
    try {
        // Trying to establish a connection using the MongoDB URL from environment variables
        const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URL}`);

        // If connection is successful, log the host name of the database
        console.log(`\nMongoDB connected !! DB HOST: ${connectionInstance.connection.host}`);

    } catch (error) {
        // If an error occurs during connection, log the error message
        console.log("mongooseDB connection error", error);

        // Exit the process with failure (status code 1)
        process.exit(1);
    }
}

// Exporting the connectDB function so it can be used in other files (e.g., server.js)
export default connectDB;
