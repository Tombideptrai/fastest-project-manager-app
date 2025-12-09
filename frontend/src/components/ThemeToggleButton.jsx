import { useTheme } from '../context/ThemeContext';
import { IoMoon, IoSunny } from "react-icons/io5";

function ThemeToggleButton() {
    const { theme, toggleTheme } = useTheme();

    return (
        <button 
            onClick={toggleTheme} 
            className="icon-btn" 
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
            {theme === 'light' ? <IoMoon /> : <IoSunny />}
        </button>
    );
}

export default ThemeToggleButton;