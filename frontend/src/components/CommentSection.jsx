import { useState } from 'react';
import api from '../api';

function CommentSection({ task, onCommentAdded }) {
  const [newComment, setNewComment] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newComment.trim() === '') return;

    try {
      const res = await api.post(
        `/api/project/${task.project}/tasks/${task.id}/comments/`, 
        { text: newComment }
      );
      
      onCommentAdded(res.data);
      setNewComment('');
    } catch (err) {
      console.error("Error posting comment:", err);
      alert("Error: Could not post comment.");
    }
  };

  return (
    <div className="comment-section">
      <h5 className="comment-header">Comments</h5>
      <div className="comment-list">
        {task.comments.length === 0 ? (
          <p className="no-comments">No comments yet.</p>
        ) : (
          task.comments.map(comment => (
            <div key={comment.id} className="comment">
              <strong className="comment-author">{comment.author.username}</strong>
              <span className="comment-date">
                {new Date(comment.created_at).toLocaleString()}
              </span>
              <p className="comment-text">{comment.text}</p>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSubmit} className="comment-form">
        <input
          type="text"
          className="comment-input"
          placeholder="Write a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button type="submit" className="comment-submit-btn">Post</button>
      </form>
    </div>
  );
}

export default CommentSection;