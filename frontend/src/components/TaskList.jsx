import { useState, useEffect } from 'react';
import api from '../api';
import TaskForm from './TaskForm';
import TaskItem from './TaskItem'; 
import { IoIosAdd } from "react-icons/io";

// --- HELPER FUNCTIONS FOR RECURSIVE STATE UPDATES ---

function addSubtaskToState(currentTasks, newSubtask) {
  return currentTasks.map(task => {
    // Match against the 'parent' ID (integer) returned by backend
    if (task.id === newSubtask.parent) {
      return { ...task, subtasks: [...(task.subtasks || []), newSubtask] };
    }
    // Continue recursion if this task has children
    if (task.subtasks && task.subtasks.length > 0) {
      return { ...task, subtasks: addSubtaskToState(task.subtasks, newSubtask) };
    }
    return task;
  });
}

function updateTaskInState(currentTasks, updatedTask) {
  return currentTasks.map(task => {
    if (task.id === updatedTask.id) {
      // Preserve existing subtasks because the update response might not include them deeply nested
      const subtasks = updatedTask.subtasks || task.subtasks;
      return { ...updatedTask, subtasks: subtasks };
    }
    if (task.subtasks && task.subtasks.length > 0) {
      return { ...task, subtasks: updateTaskInState(task.subtasks, updatedTask) };
    }
    return task;
  });
}

function deleteTaskFromState(currentTasks, deletedTask) {
  return currentTasks.filter(task => task.id !== deletedTask.id)
    .map(task => {
      if (task.subtasks && task.subtasks.length > 0) {
        return { ...task, subtasks: deleteTaskFromState(task.subtasks, deletedTask) };
      }
      return task;
    });
}

// --- MAIN COMPONENT ---

function TaskList({ projectId, userRole, currentUser }) { 
  const [tasks, setTasks] = useState([]);
  const [showTaskForm, setShowTaskForm] = useState(false);

  // PERMISSION: Only Owner can create top-level tasks
  const canAddTask = userRole === 'owner';

  useEffect(() => {
    const getTasks = async () => {
      try {
        const res = await api.get(`api/project/${projectId}/tasks/`);
        setTasks(res.data);
      } catch (err) {
        console.error("Error getting tasks:", err);
      }
    };
    getTasks();
  }, [projectId]);

  // --- HANDLERS ---

  const handleCreateTopLevelTask = (newTask) => { 
    setTasks([...tasks, newTask]);
    setShowTaskForm(false);
  };
  
  const handleSubtaskCreated = (newSubtask) => {
    setTasks(currentTasks => addSubtaskToState(currentTasks, newSubtask));
  };
  
  const handleTaskUpdated = (updatedTask) => {
    setTasks(currentTasks => updateTaskInState(currentTasks, updatedTask));
  };
  
  const handleTaskDeleted = (deletedTask) => {
    setTasks(currentTasks => deleteTaskFromState(currentTasks, deletedTask));
  };

  return (
    <div className="tasks-section">
      <div className="tasks-header-wrapper">
        <h3 className="section-title">Tasks</h3>
      </div>

      <div className="task-table-container">
        {/* TABLE HEADER */}
        <div className="task-table-header">
            <div className="th-cell name-col">Name</div>
            <div className="th-cell assignee-col">Assignee</div>
            <div className="th-cell date-col">Due date</div>
            <div className="th-cell priority-col">Priority</div>
            <div className="th-cell status-col">Status</div>
            <div className="th-cell comments-col">Comments</div>
            <div className="th-cell actions-col"></div> 
        </div>

        {/* TASK ROWS */}
        <div className="task-table-body">
            {tasks.length === 0 ? (
            <div className="no-tasks-row" style={{padding: '20px', textAlign: 'center', color: 'var(--secondary-text)'}}>
                No tasks yet.
            </div>
            ) : (
            tasks.map((task) => (
                <TaskItem
                    key={task.id}
                    task={task}
                    level={0} // Top level
                    currentUser={currentUser}
                    userRole={userRole} // Pass role down to control item permissions
                    onTaskUpdated={handleTaskUpdated}
                    onTaskDeleted={handleTaskDeleted}
                    onSubtaskCreated={handleSubtaskCreated}
                />
            ))
            )}
        </div>

        {/* ADD TASK ROW (Owner Only) */}
        {canAddTask && (
            <div className="add-task-row">
                {!showTaskForm ? (
                    <button 
                        className="add-task-text-btn" 
                        onClick={() => setShowTaskForm(true)}
                    >
                        <IoIosAdd size={18}/> Add Task
                    </button>
                ) : (
                    <div className="inline-task-form">
                         <TaskForm 
                            projectId={projectId} 
                            onCreate={handleCreateTopLevelTask}
                            onCancel={() => setShowTaskForm(false)}
                        />
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
}

export default TaskList;