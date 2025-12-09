import { useState } from 'react';
import api from '../api';
import TaskForm from './TaskForm';
import CommentSection from './CommentSection';
import { 
  IoPersonAddOutline, 
  IoCalendarOutline, 
  IoFlag,
  IoChatbubbleOutline,
  IoTrashOutline,
  IoChevronDown, 
  IoChevronForward,
  IoAdd
} from "react-icons/io5";
import { FaRegCircle } from "react-icons/fa";

function TaskItem({ 
  task, 
  level = 0, 
  currentUser, 
  userRole, 
  onTaskUpdated, 
  onTaskDeleted,
  onSubtaskCreated
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true); 
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);
  const [showComments, setShowComments] = useState(false); 
  const [editTitle, setEditTitle] = useState(task.title);

  // --- PERMISSION LOGIC ---
  
  // 1. Owner
  const isOwner = userRole === 'owner';

  // 2. Assignee
  const isAssignee = currentUser && task.assigned_to && (currentUser.id === task.assigned_to.id || currentUser.username === task.assigned_to.username);

  // 3. Status Change Permission (Assignee OR Owner)
  const canChangeStatus = isAssignee || isOwner;

  // --- HANDLERS ---

  const handleUpdate = async (updates) => {
    try {
      const res = await api.put(`/api/project/${task.project}/tasks/${task.id}/`, {
          ...task,
          ...updates
      });
      onTaskUpdated(res.data);
    } catch (err) {
      console.error("Error updating task:", err);
      if (err.response && err.response.status === 403) {
          alert("Permission denied: You cannot update this field.");
      } else {
          alert("Failed to update task.");
      }
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete "${task.title}"?`)) {
        try {
            await api.delete(`/api/project/${task.project}/tasks/${task.id}/`);
            onTaskDeleted(task);
        } catch(err) { 
            console.error(err);
            alert("Failed to delete task.");
        }
    }
  };

  const handleCommentAdded = (newComment) => {
      const updatedTask = {
          ...task,
          comments: [...(task.comments || []), newComment]
      };
      onTaskUpdated(updatedTask);
  };

  // --- UI HELPERS ---

  const getStatusBadge = (status) => {
    const s = status.toLowerCase();
    let colorClass = 'status-gray';
    if(s === 'completed') colorClass = 'status-green';
    if(s === 'in progress') colorClass = 'status-blue';
    return (
        <span className={`status-badge ${colorClass}`}>
            <span className="status-dot"></span>
            {status.toUpperCase()}
        </span>
    );
  };

  const getPriorityColor = (p) => {
      if(!p) return 'var(--secondary-text)';
      switch(p.toLowerCase()) {
          case 'high': return '#ff5252';
          case 'medium': return '#ffab40';
          case 'low': return '#4a90e2';
          case 'urgent': return '#d50000';
          default: return 'var(--secondary-text)';
      }
  };

  // Helper object to pass common props recursively
  const commonProps = {
      currentUser,
      userRole,
      onTaskUpdated,
      onTaskDeleted,
      onSubtaskCreated
  };

  return (
    <>
      <div className={`task-row ${showComments ? 'highlight-row' : ''}`}>
        
        {/* COL 1: NAME (Edit Title - Owner Only) */}
        <div className="td-cell name-col" style={{ paddingLeft: `${level * 20 + 10}px` }}>
            <div className="task-name-wrapper">
                {/* Toggle Subtasks */}
                <button 
                    className="row-toggle-btn"
                    style={{visibility: (task.subtasks?.length > 0 || showSubtaskForm) ? 'visible' : 'hidden'}} 
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    {isExpanded ? <IoChevronDown /> : <IoChevronForward />}
                </button>
                
                <FaRegCircle className="task-circle-icon" />

                {isEditing ? (
                    <input 
                        autoFocus
                        className="inline-edit-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={() => {
                            if (editTitle !== task.title) handleUpdate({title: editTitle});
                            setIsEditing(false);
                        }}
                        onKeyDown={(e) => {
                            if(e.key === 'Enter') {
                                if (editTitle !== task.title) handleUpdate({title: editTitle});
                                setIsEditing(false);
                            }
                        }}
                    />
                ) : (
                    <span 
                        className="task-title-text" 
                        onClick={() => isOwner && setIsEditing(true)} // Restrict Edit
                        style={{ cursor: isOwner ? 'text' : 'default' }}
                        title={isOwner ? "Click to edit title" : ""}
                    >
                        {task.title}
                    </span>
                )}
            </div>
        </div>

        {/* COL 2: ASSIGNEE (Display Only) */}
        <div className="td-cell assignee-col">
            <div className="icon-placeholder" title={task.assigned_to?.username || "Unassigned"}>
                {task.assigned_to ? (
                    <span className="user-initial-badge" style={{
                        background: '#5e6c84', color: 'white', borderRadius: '50%', 
                        width: '24px', height: '24px', display:'flex', alignItems:'center', justifyContent:'center', fontSize: '10px'
                    }}>
                        {task.assigned_to.username[0].toUpperCase()}
                    </span>
                ) : (
                    <IoPersonAddOutline />
                )}
            </div>
        </div>

        {/* COL 3: DUE DATE (Owner Only) */}
        <div className="td-cell date-col">
            <div className="date-picker-wrapper">
                 <IoCalendarOutline className="date-icon" />
                 <input 
                    type="date" 
                    className="transparent-date-input"
                    value={task.due_date || ''}
                    onChange={(e) => handleUpdate({ due_date: e.target.value })}
                    disabled={!isOwner} 
                    style={{ cursor: isOwner ? 'pointer' : 'default' }}
                 />
                 <span className="date-display-text">
                    {task.due_date ? new Date(task.due_date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : ''}
                 </span>
            </div>
        </div>

        {/* COL 4: PRIORITY (Owner Only) */}
        <div className="td-cell priority-col">
            <div className="priority-select-wrapper">
                <IoFlag style={{ color: getPriorityColor(task.priority), marginRight: '5px' }} />
                <select 
                    className="transparent-select"
                    value={task.priority || 'normal'}
                    onChange={(e) => handleUpdate({ priority: e.target.value })}
                    disabled={!isOwner}
                    style={{ cursor: isOwner ? 'pointer' : 'default' }}
                >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                </select>
            </div>
        </div>

        {/* COL 5: STATUS (Assignee OR Owner) */}
        <div className="td-cell status-col">
            <div 
                onClick={() => {
                    if(canChangeStatus) {
                        const next = task.status === 'pending' ? 'in progress' : task.status === 'in progress' ? 'completed' : 'pending';
                        handleUpdate({status: next});
                    }
                }} 
                style={{
                    cursor: canChangeStatus ? 'pointer' : 'not-allowed', 
                    opacity: canChangeStatus ? 1 : 0.6
                }}
                title={canChangeStatus ? "Click to change status" : "Only assignee/owner can change status"}
            >
                {getStatusBadge(task.status)}
            </div>
        </div>

        {/* COL 6: COMMENTS (Everyone) */}
        <div className="td-cell comments-col">
            <button 
                className={`icon-action-btn ${showComments ? 'active' : ''}`} 
                onClick={() => setShowComments(!showComments)}
                title={showComments ? "Hide Comments" : "Show Comments"}
            >
                <IoChatbubbleOutline />
                {task.comments?.length > 0 && <span className="count-badge" style={{marginLeft:'5px', fontSize:'0.7rem'}}>{task.comments.length}</span>}
            </button>
        </div>

        {/* COL 7: ACTIONS (Owner Only) */}
        <div className="td-cell actions-col">
            <div className="row-actions">
                {/* Add Subtask: Owner Only */}
                {isOwner && (
                    <button className="icon-action-btn" title="Add Subtask" onClick={() => {
                        setShowSubtaskForm(true);
                        setIsExpanded(true);
                    }}>
                        <IoAdd />
                    </button>
                )}
                
                {/* Delete: Owner Only */}
                {isOwner && (
                    <button className="icon-action-btn delete" title="Delete Task" onClick={handleDelete}>
                        <IoTrashOutline />
                    </button>
                )}
            </div>
        </div>
      </div>

      {/* COMMENTS ROW */}
      {showComments && (
        <div className="task-row comment-row">
            <div style={{ paddingLeft: `${level * 20 + 40}px`, width: '100%' }}>
                <CommentSection task={task} onCommentAdded={handleCommentAdded} />
            </div>
        </div>
      )}

      {/* RECURSIVE SUBTASKS */}
      {isExpanded && (
        <>
            {task.subtasks && task.subtasks.map(subtask => (
                <TaskItem
                    key={subtask.id}
                    task={subtask}
                    level={level + 1}
                    {...commonProps}
                />
            ))}
            
            {showSubtaskForm && (
                <div className="subtask-form-row" style={{ paddingLeft: `${(level + 1) * 20 + 40}px`, paddingBottom: '10px' }}>
                    <TaskForm 
                        projectId={task.project} 
                        parentId={task.id}
                        onCancel={() => setShowSubtaskForm(false)}
                        onCreate={(newSubtask) => {
                            onSubtaskCreated(newSubtask);
                            setShowSubtaskForm(false);
                        }}
                    />
                </div>
            )}
        </>
      )}
    </>
  );
}

export default TaskItem;