import { useState, useEffect, useRef } from 'react';
import api from '../api';
import { ACCESS_TOKEN } from '../constants';
import '../styles/Channels.css';
import ChannelForm from '../components/ChannelForm';
// Added IoMdPersonAdd
import { IoMdSend, IoMdAdd, IoMdTrash, IoMdCreate, IoMdPeople, IoMdPersonAdd, IoMdClose } from "react-icons/io";
import { FaHashtag, FaUserCircle } from "react-icons/fa";

function Channels() {
    // UI States
    const [view, setView] = useState('idle'); 
    const [showMembers, setShowMembers] = useState(false);
    
    // NEW: State for adding member
    const [isAddingMember, setIsAddingMember] = useState(false);
    const [newMemberUsername, setNewMemberUsername] = useState("");

    // Data States
    const [channels, setChannels] = useState([]);
    const [activeChannel, setActiveChannel] = useState(null);
    const [messages, setMessages] = useState([]);
    const [members, setMembers] = useState([]); 
    
    // Inputs
    const [messageInput, setMessageInput] = useState("");
    
    // Refs
    const socketRef = useRef(null);
    const messagesEndRef = useRef(null);
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        fetchCurrentUser();
        fetchChannels();
    }, []);

    useEffect(() => {
        if (activeChannel) {
            const token = localStorage.getItem(ACCESS_TOKEN);
            if (socketRef.current) socketRef.current.close();

            const wsUrl = `ws://127.0.0.1:8000/ws/chat/${activeChannel.id}/?token=${token}`;
            socketRef.current = new WebSocket(wsUrl);

            socketRef.current.onopen = () => {
                fetchHistory(activeChannel.id);
                fetchMembers(activeChannel.id); 
            };

            socketRef.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'chat_message' || data.message) {
                    setMessages((prev) => [...prev, data]);
                }
            };

            return () => {
                if (socketRef.current) socketRef.current.close();
            };
        }
    }, [activeChannel]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // --- API ACTIONS ---
    const fetchCurrentUser = async () => { try { const res = await api.get('/api/me/'); setCurrentUser(res.data); } catch (err) { console.error(err); } };
    const fetchChannels = async () => { try { const res = await api.get('/chat/channels/'); setChannels(res.data); } catch (err) { console.error(err); } };
    const fetchHistory = async (channelId) => { try { const res = await api.get(`/chat/messages/?channel_id=${channelId}`); setMessages(res.data); } catch (err) { console.error(err); } };
    
    const fetchMembers = async (channelId) => {
        try {
            // Note: Ensure your serializer includes 'members' or you have a specific endpoint
            const res = await api.get(`/chat/channels/${channelId}/`);
            if (res.data.members) setMembers(res.data.members);
        } catch (err) { console.error(err); setMembers([]); }
    };

    // NEW: Handler to add member
    const handleAddMember = async (e) => {
        e.preventDefault();
        if (!newMemberUsername.trim()) return;

        try {
            const res = await api.post(`/api/channels/${activeChannel.id}/members/`, {
                username: newMemberUsername.trim()
            });
            // Add new member to local list immediately
            setMembers([...members, res.data]);
            setNewMemberUsername("");
            setIsAddingMember(false);
            alert(`${res.data.username} added to channel!`);
        } catch (err) {
            console.error(err);
            alert("Failed to add member. Check if username exists.");
        }
    };

    // ... [handleCreateChannel, handleUpdateChannel, handleDeleteChannel, sendMessage helpers remain unchanged] ...
    const handleCreateChannel = async (formData) => {
        try {
            const res = await api.post('/chat/channels/', formData);
            setChannels([...channels, res.data]);
            setActiveChannel(res.data);
            setView('chat');
        } catch (err) { alert("Failed to create channel."); }
    };

    const handleUpdateChannel = async (formData) => {
        try {
            const res = await api.put(`/chat/channels/${activeChannel.id}/`, formData);
            setChannels(channels.map(c => c.id === activeChannel.id ? res.data : c));
            setActiveChannel(res.data);
            setView('chat');
        } catch (err) { alert("Failed to update channel"); }
    };

    const handleDeleteChannel = async (id) => {
        if (!window.confirm("Delete this channel?")) return;
        try {
            await api.delete(`/chat/channels/${id}/`);
            setChannels(channels.filter(c => c.id !== id));
            if (activeChannel?.id === id) {
                setActiveChannel(null);
                setView('idle');
            }
        } catch (err) { alert("Failed to delete channel"); }
    };

    const sendMessage = (e) => {
        e.preventDefault();
        if (messageInput.trim() && socketRef.current) {
            socketRef.current.send(JSON.stringify({ message: messageInput }));
            setMessageInput("");
        }
    };

    const startCreating = () => { setView('create'); setActiveChannel(null); };
    const startEditing = () => { if (!activeChannel) return; setView('edit'); };
    const selectChannel = (channel) => { setActiveChannel(channel); setView('chat'); setShowMembers(false); };
    const isAuthor = (channel) => currentUser && channel.author && currentUser.username === channel.author.username;


    return (
        <div className="channels-page-container">
            {/* 1. LEFT SIDEBAR */}
            <div className="channels-sidebar-list">
                <div className="channels-header">
                    <h2>Channels</h2>
                    <button onClick={startCreating} className="icon-btn add-btn"><IoMdAdd size={20}/></button>
                </div>
                <div className="channel-scroll-list">
                    {channels.map(channel => (
                        <div key={channel.id} onClick={() => selectChannel(channel)} className={`channel-item ${activeChannel?.id === channel.id ? 'active' : ''}`}>
                            <FaHashtag className="hash-icon" />
                            <div className="channel-item-info">
                                <span className="channel-name">{channel.name}</span>
                                {channel.project_title && (
                                    <span style={{fontSize: '0.7rem', color: 'var(--button-color)', fontWeight: 600}}>
                                        {channel.project_title}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* 2. MIDDLE CONTENT */}
            <div className="channels-content-area">
                {view === 'idle' && (
                    <div className="empty-chat-state">
                        <FaHashtag size={50} color="var(--border-color)" />
                        <h3>Select a channel to start chatting</h3>
                        <button onClick={startCreating} className="submit-btn">Create Channel</button>
                    </div>
                )}

                {(view === 'create' || view === 'edit') && (
                    <div className="channel-form-container">
                        <ChannelForm 
                            initialData={view === 'edit' ? activeChannel : {}}
                            onSubmit={view === 'create' ? handleCreateChannel : handleUpdateChannel}
                            onCancel={() => setView(activeChannel ? 'chat' : 'idle')}
                        />
                    </div>
                )}

                {view === 'chat' && activeChannel && (
                    <div className="chat-room">
                        <div className="chat-room-header">
                            <div>
                                <h3 style={{display:'flex', alignItems:'center', gap:'8px'}}>
                                    # {activeChannel.name}
                                    {activeChannel.project_title && (
                                        <span className="tag" style={{fontSize:'0.65rem', background:'var(--tag-waiting)', color:'var(--tag-text-waiting)'}}>
                                            {activeChannel.project_title}
                                        </span>
                                    )}
                                </h3>
                                <span className="channel-desc-full">{activeChannel.description}</span>
                            </div>
                            
                            <div className="header-actions">
                                <button onClick={() => setShowMembers(!showMembers)} className={`icon-btn ${showMembers ? 'active-icon' : ''}`}>
                                    <IoMdPeople />
                                </button>
                                {isAuthor(activeChannel) && (
                                    <>
                                        <button onClick={startEditing} className="icon-btn edit-btn"><IoMdCreate /></button>
                                        <button onClick={() => handleDeleteChannel(activeChannel.id)} className="icon-btn delete-btn"><IoMdTrash /></button>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="chat-main-wrapper">
                            <div className="chat-messages">
                                {messages.map((msg, index) => {
                                    const isMe = currentUser && msg.sender.username === currentUser.username;
                                    return (
                                        <div key={index} className={`message-row ${isMe ? 'mine' : 'theirs'}`}>
                                            <div className="message-bubble">
                                                {!isMe && <div className="message-author">{msg.sender.username}</div>}
                                                <div className="message-text">{msg.content || msg.message}</div>
                                                <div className="message-time">
                                                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* 3. RIGHT SIDEBAR: MEMBERS */}
                            {showMembers && (
                                <div className="members-sidebar">
                                    <div className="members-header">
                                        <span>Members ({members.length})</span>
                                        {/* Toggle Add Member Form */}
                                        <button 
                                            onClick={() => setIsAddingMember(!isAddingMember)}
                                            className="icon-btn-small"
                                            title="Add Member"
                                            style={{cursor:'pointer', background:'none', border:'none', color:'inherit'}}
                                        >
                                            {isAddingMember ? <IoMdClose /> : <IoMdPersonAdd size={16}/>}
                                        </button>
                                    </div>

                                    {/* Inline Add Member Form */}
                                    {isAddingMember && (
                                        <form onSubmit={handleAddMember} className="add-member-form">
                                            <input 
                                                autoFocus
                                                type="text" 
                                                placeholder="Username..."
                                                value={newMemberUsername}
                                                onChange={(e) => setNewMemberUsername(e.target.value)}
                                                className="mini-input"
                                            />
                                            <button type="submit" className="mini-submit-btn"><IoMdAdd /></button>
                                        </form>
                                    )}

                                    <ul className="members-list">
                                        {members.length > 0 ? members.map(member => (
                                            <li key={member.id} className="member-item">
                                                <FaUserCircle className="member-avatar"/>
                                                <span>{member.username}</span>
                                            </li>
                                        )) : (
                                            <li className="member-item" style={{fontStyle:'italic', color:'#888', justifyContent:'center'}}>
                                                No members
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            )}
                        </div>

                        <form onSubmit={sendMessage} className="chat-input-bar">
                            <input value={messageInput} onChange={(e) => setMessageInput(e.target.value)} placeholder={`Message #${activeChannel.name}`}/>
                            <button type="submit" disabled={!messageInput.trim()}><IoMdSend size={20} /></button>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Channels;