import { useState, useEffect } from 'react';
import api from '../api';
import '../styles/Dashboard.css';
import { FaProjectDiagram, FaTasks, FaCheckCircle } from "react-icons/fa";

function Dashboard() {
    const [stats, setStats] = useState({ total_projects: 0, pending_tasks: 0, completed_tasks: 0 });
    const [projects, setProjects] = useState([]);
    const [urgentTasks, setUrgentTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const res = await api.get('/api/dashboard-stats/');
                setStats(res.data.stats);
                setProjects(res.data.project_progress);
                setUrgentTasks(res.data.urgent_tasks);
            } catch (error) {
                console.error("Error loading dashboard:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    if (loading) return <div style={{padding: 20}}>Loading Dashboard...</div>;

    return (
        <div className="dashboard-container">
            <h1 className="dashboard-header">Dashboard</h1>

            {/* 1. Top Stats Row */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div>
                        <div className="stat-number">{stats.total_projects}</div>
                        <div className="stat-label">Active Projects</div>
                    </div>
                    <FaProjectDiagram size={30} color="#4a90e2" opacity={0.5}/>
                </div>
                <div className="stat-card">
                    <div>
                        <div className="stat-number">{stats.pending_tasks}</div>
                        <div className="stat-label">My Pending Tasks</div>
                    </div>
                    <FaTasks size={30} color="#f57c00" opacity={0.5}/>
                </div>
                <div className="stat-card">
                    <div>
                        <div className="stat-number">{stats.completed_tasks}</div>
                        <div className="stat-label">Tasks Completed</div>
                    </div>
                    <FaCheckCircle size={30} color="#4caf50" opacity={0.5}/>
                </div>
            </div>

            {/* 2. Main Content Area */}
            <div className="dashboard-content">
                
                {/* Left Column: Project Progress */}
                <div className="content-card">
                    <h3 className="card-title">Project Status</h3>
                    {projects.length === 0 ? <p>No projects found.</p> : 
                        projects.map(p => (
                            <div key={p.id} className="project-progress-item">
                                <div className="progress-header">
                                    <strong>{p.title}</strong>
                                    <span>{p.percent}% ({p.done_tasks}/{p.total_tasks} tasks)</span>
                                </div>
                                <div className="progress-bar-bg">
                                    <div 
                                        className="progress-bar-fill" 
                                        style={{width: `${p.percent}%`, backgroundColor: p.percent === 100 ? '#4caf50' : '#4a90e2'}}
                                    ></div>
                                </div>
                            </div>
                        ))
                    }
                </div>

                {/* Right Column: Urgent Tasks */}
                <div className="content-card">
                    <h3 className="card-title">My Urgent Tasks</h3>
                    {urgentTasks.length === 0 ? <p style={{color:'#888'}}>You are all caught up!</p> :
                        urgentTasks.map(task => (
                            <div key={task.id} className="urgent-task-item">
                                <div>
                                    <div style={{fontWeight:500}}>{task.title}</div>
                                    <div style={{fontSize:'0.8rem', color:'#666'}}>Due: {task.due_date || 'No date'}</div>
                                </div>
                                <span className="task-tag">{task.status}</span>
                            </div>
                        ))
                    }
                </div>
            </div>
        </div>
    );
}

export default Dashboard;