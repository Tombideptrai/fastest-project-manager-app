import { useState } from 'react';
import api from '../api';
import { IoPersonAddOutline } from "react-icons/io5";

function ContributorForm({ projectId, onCreate, onCancel }) {
  const [formData, setFormData] = useState({
    user_username: '',
    role: 'contributor',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`api/project/${projectId}/contributors/`, formData);
      onCreate(res.data);
      setFormData({
        user_username: '',
        role: 'contributor',
      });
    } catch (err) {
      console.error("Error adding contributor:", err);
      alert("Failed to add contributor. User might not exist or is already added.");
    }
  };

  return (
    <div className="compact-form-container" style={{ marginTop: '15px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            
            {/* Username Input */}
            <div className="meta-item" style={{ flex: 1, padding: '8px 12px' }}>
                <IoPersonAddOutline className="meta-icon" />
                <input
                    type="text"
                    name="user_username"
                    placeholder="Username to add..."
                    value={formData.user_username}
                    onChange={handleChange}
                    required
                    className="compact-text-input"
                    style={{ width: '100%', fontSize: '0.9rem' }}
                />
            </div>

            {/* Role Select */}
            <div className="meta-item" style={{ width: '140px', padding: '8px 12px' }}>
                <select 
                    name="role" 
                    value={formData.role} 
                    onChange={handleChange}
                    className="compact-select"
                    style={{ width: '100%', fontSize: '0.9rem' }}
                >
                    <option value="contributor">Contributor</option>
                    <option value="viewer">Viewer</option>
                    <option value="admin">Admin</option>
                </select>
            </div>

            {/* Actions */}
            <button type="submit" className="submit-btn small" title="Add Contributor">
                Add Member
            </button>
            
            {onCancel && (
                <button type="button" className="cancel-btn small" onClick={onCancel}>
                    Cancel
                </button>
            )}
        </form>
    </div>
  );
}

export default ContributorForm;