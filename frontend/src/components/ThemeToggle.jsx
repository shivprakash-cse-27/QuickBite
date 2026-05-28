import React, { useId } from "react";
import { useTheme } from "../context/ThemeContext";

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const id = useId();

  // Consider it checked for any dark-leaning theme
  const isDark = ["dark", "glassmorphism-dark"].includes(theme);

  return (
    <div className="switch-container">
      <input 
        className="toggle-checkbox" 
        id={id} 
        type="checkbox" 
        checked={isDark}
        onChange={toggleTheme}
      />
      <label className="switch" htmlFor={id}>
        <div className="toggle">
          <div className="led"></div>
        </div>
      </label>
    </div>
  );
};

export default ThemeToggle;
