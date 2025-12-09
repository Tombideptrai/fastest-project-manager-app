import { useState, useEffect } from 'react';
import api from '../api';
import ProjectForm from './ProjectForm';

function ProjectList() {
    const [projects, setProjects] = useState([]);

    useEffect(() => {
        const getProjects = async() => {
            try {
                const res = await api.get('/api/projects/');
                setProjects(res.data);
            } catch (err) {
                console.error('Error getting project data: ', err);
            }
        };
        getProjects();
    }, []);

    const handleCreate = async(newProject) => {
        try {
            const res = api.post('api/projects/', newProject)
            setProjects([...projects, res.data])
        } catch (err) {
            console.error('Error creating project: ', err);
        }
    }

    const handleUpdate = async(id, updatedData) => {
        try {
            const res = api.put('api/projects/${id}', updatedData);
            setProjects(projects.map(p => p.id === id ? res.data : p))
        } catch (err) {
            console.error('Error updating project data: ', err);
        }
    }

    const handleDelete = async(id) => {
        try {
            const res = api.delete('api/projects/${id}');
            setProjects(projects.filter(p => p.id !== id));
        } catch (err) {
            console.error('Error deleting project data: ', err)
        }
    }

    return (
        <div className='list-wrapper'>
            <ProjectForm onCreate = {handleCreate} /> 

            {projects.map(project => (
                <div key = {project.id} className = 'project-card'> 
                    <h3> {project.title} </h3>
                    <h4> {project.description} </h4>
                    <button onClick={() => handleDelete(project.id)}> Delete </button>

                </div>
            ))}
        </div>
    )
}

export default ProjectList;