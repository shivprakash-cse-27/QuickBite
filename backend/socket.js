import User from "./models/user.models.js";

export const socketHandler = (io) => {
  io.on("connection", (socket) => {
    socket.on("identity", async ({ userId }) => {
      try {
        const user = await User.findByIdAndUpdate(
          userId,
          {
            socketId: socket.id,
            isOnline: true,
          },
          { new: true }
        );
      } catch (error) {
        console, log("Socket identity error:", error);
      }
    });

    //Receive live location from DeliveryBoy
    socket.on('updateLocation', async ({ latitude, longitude, userId }) => {
      try {
        const user= await User.findByIdAndUpdate(userId, {
          location:{
            type:'Point',
            coordinates:[longitude, latitude]
          },
          isOnline: true,
          socketId: socket.id,
        })

        //Shear live Location DeliveryBoy to users assigned
        if(user){
          io.emit('updateDeliveryLocation',{
            deliveryBoyId:userId,
            latitude,
            longitude
          })
        }

      } catch (error) {
        return console.log("Location update error:", error);
      }
    })



    socket.on("disconnect", async () => {
      try {
        await User.findOneAndUpdate(
          { socketId: socket.id },
          {
            socketId: null,
            isOnline: false,
          }
        );
      } catch (error) {
        console.log(error);
      }
    });
  });
};
