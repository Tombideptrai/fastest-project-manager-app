import { useState } from 'react';
import api from '../api';
import { Link } from 'react-router-dom';
import "../styles/Form.css"; 

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/api/password-reset/', { email });
            // Always show success message for security reasons
            setMessage("If an account exists with that email, a reset link has been sent.");
        } catch (err) {
            console.error(err);
            setMessage("Error sending request. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2 className="auth-title">Reset Password</h2>
                <p className="auth-subtitle">Enter your email to receive a reset link</p>
                
                {message ? (
                    <div style={{textAlign:'center', padding:'20px'}}>
                        <p style={{color: '#49beb7', marginBottom:'15px', fontWeight:'500'}}>{message}</p>
                        <Link to="/login" className="auth-button" style={{display:'inline-block', textDecoration:'none', lineHeight:'40px'}}>
                            Back to Login
                        </Link>
                    </div>
                ) : (
                    <form className="auth-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <input
                                className="form-input"
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <button className="auth-button" type="submit" disabled={loading}>
                            {loading ? "Sending..." : "Send Reset Link"}
                        </button>
                        <p className="auth-link" style={{marginTop:'15px'}}>
                            <Link to="/login">Cancel</Link>
                        </p>
                    </form>
                )}
            </div>
        </div>
    );
}

export default ForgotPassword;