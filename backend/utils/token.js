// Importing the jsonwebtoken library to create and verify JWT tokens
import jwt from "jsonwebtoken";

// Defining an asynchronous function to generate a token for a specific user
const genToken = async (userId) => {
    try {
        // Creating a JWT token by signing the payload (userId) using a secret key
        // process.env.JWT_SECRET should be defined in your .env file for security
        // expiresIn: "7d" means the token will expire in 7 days
        const token = await jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

        // Returning the generated token to be used for authentication
        return token;

    } catch (error) {
        // If there is any error during token generation, it will be caught here
        console.log("Error generating token:", error);
    }
}

// Exporting the genToken function so it can be imported and used in other files (e.g., login/signup)
export default genToken;
