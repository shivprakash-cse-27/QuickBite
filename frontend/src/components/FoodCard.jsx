import React, { useState } from "react";
import { FaLeaf } from "react-icons/fa";
import { FaDrumstickBite } from "react-icons/fa";
import { FaStar } from "react-icons/fa";
import { FaRegStar } from "react-icons/fa6";
import { FaMinus } from "react-icons/fa";
import { FaPlus } from "react-icons/fa";
import { FaShoppingCart } from "react-icons/fa";
import { addToCart } from "../redux/userSlice";
import { useDispatch, useSelector } from "react-redux";
import useAuthGuard from "../assets/hooks/useAuthGuard";

const FoodCard = ({ data }) => {
  const [quantity, setQuantity] = useState(0);
  const dispatch = useDispatch();
  const cartItems = useSelector(state => state.user.cartItems);
  const { requireAuth } = useAuthGuard();

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i < 5; i++) {
      stars.push(
        (i <= rating) ? (
          <FaStar key={i} className="text-yellow-500 text-lg" />
        ) : (<FaRegStar key={i} className="text-yellow-500 text-lg" />)
      )
    }
    return stars
  }

  const handleIncrease = () => {
    requireAuth(() => {
      const newQty = quantity + 1;
      setQuantity(newQty);
    });
  }

  const handleDecrease = () => {
    requireAuth(() => {
      if (quantity > 0) {
        const newQty = quantity - 1;
        setQuantity(newQty);
      }
    });
  }

  const handleAddToCart = () => {
    requireAuth(() => {
      const itemQty = quantity > 0 ? quantity : 1;
      dispatch(addToCart({
        id: data._id,
        name: data.name,
        price: data.price,
        image: data.image,
        shop: data.shop,
        quantity: itemQty,
        foodType: data.foodType
      }));
      if (quantity === 0) {
        setQuantity(1);
      }
    });
  }

  //................. priceAdd...........
  const priceAdd = data.price * quantity;

  return (
    <div className="w-[260px] rounded-2xl overflow-hidden 
                    bg-white/90 backdrop-blur border border-gray-200 
                    shadow-md hover:shadow-xl/30 hover:ring-2 ring-red-500 transition duration-300">
      {/* Image */}
      <div className='relative w-full h-[170px] flex justify-center items-center bg-white'>
        {/* foodType */}
        <div className='absolute top-3 right-3 bg-white rounded-full p-1 shadow'>
          {data.foodType === "veg"
            ? <FaLeaf className='text-green-600 text-lg' />
            : <FaDrumstickBite className='text-red-600 text-lg' />}
        </div>

        <img
          src={data.image}
          alt=""
          className='w-full h-full object-cover transition-transform duration-300 hover:scale-105'
        />
      </div>


      {/* Content */}
      <div className="p-3">
        <h1 className="text-[16px] font-semibold text-gray-800">{data.name}</h1>


        {/* Price & Rating */}
        <div className="flex justify-between items-center mb-3">
          {/* Price  */}
          <span className="text-[15px] font-bold text-orange-500">
            ₹{data.price}
          </span>

          {/* Rating */}
          <span className="flex items-center gap-1 mt-1">
            {renderStars(data.rating?.average || 0)}
            <span className="text-xs text-gray-500" >
              {data.rating?.count || 0}
            </span>
          </span>
        </div>

        {/* Button */}
        <div className="flex flex-item justify-between ">
          <div className="flex items-center justify-between border rounded-full overflow-hidden shadow-sm h-8 ">
            <button className="px-2 py-1 hover:bg-gray-100 transition cursor-pointer" onClick={handleDecrease}><FaMinus size={12} /></button>
            <span>{quantity}</span>
            <button className="px-2 py-1 hover:bg-gray-100 transition cursor-pointer" onClick={handleIncrease}><FaPlus size={12} /></button>
            <span className="bg-[#ff4d2d] text-white px-7 py-1 transition-colors " > ₹ {priceAdd}</span>
          </div>
          <button
            className={`${cartItems?.some(i => i.id == data._id) ? "bg-gray-900" : "bg-[#ff4d2d]"} text-white py-2 rounded-lg p-3 font-semibold cursor-pointer`}
            onClick={handleAddToCart}
          >
            <FaShoppingCart />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FoodCard;
