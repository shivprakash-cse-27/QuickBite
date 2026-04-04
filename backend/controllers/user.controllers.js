import User from '../models/user.models.js';



export const getCurrentUser=async (req,res) => {
    try {
        const userId=req.userId
        if(!userId){
             return res.status(400).json({message: "userId is not found"})
        }
        const user=await User.findById(userId)
        if(!user){
            return res.status(400).json({message: "user is not found"})
        }
        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({message:  `get current user error ${error}`})
    }
}



export const updateUserLocation = async (req, res) => {
  try {
    let { lat, lon } = req.body;
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    lat = Number(lat);
    lon = Number(lon);

    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ message: "Invalid coordinates" });
    }

    await User.findByIdAndUpdate(
      userId,
      {
        location: {
          type: "Point",
          coordinates: [lon, lat],
        },
      },
      { new: true }
    );

    return res.status(200).json({ message: "location updated" });
  } catch (error) {
    console.error("Update location error", error);
    return res.status(500).json({ message: "update location error" });
  }
};



