import { Outlet, Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../api";
import "../styles/App.css"; // Ensure styles are imported
import NotificationBell from "./NotificationBell"; // Your notification component
import ThemeToggleButton from "./ThemeToggleButton"; // Your theme toggle
import { 
    IoGridOutline, 
    IoFolderOpenOutline, 
    IoChatbubblesOutline, 
    IoLogOutOutline, 
    IoMenu,
    IoSettingsOutline, // Imported Settings Icon
    IoPersonCircle
} from "react-icons/io5";

function Layout() {
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [user, setUser] = useState({ username: "User" });

    useEffect(() => {
        // Fetch current user for the sidebar profile section
        const fetchUser = async () => {
            try {
                const res = await api.get('/api/me/');
                setUser(res.data);
            } catch (err) {
                console.error("Failed to fetch user info", err);
            }
        };
        fetchUser();
    }, []);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    return (
        <div className="app-layout">
            {/* SIDEBAR */}
            <aside className={`sidebar-container ${isSidebarOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-header">
                    <span>TaskApp</span>
                </div>

                <nav className="sidebar-nav">
                    <Link 
                        to="/dashboard" 
                        className={`nav-item ${location.pathname === '/dashboard' || location.pathname === '/' ? 'active' : ''}`}
                    >
                        <IoGridOutline className="nav-icon" />
                        Dashboard
                    </Link>

                    <Link 
                        to="/projects" 
                        className={`nav-item ${location.pathname === '/projects' ? 'active' : ''}`}
                    >
                        <IoFolderOpenOutline className="nav-icon" />
                        Projects
                    </Link>

                    <Link 
                        to="/channels" 
                        className={`nav-item ${location.pathname === '/channels' ? 'active' : ''}`}
                    >
                        <IoChatbubblesOutline className="nav-icon" />
                        Channels
                    </Link>
                    
                    {/* NEW: Settings Link */}
                    <Link 
                        to="/settings" 
                        className={`nav-item ${location.pathname === '/settings' ? 'active' : ''}`}
                    >
                        <IoSettingsOutline className="nav-icon" />
                        Settings
                    </Link>
                </nav>

                <div className="sidebar-footer">
                    <Link to="/logout" className="nav-item" style={{color: '#ff5252'}}>
                        <IoLogOutOutline className="nav-icon" />
                        Logout
                    </Link>
                    <div className="account-section">
                        <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                            <IoPersonCircle size={32} color="var(--secondary-text)"/>
                            <div style={{display:'flex', flexDirection:'column'}}>
                                <span style={{fontSize:'0.9rem', fontWeight:'bold'}}>{user.username}</span>
                                <span style={{fontSize:'0.75rem', color:'var(--secondary-text)'}}>Free Plan</span>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">
                {/* TOP BAR */}
                <header className="top-bar">
                    <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
                        <button onClick={toggleSidebar} className="sidebar-toggle-btn">
                            <IoMenu size={24} />
                        </button>
                        <h3 style={{margin:0, fontSize:'1.1rem', color:'var(--main-text)'}}>
                           {location.pathname === '/dashboard' || location.pathname === '/' ? 'Dashboard' : 
                            location.pathname.substring(1).charAt(0).toUpperCase() + location.pathname.slice(2)}
                        </h3>
                    </div>
                    
                    <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
                        <ThemeToggleButton />
                        <NotificationBell />
                    </div>
                </header>

                {/* PAGE CONTENT (Scrollable Area) */}
                <div className="content-scroll-area">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default Layout;