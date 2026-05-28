import User from "../models/user.models.js";
import bcrypt from "bcryptjs";
import genToken from "../utils/token.js";
import { sendOtpMail } from "../utils/mail.js";

// signUp
export const signUp = async (req, res) => {
  try {
    const { fullName, email, password, mobile, role } = req.body;
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: "User Already exist" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "password must be at least 6 characters." });
    }
    if (mobile.length < 10) {
      return res.status(400).json({ message: "wrong mobile number! " });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user = await User.create({
      fullName,
      email,
      role,
      mobile,
      password: hashedPassword,
    });

    const token = await genToken(user._id);
    res.cookie("token", token, {
      httpOnly: true, //Prevent JavaScript to access cookie
      secure: true, //process.env.NODE_ENV === 'production', //User secure cookies in production
      sameSite: "none", //process.env.NODE_ENV === 'production' ? 'none' : 'strict',//CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000, //Cookie expiration time
    });

    return res.status(201).json(user);
  } catch (error) {
    return res.status(500).json(`sign up error ${error}`);
  }
};

// signIn
export const signIn = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User Does not exist" });
    }

    //password match on notMatch
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid email or password " });

    //Token
    const token = await genToken(user._id);
    res.cookie("token", token, {
      httpOnly: true, //Prevent JavaScript to access cookie
      secure: true, //process.env.NODE_ENV === 'production', //User secure cookies in production
      sameSite: "none", //process.env.NODE_ENV === 'production' ? 'none' : 'strict',//CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000, //Cookie expiration time
    });

    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json(`sign In error ${error}`);
  }
};

// signOut
export const signOut = async (req, res) => {
  try {
    res.clearCookie("token"/*, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    }*/);
    return res.status(200).json({ message: "Logout successfully" });
  } catch (error) {
    return res.status(500).json(`sign out error ${error}`);
  }
};

// Send OTP
export const sendOtp=async (req,res) => {

  try {
    const {email}=req.body
    const user=await User. findOne({email})
    if(!user){
      return res. status(400).json({message: "User does not exist."})
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetOtp=otp
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000)
    user.isOtpVerified=false
    await user.save()
    await sendOtpMail(email,otp)
    return res. status(200).json({message: "OTP send successfully"})


  }catch (error) {
    return res.status(500).json({ message: `Send OTP error`, error: error.message });
  }
}

//Verify OTP
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.resetOtp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Correct assignment
    user.isOtpVerified = true;
    user.resetOtp = undefined;
    user.otpExpires = undefined;
    await user.save();

    return res.status(200).json({ message: "OTP verified successfully" });
  } catch (error) {
    return res.status(500).json({ message: `Verify OTP error`, error: error.message });
  }
};


//Reset Password
export const resetPassword=async (req,res) => {
    try{
        const {email,newPassword}=req.body
        const user=await User.findOne({email});
        if(!user || !user.isOtpVerified){
            return res. status(400).json({message: "OTP verification required"})
        }
        const hashedPassword=await bcrypt.hash(newPassword,10)
        user. password=hashedPassword
        user. isOtpVerified=false
        await user.save()
        return res.status(200).json({message: "password reset successfully"})

    }catch (error){
      return res.status(500).json(`Reset Password error ${error}`);
    }
}


// Google Authentication
export const googleAuth=async (req,res) =>{
  try {
    const {fullName,email,mobile,role}=req.body
    let user=await User.findOne({email})
    if(!user){
      user=await User.create({
        fullName,email,mobile,role
      })
    }

    const token = await genToken(user._id);
    res.cookie("token", token, {
      httpOnly: true,
      secure: true, //process.env.NODE_ENV === 'production',
      sameSite: "none", //process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.status(201).json(user);
  } catch (error) {
    return res.status(500).json(`googleAuth ${error}`);
  }
}

