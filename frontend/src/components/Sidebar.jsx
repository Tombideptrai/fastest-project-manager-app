import { NavLink, useNavigate } from 'react-router-dom';
import { FaChartPie, FaProjectDiagram, FaHashtag, FaUserCircle, FaSignOutAlt } from 'react-icons/fa';
import ThemeToggleButton from './ThemeToggleButton'; 

function Sidebar({ isOpen }) {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
        navigate('/login');
    };

    return (
        // Apply 'closed' class if isOpen is false
        <aside className={`sidebar-container ${isOpen ? 'open' : 'closed'}`}>
            <div className="sidebar-header">
                <h2>TaskApp</h2> 
            </div>

            <nav className="sidebar-nav">
                <NavLink to="/dashboard" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                    <FaChartPie className="nav-icon" />
                    <span>Dashboard</span>
                </NavLink>

                <NavLink to="/projects" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                    <FaProjectDiagram className="nav-icon" />
                    <span>Projects</span>
                </NavLink>

                <NavLink to="/channels" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                    <FaHashtag className="nav-icon" />
                    <span>Channels</span>
                </NavLink>
            </nav>

            <div className="sidebar-footer">
                <div className="footer-actions">
                    <ThemeToggleButton />
                </div>
                
                <div className="account-section">
                    <div className="user-info">
                        <FaUserCircle size={24} />
                        <span>Account</span>
                    </div>
                    <button onClick={handleLogout} className="logout-mini-btn" title="Logout">
                        <FaSignOutAlt />
                    </button>
                </div>
            </div>
        </aside>
    );
}

export default Sidebar;