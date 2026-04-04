import jwt from "jsonwebtoken"
const isAuth=async (req,res,next) => {
        try {
            const token=req.cookies.token
            if (!token){
                 return res.status(401).json({message: "token not found"})
            }
            const decodeToken=jwt.verify(token,process.env.JWT_SECRET)
            if(!decodeToken){
            return res.status(400).json({message: "token not verify"})
            }
            req.userId=decodeToken.userId
            next()
        } catch (error) {
             return res.status(500).json({message: "isAuth error"})
        }
}
export default isAuth


//chatGPT 26 | 12 | 2025

// import jwt from "jsonwebtoken";

// const isAuth = async (req, res, next) => {
//   try {
//     console.log("isAuth called:", req.path);

//     const token = req.cookies?.token;

//     if (!token) {
//       console.log("TOKEN MISSING");
//       return res.status(401).json({ message: "token not found" });
//     }

//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     console.log("Decoded token:", decoded);

//     req.userId = decoded.userId || decoded.id;
//     console.log("Resolved userId:", req.userId);

//     if (!req.userId) {
//       return res.status(401).json({ message: "invalid token payload" });
//     }

//     next();
//   } catch (error) {
//     console.error("AUTH ERROR:", error);
//     return res.status(500).json({ message: "isAuth error" });
//   }
// };

// export default isAuth;





