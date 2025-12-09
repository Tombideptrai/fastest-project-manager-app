import { useState, useEffect } from 'react';
import api from '../api';
import { IoSaveOutline, IoKeyOutline, IoPersonOutline } from "react-icons/io5";

function Settings() {
    // Profile State
    const [user, setUser] = useState({ username: '', email: '' });
    const [loadingProfile, setLoadingProfile] = useState(false);

    // Password State
    const [passwords, setPasswords] = useState({
        old_password: '',
        new_password: '',
        confirm_password: ''
    });
    const [loadingPassword, setLoadingPassword] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/api/me/');
                setUser({ 
                    username: res.data.username, 
                    email: res.data.email || '' 
                });
            } catch (err) {
                console.error("Failed to load profile:", err);
            }
        };
        fetchProfile();
    }, []);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setLoadingProfile(true);
        try {
            await api.put('/api/user/update-profile/', user);
            alert("Profile updated successfully!");
        } catch (err) {
            console.error(err);
            alert("Failed to update profile. Email might be taken.");
        } finally {
            setLoadingProfile(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (passwords.new_password !== passwords.confirm_password) {
            alert("New passwords do not match!");
            return;
        }
        setLoadingPassword(true);
        try {
            await api.put('/api/user/change-password/', {
                old_password: passwords.old_password,
                new_password: passwords.new_password
            });
            alert("Password changed successfully!");
            setPasswords({ old_password: '', new_password: '', confirm_password: '' });
        } catch (err) {
            console.error(err);
            const errorMsg = err.response?.data?.old_password?.[0] || "Failed to change password.";
            alert(errorMsg);
        } finally {
            setLoadingPassword(false);
        }
    };

    return (
        <div className="page-content">
            <div className="page-header-row">
                <h1 className="header-title">Account Settings</h1>
            </div>

            <div className="settings-container">
                
                {/* 1. PROFILE SECTION */}
                <div className="settings-card">
                    <div className="section-title">
                        <IoPersonOutline className="title-icon" />
                        Profile Information
                    </div>
                    <form onSubmit={handleProfileUpdate}>
                        <div className="settings-form-group">
                            <label>Username</label>
                            <input
                                type="text"
                                className="form-input" 
                                value={user.username}
                                onChange={(e) => setUser({ ...user, username: e.target.value })}
                                required
                            />
                        </div>
                        <div className="settings-form-group">
                            <label>Email Address</label>
                            <input
                                type="email"
                                className="form-input"
                                value={user.email}
                                onChange={(e) => setUser({ ...user, email: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-actions right">
                            <button type="submit" className="save-btn" disabled={loadingProfile}>
                                {loadingProfile ? "Saving..." : <><IoSaveOutline className="btn-icon" /> Save Changes</>}
                            </button>
                        </div>
                    </form>
                </div>

                {/* 2. PASSWORD SECTION */}
                <div className="settings-card">
                    <div className="section-title">
                        <IoKeyOutline className="title-icon" />
                        Change Password
                    </div>
                    <form onSubmit={handlePasswordChange}>
                        <div className="settings-form-group">
                            <label>Current Password</label>
                            <input
                                type="password"
                                className="form-input"
                                value={passwords.old_password}
                                onChange={(e) => setPasswords({ ...passwords, old_password: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-row-split">
                            <div className="settings-form-group">
                                <label>New Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={passwords.new_password}
                                    onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="settings-form-group">
                                <label>Confirm New Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={passwords.confirm_password}
                                    onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-actions right">
                            <button type="submit" className="submit-btn" disabled={loadingPassword}>
                                {loadingPassword ? "Updating..." : "Update Password"}
                            </button>
                        </div>
                    </form>
                </div>

            </div>
        </div>
    );
}

export default Settings;