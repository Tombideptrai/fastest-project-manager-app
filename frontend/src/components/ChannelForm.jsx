import { useState, useEffect } from 'react';
import api from '../api';

function ChannelForm({ onSubmit, onCancel, initialData = {} }) {
    const [formData, setFormData] = useState({
        name: initialData.name || '',
        description: initialData.description || '',
        project_id: initialData.project || '' // Assuming backend sends 'project' ID
    });
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const res = await api.get('/api/projects/');
                // Handle pagination if your API uses it, otherwise assume array
                const data = Array.isArray(res.data) ? res.data : res.data.results || [];
                setProjects(data);
                
                // If creating new and we have projects, default to the first one? 
                // Or leave empty to force selection. Let's leave empty.
            } catch (err) {
                console.error("Error loading projects for channel:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchProjects();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Pass data back to parent
        onSubmit(formData);
    };

    return (
        <div className="channel-form-wrapper">
            <h2>{initialData.id ? "Edit Channel" : "Create New Channel"}</h2>
            
            <form onSubmit={handleSubmit} className="modern-form">
                <div className="form-group">
                    <label>Channel Name</label>
                    <input 
                        name="name"
                        className="form-input" 
                        value={formData.name} 
                        onChange={handleChange}
                        placeholder="# general"
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Assign to Project</label>
                    <select
                        name="project_id"
                        className="form-select"
                        value={formData.project_id}
                        onChange={handleChange}
                        required
                        disabled={loading}
                    >
                        <option value="">-- Select a Project --</option>
                        {projects.map(p => (
                            <option key={p.id} value={p.id}>
                                {p.title}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label>Description</label>
                    <textarea 
                        name="description"
                        className="form-textarea" 
                        value={formData.description} 
                        onChange={handleChange}
                        placeholder="What is this channel about?"
                        rows="3"
                    />
                </div>

                <div className="form-actions">
                    <button type="submit" className="submit-btn">
                        {initialData.id ? "Save Changes" : "Create Channel"}
                    </button>
                    <button type="button" className="cancel-btn" onClick={onCancel}>
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ChannelForm;