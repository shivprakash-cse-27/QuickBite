import React, { useState, useRef, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";
import { FaPalette, FaSun, FaMoon, FaFeather, FaGlassMartiniAlt } from "react-icons/fa";

const ThemeSelector = () => {
  const { theme, setTheme, themes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const themeMeta = {
    light: {
      label: "Light Mode",
      icon: <FaSun className="text-yellow-500 text-base" />,
      color: "#ffffff"
    },
    dark: {
      label: "Dark Mode",
      icon: <FaMoon className="text-purple-400 text-base" />,
      color: "#0b0f19"
    },
    neumorphism: {
      label: "Soft UI",
      icon: <FaFeather className="text-gray-500 text-base" />,
      color: "#e0e0e0"
    },
    "glassmorphism-dark": {
      label: "Glassmorphism",
      icon: <FaGlassMartiniAlt className="text-pink-400 text-base" />,
      color: "rgba(20, 20, 35, 0.45)"
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200 shadow-sm bg-white hover:bg-gray-50 transition duration-200 text-sm font-semibold select-none cursor-pointer"
        style={{
          borderColor: "var(--color-border)",
          backgroundColor: "var(--color-surface)",
          color: "var(--color-text-primary)",
        }}
      >
        <FaPalette className="text-orange-500" />
        <span className="hidden sm:inline capitalize">
          {themeMeta[theme]?.label || theme}
        </span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div 
          className="absolute right-0 mt-2 w-48 rounded-xl shadow-xl border border-gray-200 bg-white p-1.5 z-50 flex flex-col gap-1 transition-all duration-200"
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-surface)",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          {themes.map((t) => {
            const meta = themeMeta[t] || { label: t, icon: <FaPalette />, color: "#fff" };
            const isActive = theme === t;
            return (
              <button
                key={t}
                onClick={() => {
                  setTheme(t);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-left text-sm transition-all duration-150 cursor-pointer ${
                  isActive 
                    ? "font-semibold" 
                    : "hover:bg-gray-50"
                }`}
                style={{
                  backgroundColor: isActive ? "var(--color-primary-light)" : "transparent",
                  color: isActive ? "var(--color-primary)" : "var(--color-text-primary)",
                }}
              >
                <span className="flex items-center justify-center w-5 h-5">
                  {meta.icon}
                </span>
                <span>{meta.label}</span>
                {isActive && (
                  <span className="ml-auto w-2 h-2 rounded-full" style={{ backgroundColor: "var(--color-primary)" }}></span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ThemeSelector;
