import { useState } from 'react'; 
import api from '../api'
import { useNavigate, Link } from 'react-router-dom';
import "../styles/Form.css"; // Correct import path for styles

function Login() {
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post("api/token/", { username, password });
            localStorage.setItem("access", res.data.access);
            localStorage.setItem("refresh", res.data.refresh);
            navigate('/dashboard');
        } catch (error) {
            alert("Invalid credentials");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-container"> 
            <div className="auth-card">
                <h2 className="auth-title">Welcome Back</h2>
                <p className="auth-subtitle">Login to your account</p>
                
                <form className="auth-form" onSubmit={handleLogin}>
                    <div className="form-group">
                        <input 
                            className="form-input"
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}    
                            required
                        />
                    </div>

                    <div className="form-group">
                        <input
                            className="form-input"
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div style={{textAlign: 'right', marginBottom: '15px'}}>
                        <Link to="/forgot-password" style={{fontSize: '0.85rem', color: '#666', textDecoration: 'none'}}>
                            Forgot Password?
                        </Link>
                    </div>

                    <button className="auth-button" type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>
                
                <p className="auth-link"> 
                    Don't have an account? 
                    <Link to="/register">Sign up here</Link>
                </p>
            </div>
        </div>
    );
}

export default Login;