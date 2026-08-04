import axios from "axios";
import React, { useEffect } from "react";
import { serverUrl } from "../../App";
import { useDispatch, useSelector } from "react-redux";
// import {
//   setCurrentAddress,
//   setCurrentCity,
//   setCurrentState,
//   setUserData,
// } from "../../redux/userSlice";
//import { setAddress, setLocation } from "../../redux/mapSlice";

function useUpdateLocation() {
  //const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.user);

  // useEffect(() => {
  //   const updateLocation = async (lat, lon) => {
  //     const result = await axios.post(
  //       `${serverUrl}/api/user/update-location`,
  //       { lat, lon },
  //       { withCredentials: true }
  //     );
  //     console.log("sss", result.data);
  //   };

  //   navigator.geolocation.watchPosition((pos) => {
  //     updateLocation(pos.coords.latitude, pos.coords.longitude);
  //   });
  // }, [userData]);


  useEffect(() => {
    if (!userData) return;

    const updateLocation = async (lat, lon) => {
      try {
        const result = await axios.post(
          `${serverUrl}/api/user/update-location`,
          { lat, lon },
          { withCredentials: true }
        );

       // console.log( result.data);
      } catch (err) {
        console.error(
          "update-location error:",
          err?.response?.data || err.message
        );
      }
    };

    const watchId = navigator.geolocation.watchPosition((pos) => {
      updateLocation(pos.coords.latitude, pos.coords.longitude);
    });

    return () => {
      if (navigator.geolocation && watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [userData]);



}
export default useUpdateLocation;
