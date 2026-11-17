import { useEffect, useState } from "react";
import "./DarkMode.css";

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
          Dark Mode Toggle
        </button>
      </label>
    </>
  );
};

export default DarkMode;
