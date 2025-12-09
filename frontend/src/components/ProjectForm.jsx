import { useState } from 'react';
import api from '../api';
import { IoClose, IoPersonAddOutline } from "react-icons/io5";

function ProjectForm({ onCreate, onCancel }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    
    // Contributors State
    const [contributors, setContributors] = useState([]); 
    const [newContributor, setNewContributor] = useState("");

    const handleAddContributor = (e) => {
        e.preventDefault();
        if (newContributor.trim() && !contributors.includes(newContributor.trim())) {
            setContributors([...contributors, newContributor.trim()]);
            setNewContributor("");
        }
    };

    const handleRemoveContributor = (username) => {
        setContributors(contributors.filter(c => c !== username));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim()) return;

        try {
            // 1. Create the Project first
            const projectRes = await api.post('/api/projects/', { title, description });
            
            // We use 'let' because we will modify this object before sending it up
            let newProject = projectRes.data;

            // 2. Add Contributors (if any)
            if (contributors.length > 0) {
                // Create an array of API calls
                const contributorPromises = contributors.map(username => 
                    api.post(`api/project/${newProject.id}/contributors/`, {
                        user_username: username,
                        role: 'contributor'
                    })
                    .then(res => res.data) // Return the successful data
                    .catch(err => {
                        console.error(`Failed to add ${username}`, err);
                        alert(`Warning: Could not add user "${username}". Check if they exist.`);
                        return null; // Return null on failure so we can filter it out
                    })
                );
                
                // Wait for all additions to finish
                const results = await Promise.all(contributorPromises);
                
                // Filter out any failed additions
                const successfulContributors = results.filter(c => c !== null);

                // 3. Manually update the local project object
                // We assume 'newProject.contributors' exists (containing the owner).
                // We append our newly added contributors to this list.
                if (newProject.contributors) {
                    newProject.contributors = [...newProject.contributors, ...successfulContributors];
                } else {
                    newProject.contributors = successfulContributors;
                }
            }

            // 4. Pass the UPDATED project back to Parent
            onCreate(newProject);
            
        } catch (err) {
            console.error("Error creating project:", err);
            alert("Failed to create project.");
        }
    };

    return (
        <div className="compact-form-container">
            <h3 style={{margin:'0 0 15px 0', color:'var(--main-text)'}}>New Project</h3>
            
            <form onSubmit={handleSubmit}>
                {/* TITLE */}
                <input
                    autoFocus
                    type='text'
                    placeholder='Project Title'
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    className="compact-input title-input"
                />

                {/* DESCRIPTION */}
                <textarea 
                    placeholder='Description...'
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="compact-textarea"
                    rows="3"
                />

                {/* CONTRIBUTORS SECTION */}
                <div className="compact-meta-bar" style={{flexDirection:'column', alignItems:'flex-start', gap:'10px'}}>
                    <div style={{fontSize:'0.85rem', fontWeight:'600', color:'var(--secondary-text)'}}>Add Contributors</div>
                    
                    <div style={{display:'flex', gap:'10px', width:'100%'}}>
                        <div className="meta-item" style={{flex:1}}>
                            <IoPersonAddOutline className="meta-icon"/>
                            <input 
                                value={newContributor}
                                onChange={(e) => setNewContributor(e.target.value)}
                                placeholder="Enter username"
                                className="compact-text-input"
                                style={{width:'100%'}}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddContributor(e);
                                    }
                                }}
                            />
                        </div>
                        <button type="button" onClick={handleAddContributor} className="add-btn small">Add</button>
                    </div>

                    {/* Contributor Chips */}
                    {contributors.length > 0 && (
                        <div style={{display:'flex', flexWrap:'wrap', gap:'8px', marginTop:'5px'}}>
                            {contributors.map(username => (
                                <span key={username} className="contributor-chip">
                                    {username}
                                    <button type="button" onClick={() => handleRemoveContributor(username)}>
                                        <IoClose size={14} />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* ACTIONS */}
                <div className="compact-footer">
                    {onCancel && (
                        <button type='button' className="cancel-btn small" onClick={onCancel}>
                            Cancel
                        </button>
                    )}
                    <button type='submit' className="submit-btn small">
                        Create Project
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ProjectForm;