import React, { useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { useNavigate } from 'react-router-dom';
import { FaUtensils } from "react-icons/fa";
import { TbCurrentLocation } from "react-icons/tb";
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { serverUrl } from '../App';
import { setMyShopData } from '../redux/ownerSlice';

const CreateEditShop = () => {
    const navigate =useNavigate()
    const {myShopData} = useSelector(state=>state.owner)
    const {currentCity, currentState, currentAddress, userData} = useSelector(state=>state.user)
    const {location: mapLocation} = useSelector(state=>state.map || {})
    const apiKey = import.meta.env.VITE_GEOAPIKEY;

    const [name, setName] =useState(myShopData?.name || "")
    const [address, setAddress] =useState(myShopData?.address || currentAddress || "")
    const [city, setCity] =useState(myShopData?.city || currentCity || "")
    const [state, setState] =useState(myShopData?.state || currentState || "")
    const [frontendImage, setFrontendImage]=useState(myShopData?.image || null)
    const [backendImage, setBackendImage] = useState(null)

    const initialLat = myShopData?.location?.coordinates?.[1] ?? mapLocation?.lat ?? userData?.location?.coordinates?.[1] ?? "";
    const initialLon = myShopData?.location?.coordinates?.[0] ?? mapLocation?.lon ?? userData?.location?.coordinates?.[0] ?? "";
    const [latitude, setLatitude] = useState(initialLat);
    const [longitude, setLongitude] = useState(initialLon);
    const [detectingLocation, setDetectingLocation] = useState(false);

    const dispatch = useDispatch()

    const handleDetectLocation = () => {
      if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser");
        return;
      }
      setDetectingLocation(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          setLatitude(lat);
          setLongitude(lon);
          if (apiKey) {
            try {
              const result = await axios.get(
                `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lon}&format=json&apiKey=${apiKey}`
              );
              const data = result?.data?.results?.[0];
              if (data) {
                if (data.city || data.county) setCity(data.city || data.county);
                if (data.state) setState(data.state);
                if (data.address_line1 || data.address_line2) {
                  setAddress(
                    [data.address_line1, data.address_line2]
                      .filter(Boolean)
                      .join(", ")
                  );
                }
              }
            } catch (err) {
              console.log("Geocoding error:", err);
            }
          }
          setDetectingLocation(false);
        },
        (error) => {
          console.error("Location error:", error);
          setDetectingLocation(false);
        }
      );
    };

    const handleImage=(e)=>{
      const file=e.target.files[0]
      setBackendImage(file)
      setFrontendImage(URL.createObjectURL(file))
    }

    const handleSubmit=async (e)=>{
      e.preventDefault()
      try {
        const formData = new FormData()
        formData.append("name",name)
        formData.append("city",city)
        formData.append("state",state)
        formData.append("address",address)
        if (latitude !== "" && latitude !== null && latitude !== undefined) {
          formData.append("latitude", latitude)
        }
        if (longitude !== "" && longitude !== null && longitude !== undefined) {
          formData.append("longitude", longitude)
        }
        if(backendImage){
          formData.append("image", backendImage)

        }
        const result = await axios.post(`${serverUrl}/api/shop/create-edit`,formData,{withCredentials:true})
        dispatch(setMyShopData(result.data))
        navigate("/")
      } catch (error) {
        console.log("catch")
        console.log(error)
      }
    }

  return (
    <div className="flex justify-center   flex-col items-center  p-6 bg-gradient-to-br from-orange-50 relative to-white min-h-screen">
      <div className='absolute top-[20px] left-[20px] z-[10px] mb-[10px] ' onClick={()=>navigate("/")}  >
        <IoIosArrowRoundBack size={35} className='text-[#ff4d2d]' />
      </div>
{/* 8:13:53*/}
      <div className='max-w-lg w-full bg-white shadow-xl rounded-2x1 p-8 border border-orange-100'>
        <div className='flex flex-col items-center mb-6'>
            <div className='bg-orange-100 p-4 rounded-full mb-4 '>
                <FaUtensils className='text-[#ff4d2d] w-16 h-16' />
            </div>
            <div className='text-3xl font-extrabold text-gray-900' >
                {myShopData ?"Edit Shop" : "Add Shop"}
            </div>
        </div>

          <form className='space-y-5' onSubmit={handleSubmit} >
            {/* Shop Name*/}
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Name</label>
                <input type="text" placeholder='Enter Shop Name' className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500' onChange={ (e)=>setName(e.target.value)} value={name}  />
              </div>

              {/* Shop Image */}
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Shop Image</label>
                <input type="file" accept='image/*' className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500' onChange={handleImage} />
                {/* Add Image in Frontend */}
                {frontendImage && <div className=' mt-4 '>
                  <img src={frontendImage} alt="" className='w-full h-48 object-cover rounded-lg border ' />
                </div>}
              </div>

             {/* City and State */}
              <div className=' grid grid-cols-1 md:grid-cols-2 gap-4 ' >
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>City</label>
                    <input type="text" placeholder='Enter Shop Address' className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500' onChange={(e)=>setCity(e.target.value)} value={city}  />
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-gray-700 mb-1'>State</label>
                    <input type="text" placeholder='Enter Shop Address' className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500' onChange={(e)=>setState(e.target.value)} value={state} />
                  </div>
              </div>

              {/* Shop Address */}
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Shop Address</label>
                <input type="text" placeholder='Enter Shop Address' className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500' onChange={(e)=>setAddress(e.target.value)} value={address}/>
              </div>

              {/* Shop Coordinates */}
              <div>
                <div className='flex justify-between items-center mb-1'>
                  <label className='block text-sm font-medium text-gray-700'>
                    Shop Coordinates (Latitude & Longitude)
                  </label>
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    className='text-xs flex items-center gap-1 text-[#ff4d2d] hover:text-[#e64323] font-semibold cursor-pointer'
                  >
                    <TbCurrentLocation size={14} />
                    {detectingLocation ? "Detecting..." : "Detect Current Location"}
                  </button>
                </div>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div>
                    <input
                      type="number"
                      step="any"
                      placeholder="Latitude (e.g. 28.6139)"
                      className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm'
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      step="any"
                      placeholder="Longitude (e.g. 77.2090)"
                      className='w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm'
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Submit button */}
             <button className={` w-full font-semibold py-2 rounded-lg transition duration-200 bg-[#ff4d2d] text-white hover:bg-[#e64323] cursor-pointer `} >Save </button>
          </form>
      </div>
    </div>
  )
}

export default CreateEditShop
