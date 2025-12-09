import { useState } from 'react';
import api from '../api';
import { useNavigate, Link } from 'react-router-dom';
import "../styles/Form.css"; // Correct import path for styles

function Register() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [email, setEmail] = useState(""); 
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    
    const handleRegister = async (e) => {
        e.preventDefault(); 
        setLoading(true);
        try {
            // Ensure this URL matches your backend route
            await api.post("api/user/register/", {
                username, 
                password, 
                email 
            });
            alert("Successfully registered! You can now login.");
            navigate('/login');
        } catch (error) {
           console.error(error);
           alert("Registration failed. Username or Email might be taken.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container"> 
            <div className="auth-card">
                <h2 className="auth-title">Create Account</h2>
                <p className="auth-subtitle">Sign up to get started</p>
                
                <form className="auth-form" onSubmit={handleRegister}>
                    <div className="form-group">
                        <input 
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="form-input"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <input 
                            type="email"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="form-input"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <input 
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="form-input"
                            required
                        />
                    </div>

                    <button className="auth-button" type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Sign Up"}
                    </button>
                </form>

                <p className="auth-link"> 
                    Already have an account? 
                    <Link to="/login">Login here</Link>
                </p>
            </div>
        </div>
    );
}

export default Register;