import { useEffect, useState } from "react";
import "./DarkMode.css";
import Sun from "/src/resources/Sun.svg";
import Moon from "/src/resources/Moon.svg";

/** Start of the dark mode function */
const DarkMode = () => {
  /** Sets the default state of isDarkMode as false */
  const [isDarkMode, setDarkMode] = useState<boolean>(false);

  /** Gets the stored value for if dark mode was enabled and determines what mode to load */
  useEffect(() => {
    let mode = localStorage.getItem("Mode");
    if (mode == "Dark") {
      setDarkMode(true);
    }
  }, []);

  /** Stores the current mode and toggles dark mode on or off depending on the selected mode*/
  useEffect(() => {
    localStorage.setItem("Mode", isDarkMode ? "Dark" : "Light");
    document.body.classList.toggle("dark-mode", isDarkMode);
  }, [isDarkMode]);

  /** Sets the mode to the opposite mode it currently is*/
  const toggleDarkMode = () => {
    setDarkMode(!isDarkMode);
  };

  return (
    <>
      <label>
        <button className="button" onClick={toggleDarkMode}>
          <img src={isDarkMode ? Moon : Sun} width={24} height={24} />
        </button>
      </label>
    </>
  );
};

export default DarkMode;
