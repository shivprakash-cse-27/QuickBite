import React, { useState, useEffect } from "react";
import { FaLocationDot } from "react-icons/fa6";
import { IoIosSearch } from "react-icons/io";
import { IoCartOutline } from "react-icons/io5";
import { RxCross2 } from "react-icons/rx";
import { FaPlus } from "react-icons/fa6";
import { LuReceiptIndianRupee } from "react-icons/lu";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { setSearchItems, setUserData } from "../redux/userSlice";
import { serverUrl } from "../App";
import { useLocation, useNavigate } from "react-router-dom";
import ThemeSelector from "./ThemeSelector";
import useAuthGuard from "../assets/hooks/useAuthGuard";

function Nav() {
  const { userData, currentCity, cartItems } = useSelector(
    (state) => state.user
  );
  const { myShopData } = useSelector((state) => state.owner);
  const { requireAuth } = useAuthGuard();
  const location = useLocation();

  const [showInfo, setShowInfo] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogOut = async () => {
    try {
      await axios.get(`${serverUrl}/api/auth/signout`, {
        withCredentials: true,
      });
      dispatch(setUserData(null));
    } catch (error) {
      console.log(error);
    }
  };

  const handleSearchItems = async () => {
    try {
      const res = await axios.get(
        `${serverUrl}/api/item/search-items?query=${query}&city=${currentCity}`,
        { withCredentials: true }
      );
      dispatch(setSearchItems(res.data));
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (query) handleSearchItems();
    else dispatch(setSearchItems(null));
  }, [query]);

  return (
    <div className="w-full h-[70px] fixed top-0 z-50 
                    bg-white/80 backdrop-blur border-b border-gray-200 
                    flex items-center justify-between px-4 md:px-8">

      {/* Logo */}
      <h1
        className="text-2xl md:text-3xl font-bold text-orange-500 cursor-pointer"
        onClick={() => navigate("/")}
      >
        QuickBite
      </h1>

      {/* Desktop Search */}
      {(!userData || userData?.role === "user") && (
        <div className="hidden md:flex items-center w-[45%] bg-white border rounded-xl px-3 py-2 shadow-sm">
          <FaLocationDot className="text-orange-500 mr-2" />
          <span className="text-sm text-gray-600 border-r pr-2 mr-2">
            {currentCity || "Select City"}
          </span>

          <IoIosSearch className="text-gray-500 mr-2" />
          <input
            type="text"
            placeholder="Search food..."
            className="w-full outline-none text-sm"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}

      {/* Right Section */}
      <div className="flex items-center gap-4">

        {/* Mobile Search Toggle */}
        {(!userData || userData?.role === "user") && (
          <button
            className="md:hidden text-orange-500"
            onClick={() => setShowSearch(!showSearch)}
          >
            {showSearch ? <RxCross2 size={22} /> : <IoIosSearch size={22} />}
          </button>
        )}

        {/* Owner Buttons */}
        {userData?.role === "owner" ? (
          <>
            {myShopData && (
              <button
                onClick={() => navigate("/add-item")}
                className="hidden md:flex items-center gap-2 px-3 py-1 rounded-lg bg-orange-100 text-orange-500 hover:bg-orange-200 transition"
              >
                <FaPlus />
                Add Item
              </button>
            )}

            <button
              onClick={() => navigate("/my-orders")}
              className="flex items-center gap-1 px-3 py-1 rounded-lg bg-orange-100 text-orange-500 hover:bg-orange-200 transition"
            >
              <LuReceiptIndianRupee />
              <span className="hidden md:inline">Orders</span>
            </button>
          </>
        ) : (
          <>
            {/* Cart */}
            <div
              className="relative cursor-pointer"
              onClick={() => requireAuth(() => navigate("/cart"))}
            >
              <IoCartOutline size={24} className="text-orange-500" />
              {cartItems?.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-[10px] px-1.5 py-[1px] rounded-full">
                  {cartItems.length}
                </span>
              )}
            </div>

            {/* Orders */}
            <button
              onClick={() => requireAuth(() => navigate("/my-orders"))}
              className="hidden md:block px-3 py-1 rounded-lg bg-orange-100 text-orange-500 text-sm font-medium hover:bg-orange-200 transition cursor-pointer"
            >
              My Orders
            </button>
          </>
        )}

        {/* Theme Selector Dropdown */}
        <ThemeSelector />

        {/* Avatar or Login Button */}
        {userData ? (
          <div
            onClick={() => setShowInfo(!showInfo)}
            className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center font-semibold cursor-pointer"
          >
            {userData?.fullName?.[0]}
          </div>
        ) : (
          <button
            onClick={() => navigate(`/signin?redirect=${encodeURIComponent(location.pathname + location.search)}`)}
            className="px-4 py-1.5 rounded-lg bg-orange-500 text-white font-semibold hover:bg-orange-600 transition text-sm cursor-pointer shadow-sm"
          >
            Login
          </button>
        )}

        {/* Dropdown */}
        {showInfo && userData && (
          <div className="absolute right-4 top-[70px] bg-white shadow-xl rounded-xl p-4 w-40 flex flex-col gap-2">
            <p className="font-semibold">{userData.fullName}</p>

            <button
              onClick={() => navigate("/my-orders")}
              className="text-orange-500 text-sm text-left md:hidden"
            >
              My Orders
            </button>

            <button
              onClick={handleLogOut}
              className="text-red-500 text-sm text-left"
            >
              Logout
            </button>
          </div>
        )}
      </div>

      {/* Mobile Search Bar */}
      {showSearch && (!userData || userData?.role === "user") && (
        <div className="absolute top-[70px] left-0 w-full bg-white p-3 shadow-md md:hidden flex items-center gap-2">
          <FaLocationDot className="text-orange-500" />
          <span className="text-sm">{currentCity}</span>

          <input
            type="text"
            placeholder="Search food..."
            className="flex-1 outline-none border rounded-lg px-2 py-1 text-sm"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}

export default Nav;