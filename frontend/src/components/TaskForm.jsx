import { useState } from 'react';
import api from '../api';
import { 
    IoCalendarOutline, 
    IoPersonOutline, 
    IoFlagOutline,
    IoEllipseOutline 
} from "react-icons/io5";

function TaskForm({ projectId, parentId = null, onCreate, onCancel }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assigned_to_username: '',
    status: 'pending',
    priority: 'normal',
    due_date: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const dataToSend = { ...formData };
      if (parentId) dataToSend.parent_id = parentId;
      if (!dataToSend.assigned_to_username.trim()) delete dataToSend.assigned_to_username;
      if (!dataToSend.due_date) delete dataToSend.due_date;

      const res = await api.post(`api/project/${projectId}/tasks/`, dataToSend);
      onCreate(res.data); 
      setFormData({
        title: '',
        description: '',
        assigned_to_username: '',
        status: 'pending',
        priority: 'normal',
        due_date: '',
      });
    } catch (err) {
      console.error("Error creating task:", err);
    }
  };

  return (
    <div className="compact-form-container">
        <form onSubmit={handleSubmit}>
            {/* 1. HEADER: TITLE */}
            <input
                autoFocus
                name="title"
                placeholder="What needs to be done?"
                value={formData.title}
                onChange={handleChange}
                className="compact-input title-input"
                required
            />

            {/* 2. BODY: DESCRIPTION */}
            <textarea
                name="description"
                placeholder="Add a description..."
                value={formData.description}
                onChange={handleChange}
                className="compact-textarea"
                rows="2"
            />

            {/* 3. META BAR (Properties in one row) */}
            <div className="compact-meta-bar">
                
                {/* Status */}
                <div className="meta-item">
                    <IoEllipseOutline className="meta-icon"/>
                    <select 
                        name="status" 
                        value={formData.status} 
                        onChange={handleChange}
                        className="compact-select"
                        title="Status"
                    >
                        <option value="pending">To Do</option>
                        <option value="in progress">In Progress</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>

                {/* Priority */}
                <div className="meta-item">
                    <IoFlagOutline className="meta-icon"/>
                    <select 
                        name="priority" 
                        value={formData.priority} 
                        onChange={handleChange}
                        className="compact-select"
                        title="Priority"
                    >
                        <option value="low">Low</option>
                        <option value="normal">Normal</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                    </select>
                </div>

                {/* Due Date */}
                <div className="meta-item">
                    <IoCalendarOutline className="meta-icon"/>
                    <input
                        type="date"
                        name="due_date"
                        value={formData.due_date}
                        onChange={handleChange}
                        className="compact-date-input"
                        title="Due Date"
                    />
                </div>

                {/* Assignee */}
                <div className="meta-item assignee-wrapper">
                    <IoPersonOutline className="meta-icon"/>
                    <input
                        type="text"
                        name="assigned_to_username"
                        placeholder="Assignee..."
                        value={formData.assigned_to_username}
                        onChange={handleChange}
                        className="compact-text-input"
                    />
                </div>
            </div>

            {/* 4. FOOTER: ACTIONS */}
            <div className="compact-footer">
                {onCancel && (
                    <button type="button" className="cancel-btn small" onClick={onCancel}>
                        Cancel
                    </button>
                )}
                <button type="submit" className="submit-btn small">
                    {parentId ? "Save Subtask" : "Create Task"}
                </button>
            </div>
        </form>
    </div>
  );
}

export default TaskForm;