import { useEffect, useState } from "react";
import "./DarkMode.css";
import Sun from "/src/resources/Sun.svg";
import Moon from "/src/resources/Moon.svg";

/** Start of the dark mode function */
const DarkMode = () => {
  const [isDarkMode, setDarkMode] = useState<boolean>(
      () => localStorage.getItem("Mode") === "Dark"
  );

  /** Stores isDark mode locally so the website doesn't always initially load in light mode */
  useEffect(() => {
    localStorage.setItem("Mode", isDarkMode ? "Dark" : "Light");
    document.documentElement.classList.toggle("dark-mode", isDarkMode);
  }, [isDarkMode]);

  /** Sets the mode to the opposite mode it currently is*/
  const toggleDarkMode = () => {
    setDarkMode(!isDarkMode);
  };

  return (
    <>
      <label>
        <button className="button" onClick={toggleDarkMode}>
          <img alt={isDarkMode ? "Moon icon for dark mode" : "Sun icon for light mode"} src={isDarkMode ? Moon : Sun} width={24} height={24} />
        </button>
      </label>
    </>
  );
};

export default DarkMode;
