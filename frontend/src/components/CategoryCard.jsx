import React from "react";

function CategoryCard({ name, image, onClick }) {
  return (
    <div
      onClick={onClick}
      className="w-[120px] md:w-[170px] shrink-0 cursor-pointer group"
    >
      <div
        className="relative h-[120px] md:h-[170px] rounded-2xl overflow-hidden
                   bg-white border border-gray-200
                   shadow-md group-hover:shadow-orange-300/40 group-hover:shadow-xl
                   transition duration-300"
      >
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover group-hover:scale-110 transition"
        />

        {/* Soft Glow */}
        <div className="absolute inset-0 bg-orange-500/0 group-hover:bg-orange-500/10 transition" />

        {/* Label */}
        <div className="absolute bottom-0 w-full bg-white/80 backdrop-blur px-2 py-1 text-center">
          <p className="text-sm font-semibold text-gray-800">
            {name}
          </p>
        </div>
      </div>
    </div>
  );
}

export default CategoryCard;