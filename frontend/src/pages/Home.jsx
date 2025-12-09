import { useState, useEffect } from 'react';
import api from '../api';
import ProjectForm from '../components/ProjectForm';
import TaskList from '../components/TaskList';
import ContributorForm from '../components/ContributorForm';
import { IoMdAddCircle } from "react-icons/io";
import { FaEdit } from "react-icons/fa";
import { MdDeleteForever } from "react-icons/md";
import { IoPeople } from "react-icons/io5"; // Changed icon

function Home() {
    const [projects, setProjects] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [editingProjectId, setEditingProjectId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [showProjectForm, setShowProjectForm] = useState(false);
    
    // Unified state for viewing team (instead of just managing)
    const [viewingTeamFor, setViewingTeamFor] = useState(null);
    
    const [expandedProjects, setExpandedProjects] = useState([]);

    // Contributor editing state
    const [editingContributorId, setEditingContributorId] = useState(null);
    const [editingContributorRole, setEditingContributorRole] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const userRes = await api.get('/api/me/');
                setCurrentUser(userRes.data);

                const projectsRes = await api.get(`/api/projects/`);
                const data = Array.isArray(projectsRes.data) ? projectsRes.data : projectsRes.data.results || projectsRes.data.projects || [];
                setProjects(data);

                const allProjectIds = data.map(p => p.id);
                setExpandedProjects(allProjectIds);

            } catch (err) {
                console.error("Error fetching initial data:", err);
            }
        };
        fetchData();
    }, []);

    const toggleProjectTasks = (projectId) => {
        setExpandedProjects(prevExpanded =>
            prevExpanded.includes(projectId)
                ? prevExpanded.filter(id => id !== projectId)
                : [...prevExpanded, projectId]
        );
    };

    const handleCreate = (newProject) => {
        setProjects([...projects, newProject]);
        setExpandedProjects(prev => [...prev, newProject.id]);
        setShowProjectForm(false);
    };

    const handleEdit = (project) => {
        setEditingProjectId(project.id);
        setEditTitle(project.title);
        setEditDescription(project.description);
    };

    const handleUpdate = async (id) => {
        try {
            const res = await api.put(`/api/project/${id}/`, {
                title: editTitle,
                description: editDescription
            });
            setProjects(projects.map(p => (p.id === id ? res.data : p)));
            setEditingProjectId(null);
            setEditTitle('');
            setEditDescription('');
        } catch (err) {
            console.error("Error updating project:", err);
            alert("Failed to update project. Only the owner can do this.");
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this project? This is permanent.")) {
            try {
                await api.delete(`/api/project/${id}/`);
                setProjects(projects.filter(p => p.id !== id));
            } catch (err) {
                console.error("Error deleting project:", err);
                alert("Failed to delete project. Only the owner can do this.");
            }
        }
    };

    // --- CONTRIBUTOR HANDLERS ---

    const handleEditContributor = (contributor) => {
        setEditingContributorId(contributor.id);
        setEditingContributorRole(contributor.role);
    };

    const handleCancelEditContributor = () => {
        setEditingContributorId(null);
        setEditingContributorRole('');
    };

    const handleUpdateContributorRole = async (projectId, contributorId) => {
        try {
            const res = await api.patch(
                `/api/project/${projectId}/contributors/${contributorId}/`,
                { role: editingContributorRole }
            );

            setProjects(currentProjects =>
                currentProjects.map(p =>
                    p.id === projectId
                        ? {
                            ...p, contributors: p.contributors.map(c =>
                                c.id === contributorId ? res.data : c
                            )
                        }
                        : p
                )
            );
            handleCancelEditContributor();
        } catch (err) {
            console.error("Error updating contributor role:", err);
            alert("Failed to update role.");
        }
    };

    const handleDeleteContributor = async (projectId, contributorId) => {
        if (window.confirm("Are you sure you want to remove this contributor?")) {
            try {
                await api.delete(`/api/project/${projectId}/contributors/${contributorId}/`);
                setProjects(currentProjects =>
                    currentProjects.map(p =>
                        p.id === projectId
                            ? { ...p, contributors: p.contributors.filter(c => c.id !== contributorId) }
                            : p
                    )
                );
            } catch (err) {
                console.error("Error deleting contributor:", err);
                alert("Failed to remove contributor.");
            }
        }
    };

    if (!currentUser) {
        return <div className="page-content"><p>Loading projects...</p></div>;
    }

    return (
        <div className="page-content">
            <div className="page-header-row">
                <h1 className="header-title">Projects</h1>
                <button className="add-project-btn" onClick={() => setShowProjectForm(!showProjectForm)}>
                    <IoMdAddCircle size={20} style={{ marginRight: '5px' }} />
                    New Project
                </button>
            </div>

            {showProjectForm && (
                <div className="project-form-wrapper">
                    <ProjectForm
                        onCreate={handleCreate}
                        onCancel={() => setShowProjectForm(false)}
                    />
                </div>
            )}

            <div className="projects-wrapper">
                {projects.length === 0 ? (
                    <div className="empty-state">
                        <p>No projects found. Create one to get started.</p>
                    </div>
                ) : (
                    projects.map((project) => {
                        const isOwner = project.user_role === 'owner';
                        return (
                            <div key={project.id} className="project-section">
                                {editingProjectId === project.id ? (
                                    <div className="project-edit-form">
                                        <input
                                            type="text"
                                            className="edit-input"
                                            value={editTitle}
                                            onChange={(e) => setEditTitle(e.target.value)}
                                            placeholder="Project title"
                                        />
                                        <textarea
                                            className="edit-textarea"
                                            value={editDescription}
                                            onChange={(e) => setEditDescription(e.target.value)}
                                            placeholder="Project description"
                                        />
                                        <div className="edit-actions">
                                            <button className="save-btn" onClick={() => handleUpdate(project.id)}>
                                                Save
                                            </button>
                                            <button className="cancel-btn" onClick={() => setEditingProjectId(null)}>
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="project-header">
                                        <div className="project-info">
                                            <div className="project-title-wrapper">
                                                <button
                                                    className="icon-btn project-toggle-btn"
                                                    onClick={() => toggleProjectTasks(project.id)}
                                                    title={expandedProjects.includes(project.id) ? "Collapse project" : "Expand project"}
                                                >
                                                    {expandedProjects.includes(project.id) ? '▼' : '►'}
                                                </button>
                                                <h2 className="project-title">{project.title}</h2>
                                            </div>
                                            <p className="project-description">{project.description}</p>
                                        </div>
                                        
                                        <div className="project-actions">
                                            {/* Everyone can see the "View Team" button */}
                                            <button 
                                                className={`icon-action-btn ${viewingTeamFor === project.id ? 'active' : ''}`} 
                                                title="View Project Team" 
                                                onClick={() => setViewingTeamFor(viewingTeamFor === project.id ? null : project.id)}
                                            >
                                                <IoPeople />
                                            </button>

                                            {isOwner && (
                                                <>
                                                    <button className="icon-action-btn" title="Edit Project" onClick={() => handleEdit(project)}>
                                                        <FaEdit />
                                                    </button>
                                                    <button className="icon-action-btn delete" title="Delete Project" onClick={() => handleDelete(project.id)}>
                                                        <MdDeleteForever />
                                                    </button>
                                                </>
                                            )}
                                            
                                            {!isOwner && <span className="tag waiting">{project.user_role}</span>}
                                        </div>
                                    </div>
                                )}

                                {/* TEAM / CONTRIBUTORS SECTION */}
                                {viewingTeamFor === project.id && (
                                    <div className="contributor-management-section">
                                        <h4 style={{marginBottom:'15px', color:'var(--main-text)'}}>
                                            {isOwner ? "Manage Team" : "Project Team"}
                                        </h4>
                                        
                                        <ul className="contributor-list">
                                            {project.contributors && project.contributors.length > 0 ? (
                                                project.contributors.map(c => (
                                                    <li key={c.id}>
                                                        {editingContributorId === c.id ? (
                                                            // EDIT MODE (Owner only reaches here)
                                                            <>
                                                                <strong>{c.user.username}</strong>
                                                                <select
                                                                    className="compact-select"
                                                                    value={editingContributorRole}
                                                                    onChange={(e) => setEditingContributorRole(e.target.value)}
                                                                    style={{border:'1px solid var(--border-color)', marginLeft:'auto', marginRight:'10px'}}
                                                                >
                                                                    <option value="contributor">Contributor</option>
                                                                    <option value="viewer">Viewer</option>
                                                                    <option value="admin">Admin</option>
                                                                </select>
                                                                <div className="contributor-actions">
                                                                    <button className="save-btn small" onClick={() => handleUpdateContributorRole(project.id, c.id)}>Save</button>
                                                                    <button className="cancel-btn small" onClick={handleCancelEditContributor}>Cancel</button>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            // VIEW MODE
                                                            <>
                                                                <span style={{display:'flex', alignItems:'center', gap:'10px'}}>
                                                                    <strong style={{color:'var(--main-text)'}}>{c.user.username}</strong> 
                                                                    <span className="tag review" style={{fontSize:'0.7rem'}}>{c.role}</span>
                                                                </span>
                                                                
                                                                {/* Only Owner can edit/delete others (and not themselves ideally, but basic logic here) */}
                                                                {isOwner && c.role !== 'owner' && (
                                                                    <div className="contributor-actions">
                                                                        <button className="icon-action-btn" title="Edit Role" onClick={() => handleEditContributor(c)}>
                                                                            <FaEdit size={14}/>
                                                                        </button>
                                                                        <button className="icon-action-btn delete" title="Remove" onClick={() => handleDeleteContributor(project.id, c.id)}>
                                                                            <MdDeleteForever size={14}/>
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                    </li>
                                                ))
                                            ) : (
                                                <li style={{padding:'15px', color:'var(--secondary-text)', fontStyle:'italic'}}>
                                                    No other contributors.
                                                </li>
                                            )}
                                        </ul>

                                        {/* Add Member Form - Only for Owner */}
                                        {isOwner && (
                                            <ContributorForm
                                                projectId={project.id}
                                                onCreate={(newContributor) => {
                                                    setProjects(currentProjects =>
                                                        currentProjects.map(p =>
                                                            p.id === project.id
                                                                ? { ...p, contributors: [...p.contributors, newContributor] }
                                                                : p
                                                        )
                                                    );
                                                }}
                                            />
                                        )}
                                    </div>
                                )}

                                {expandedProjects.includes(project.id) && (
                                    <TaskList
                                        projectId={project.id}
                                        userRole={project.user_role}
                                        currentUser={currentUser}
                                    />
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}

export default Home;