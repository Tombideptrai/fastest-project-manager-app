import { useState, useEffect, useRef } from 'react';
import api from '../api';
import { ACCESS_TOKEN } from '../constants';
import { FaBell } from "react-icons/fa6"; 

function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);
  const dropdownRef = useRef(null); // Ref to close dropdown when clicking outside

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/api/notifications/');
      setNotifications(res.data);
      setUnreadCount(res.data.filter(n => !n.is_read).length);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const token = localStorage.getItem(ACCESS_TOKEN);
    if (!token) return;

    const wsUrl = `ws://127.0.0.1:8000/ws/notifications/?token=${token}`;
    socketRef.current = new WebSocket(wsUrl);

    socketRef.current.onopen = () => console.log("✅ Notification Service Connected");
    
    socketRef.current.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'notification') {
        setNotifications(prev => [message.data, ...prev]);
        setUnreadCount(prev => prev + 1);
      }
    };

    // Close dropdown when clicking outside
    const handleClickOutside = (event) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
            setIsOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      if (socketRef.current) socketRef.current.close();
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleMarkAsRead = async (notiId) => {
    try {
        await api.post(`/api/notifications/${notiId}/read/`);
        setNotifications(notifications.map(n => 
            n.id === notiId ? {...n, is_read: true} : n
        ));
        setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) { console.error(err); }
  }

  return (
    <div className="notification-bell" ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)} className="icon-btn" title="Notifications">
        <FaBell size={20} /> 
        {unreadCount > 0 && (
            <span className="notification-badge">
                {unreadCount > 9 ? '9+' : unreadCount}
            </span>
        )}
      </button>
      
      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h4>Notifications</h4>
            {unreadCount > 0 && <span>{unreadCount} new</span>}
          </div>
          <ul className="notification-list">
            {notifications.length === 0 ? (
              <li className="notification-item-empty">No notifications.</li>
            ) : (
              notifications.map((noti) => (
                <li 
                    key={noti.id} 
                    // FIX: Rely on CSS class 'unread' instead of inline style
                    className={`notification-item ${!noti.is_read ? 'unread' : ''}`} 
                    onClick={() => !noti.is_read && handleMarkAsRead(noti.id)}
                >
                  <p className="notification-text">
                    <strong>{noti.title}</strong><br/>
                    {noti.message}
                  </p>
                  <span className="notification-time">
                    {new Date(noti.created_at).toLocaleString()}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;