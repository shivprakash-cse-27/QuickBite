import Shop from "../models/shop.model.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import mongoose from "mongoose";

export const createEditShop = async (req,res) => {
    try {
        const { name, city, state, address, latitude, longitude } = req.body;
        let image;

        if (req.file) {
            console.log(req.file);
            image = await uploadOnCloudinary(req.file.path);
        }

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
                return res.status(400).json({
                    message: "Invalid latitude or longitude coordinates. Latitude must be between -90 and 90, and longitude between -180 and 180."
                });
            }

            locationData = {
                type: "Point",
                coordinates: [parsedLon, parsedLat]
            };
        }

        let shop = await Shop.findOne({ owner: req.userId });
        if (!shop) {
            // create new shop
            const shopPayload = {
                name,
                city,
                state,
                address,
                image,
                owner: req.userId
            };
            if (locationData) {
                shopPayload.location = locationData;
            }
            shop = await Shop.create(shopPayload);
        } else {
            const updatePayload = {
                name,
                city,
                state,
                address,
                owner: req.userId
            };
            if (image) {
                updatePayload.image = image;
            }
            if (locationData) {
                updatePayload.location = locationData;
            }
            shop = await Shop.findByIdAndUpdate(shop._id, updatePayload, { new: true });
        }

        await shop.populate("owner items");
        return res.status(201).json(shop);
    } catch (error) {
        console.error("Create/Edit Shop Error:", error);
        return res.status(500).json({ message: `create shop error ${error}` });
    }
}


export const getMyShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.userId })
      .populate("owner")
      .populate({
            path:"items",
            options:{sort:{updatedAt: -1}}
        })

    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    return res.status(200).json(shop);
  } catch (error) {
    return res.status(500).json({ message: `get my shop error ${error.message}` });
  }
};

export const getShopByCity = async (req, res) => {
  try {
    const { city } = req.params;

    const shops = await Shop.find({
      city: { $regex: new RegExp(`^${city}$`, "i") }
    }).populate("items");

    if (!shops) {
      return res.status(400).json({ message: "shops not found" });
    }

    return res.status(200).json(shops);
  } catch (error) {
      return res.status(500).json({ message: `get shop by city error ${error.message}` });

  }
};
