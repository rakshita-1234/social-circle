import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, Plus, Search, MapPin, Globe, Lock, Clock, Video, 
  ArrowLeft, MessageSquare, Image as ImageIcon, Check, Share2, 
  UserPlus, HelpCircle, AlertCircle, Eye, LogIn
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EventChat {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

interface Event {
  id: string;
  title: string;
  description: string;
  bannerUrl: string;
  privacy: 'public' | 'private';
  date: string;
  time: string;
  location: string;
  meetingLink?: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  going: string[];
  interested: string[];
  notGoing: string[];
  invites: string[];
  gallery: string[];
  chat: EventChat[];
  createdAt: string;
}

export const EventsView: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'going' | 'hosting'>('all');
  const [subTab, setSubTab] = useState<'details' | 'chat' | 'gallery'>('details');

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrivacy, setNewPrivacy] = useState<'public' | 'private'>('public');
  const [newBanner, setNewBanner] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newMeetingLink, setNewMeetingLink] = useState('');

  // Actions
  const [chatInput, setChatInput] = useState('');
  const [inviteId, setInviteId] = useState('');
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchEvents();
  }, [searchQuery]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEvents = async (syncSelected = true) => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/events?search=${encodeURIComponent(searchQuery)}`);
      setEvents(res.data.events || []);

      if (syncSelected) {
        setSelectedEvent((prev) => {
          if (!prev) return null;
          return (res.data.events || []).find((e: Event) => e.id === prev.id) || prev;
        });
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate || !newTime || !newLocation) {
      showToast('All fields marked as * are required', 'error');
      return;
    }

    try {
      const res = await axios.post('/api/events', {
        title: newTitle,
        description: newDesc,
        privacy: newPrivacy,
        bannerUrl: newBanner,
        date: newDate,
        time: newTime,
        location: newLocation,
        meetingLink: newMeetingLink
      });
      showToast('Event created successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchEvents();
      if (res.data.event) {
        setSelectedEvent(res.data.event);
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to establish event', 'error');
    }
  };

  const resetForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewPrivacy('public');
    setNewBanner('');
    setNewDate('');
    setNewTime('');
    setNewLocation('');
    setNewMeetingLink('');
  };

  const handleRsvpChange = async (eventId: string, rsvpType: 'going' | 'interested' | 'notGoing' | 'none') => {
    try {
      await axios.post(`/api/events/${eventId}/rsvp`, { rsvp: rsvpType });
      showToast(`RSVP status updated to: ${rsvpType}`);
      fetchEvents();
    } catch (err) {
      console.error('Failed to register RSVP:', err);
    }
  };

  const handleSendChatMessage = async () => {
    if (!selectedEvent || !chatInput.trim()) return;
    try {
      await axios.post(`/api/events/${selectedEvent.id}/chat`, { content: chatInput });
      setChatInput('');
      fetchEvents();
    } catch (err) {
      console.error('Failed to post discussion message:', err);
    }
  };

  const handleGalleryUpload = () => {
    if (!selectedEvent) return;
    const url = prompt('Enter photo URL or base64 data to post in event gallery:');
    if (!url) return;

    axios.post(`/api/events/${selectedEvent.id}/gallery`, { imageUrl: url })
      .then(() => {
        showToast('Photo uploaded to Event Gallery!');
        fetchEvents();
      })
      .catch((err) => {
        console.error('Upload failed:', err);
      });
  };

  const handleInviteToEvent = async () => {
    if (!selectedEvent || !inviteId.trim()) return;
    try {
      await axios.post(`/api/events/${selectedEvent.id}/invite`, { userId: inviteId });
      showToast('Invite sent!');
      setInviteId('');
      fetchEvents();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to submit invitation', 'error');
    }
  };

  const generateShareLink = (event: Event) => {
    const shareUrl = `${window.location.origin}/events/${event.id}`;
    navigator.clipboard.writeText(shareUrl);
    showToast('Event invite link copied!');
  };

  const filteredEvents = events.filter(e => {
    if (activeTab === 'going') {
      return e.going?.includes(user?.id || '');
    }
    if (activeTab === 'hosting') {
      return e.hostId === user?.id;
    }
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-6 min-h-[600px] relative">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 ${
              toast.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                : 'bg-rose-50 text-rose-800 border-rose-100'
            }`}
          >
            <AlertCircle className="h-4 w-4" />
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {!selectedEvent ? (
        <div>
          {/* Main List Dashboard */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
                <Calendar className="h-6 w-6 text-emerald-500" />
                Events & Meetups
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Explore physical gatherings, workshops, or online meetings</p>
            </div>
            
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              Plan Event
            </button>
          </div>

          {/* Search & Tabs */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center justify-between border-b border-slate-100 pb-4 mb-6">
            <div className="flex bg-slate-100 p-1 rounded-xl shrink-0">
              {['all', 'going', 'hosting'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-bold transition capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab === 'all' ? 'All Events' : tab}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search title or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 pl-9 pr-4 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {/* Event Listings */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50 animate-pulse space-y-3 p-4">
                  <div className="h-32 bg-slate-200 rounded-xl w-full" />
                  <div className="h-4 bg-slate-200 rounded w-2/3" />
                  <div className="h-3 bg-slate-200 rounded w-full" />
                </div>
              ))}
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500">No events found</p>
              <p className="text-xs text-slate-400 mt-1">Plan a new gathering and invite friends!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => {
                const rsvp = event.going?.includes(user?.id || '') 
                  ? 'going' 
                  : event.interested?.includes(user?.id || '') 
                    ? 'interested' 
                    : event.notGoing?.includes(user?.id || '') 
                      ? 'notGoing' 
                      : 'none';
                
                return (
                  <div 
                    key={event.id} 
                    className="border border-slate-100 rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300 flex flex-col bg-slate-50/30"
                  >
                    {/* Cover image */}
                    <div className="h-32 w-full bg-slate-200 relative">
                      <img src={event.bannerUrl} alt="" className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full text-[9px] font-bold text-slate-700 flex items-center gap-1">
                        {event.privacy === 'public' ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {event.privacy.toUpperCase()}
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Date and Time */}
                        <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-extrabold uppercase tracking-wider">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{event.date} at {event.time}</span>
                        </div>

                        <h4 
                          onClick={() => setSelectedEvent(event)}
                          className="font-extrabold text-sm text-slate-800 hover:text-emerald-600 transition cursor-pointer mt-1.5 line-clamp-1"
                        >
                          {event.title}
                        </h4>

                        {/* Location */}
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1 font-semibold">
                          <MapPin className="h-3.5 w-3.5 text-slate-300" />
                          <span className="truncate">{event.location}</span>
                        </div>

                        <p className="text-xs text-slate-500 mt-3 line-clamp-2 leading-relaxed">
                          {event.description || 'No description shared.'}
                        </p>
                      </div>

                      <div className="border-t border-slate-100/80 pt-3 mt-4 flex items-center justify-between">
                        <div className="flex gap-1">
                          <button
                            onClick={() => generateShareLink(event)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition"
                            title="Share link"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <select
                            value={rsvp}
                            onChange={(e) => handleRsvpChange(event.id, e.target.value as any)}
                            className="text-[10px] font-bold bg-white border border-slate-200 rounded-lg p-1 text-slate-700 focus:outline-none"
                          >
                            <option value="none">Set RSVP</option>
                            <option value="going">Going</option>
                            <option value="interested">Interested</option>
                            <option value="notGoing">Not Going</option>
                          </select>
                          
                          <button
                            onClick={() => setSelectedEvent(event)}
                            className="text-[11px] font-bold text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-lg transition cursor-pointer shadow"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ================= EVENT DETAIL PAGE ================= */
        <div>
          {/* Back Trigger */}
          <button
            onClick={() => {
              setSelectedEvent(null);
              fetchEvents(false);
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 mb-4 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </button>

          {/* Banner cover */}
          <div className="h-48 sm:h-60 w-full rounded-2xl overflow-hidden relative bg-slate-200 border border-slate-100 shadow-sm">
            <img src={selectedEvent.bannerUrl} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

            <div className="absolute bottom-4 left-4 right-4 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase bg-emerald-500 text-white px-2.5 py-0.5 rounded-full tracking-wider shadow-sm">
                  {selectedEvent.date} @ {selectedEvent.time}
                </span>
                <h3 className="text-lg sm:text-2xl font-extrabold tracking-tight mt-2">{selectedEvent.title}</h3>
                <p className="text-xs text-slate-200 flex items-center gap-1 mt-1 font-semibold">
                  <MapPin className="h-4 w-4 text-emerald-400" />
                  {selectedEvent.location}
                </p>
              </div>

              <div className="flex gap-2 self-start sm:self-auto">
                <button
                  onClick={() => generateShareLink(selectedEvent)}
                  className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition text-white cursor-pointer"
                  title="Share event link"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                
                <select
                  value={
                    selectedEvent.going?.includes(user?.id || '') 
                      ? 'going' 
                      : selectedEvent.interested?.includes(user?.id || '') 
                        ? 'interested' 
                        : selectedEvent.notGoing?.includes(user?.id || '') 
                          ? 'notGoing' 
                          : 'none'
                  }
                  onChange={(e) => handleRsvpChange(selectedEvent.id, e.target.value as any)}
                  className="text-xs font-bold bg-white/20 hover:bg-white/30 text-white border border-white/10 rounded-xl p-2 focus:outline-none backdrop-blur-sm"
                >
                  <option className="text-slate-800" value="none">Set RSVP</option>
                  <option className="text-slate-800" value="going">Going</option>
                  <option className="text-slate-800" value="interested">Interested</option>
                  <option className="text-slate-800" value="notGoing">Not Going</option>
                </select>
              </div>
            </div>
          </div>

          {/* Grid Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            
            {/* Sidebar Column */}
            <div className="space-y-6">
              
              {/* Event Metadata Card */}
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 space-y-4">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Date & Location</h4>
                  <div className="mt-2 text-xs text-slate-600 font-bold space-y-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-emerald-500" />
                      <span>{selectedEvent.date} at {selectedEvent.time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-500" />
                      <span>{selectedEvent.location}</span>
                    </div>
                  </div>
                </div>

                {selectedEvent.meetingLink && (
                  <div className="pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-2">Online Meeting Link</h4>
                    <a 
                      href={selectedEvent.meetingLink} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="inline-flex items-center gap-1.5 text-xs text-emerald-600 hover:text-emerald-700 font-extrabold bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl transition w-full"
                    >
                      <Video className="h-4 w-4" />
                      Join Video Meeting
                    </a>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Organized By</h4>
                  <div className="flex items-center gap-2.5 mt-2.5">
                    <img src={selectedEvent.hostAvatar} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                    <div>
                      <p className="text-xs font-bold text-slate-700">{selectedEvent.hostName}</p>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Host ID: {selectedEvent.hostId}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance counters */}
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 space-y-3.5">
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Attendees</h4>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white border border-slate-100 p-2 rounded-xl shadow-sm">
                    <span className="block text-sm font-extrabold text-slate-800">{selectedEvent.going?.length || 0}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Going</span>
                  </div>
                  <div className="bg-white border border-slate-100 p-2 rounded-xl shadow-sm">
                    <span className="block text-sm font-extrabold text-slate-800">{selectedEvent.interested?.length || 0}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Interested</span>
                  </div>
                  <div className="bg-white border border-slate-100 p-2 rounded-xl shadow-sm">
                    <span className="block text-sm font-extrabold text-slate-800">{selectedEvent.notGoing?.length || 0}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Declined</span>
                  </div>
                </div>

                {/* Host controls to invite users */}
                {selectedEvent.hostId === user?.id && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Invite Friends (User ID)</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Paste user ID here..."
                        value={inviteId}
                        onChange={(e) => setInviteId(e.target.value)}
                        className="bg-white border border-slate-200 rounded-xl py-1.5 px-3 text-xs text-slate-700 focus:outline-none w-full"
                      />
                      <button 
                        onClick={handleInviteToEvent}
                        className="bg-slate-900 text-white rounded-xl text-xs font-bold px-3 py-1 hover:bg-slate-800 cursor-pointer"
                      >
                        Invite
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Core Tabs & Boards */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Tab selector */}
              <div className="flex border-b border-slate-100 gap-4">
                <button
                  onClick={() => setSubTab('details')}
                  className={`pb-2.5 text-xs font-bold transition-all relative ${
                    subTab === 'details' ? 'text-emerald-600 font-extrabold border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Event Information
                </button>
                <button
                  onClick={() => setSubTab('chat')}
                  className={`pb-2.5 text-xs font-bold transition-all relative ${
                    subTab === 'chat' ? 'text-emerald-600 font-extrabold border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Attendees Chat Forum
                </button>
                <button
                  onClick={() => setSubTab('gallery')}
                  className={`pb-2.5 text-xs font-bold transition-all relative ${
                    subTab === 'gallery' ? 'text-emerald-600 font-extrabold border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Event Gallery ({selectedEvent.gallery?.length || 0})
                </button>
              </div>

              {/* Render Selected SubTab */}
              {subTab === 'details' && (
                <div className="border border-slate-100 rounded-2xl p-5 bg-white shadow-sm space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Description</h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {selectedEvent.description || 'No detailed description specified for this meetup event.'}
                  </p>
                </div>
              )}

              {subTab === 'chat' && (
                <div className="border border-slate-100 rounded-2xl p-4 bg-white shadow-sm space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Discussion Board</h4>
                  
                  {/* Messages */}
                  <div className="space-y-3 max-h-[300px] overflow-y-auto bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {selectedEvent.chat && selectedEvent.chat.length > 0 ? (
                      selectedEvent.chat.map((msg) => (
                        <div key={msg.id} className="flex gap-2 items-start text-xs">
                          <img src={msg.userAvatar} alt="" className="w-6 h-6 rounded-full object-cover mt-0.5 shrink-0" />
                          <div>
                            <span className="font-extrabold text-slate-700">{msg.username}</span>
                            <p className="bg-white border border-slate-100 p-2 rounded-xl text-[11px] text-slate-600 font-medium leading-relaxed mt-0.5 shadow-sm">
                              {msg.content}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-[11px] text-slate-400 text-center py-6 font-medium">No messages yet. Say hi in the attendee discussion forum!</p>
                    )}
                  </div>

                  {/* Input box */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Discuss meetup, logistics or topics..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendChatMessage();
                      }}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500/25"
                    />
                    <button
                      onClick={handleSendChatMessage}
                      className="bg-emerald-500 text-white rounded-xl text-xs font-bold px-4 py-2 hover:bg-emerald-600 cursor-pointer shadow"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}

              {subTab === 'gallery' && (
                <div className="border border-slate-100 rounded-2xl p-4 bg-white shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Photo Gallery</h4>
                    
                    {selectedEvent.going?.includes(user?.id || '') && (
                      <button
                        onClick={handleGalleryUpload}
                        className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <ImageIcon className="h-4 w-4" />
                        Add Photo
                      </button>
                    )}
                  </div>

                  {selectedEvent.gallery && selectedEvent.gallery.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {selectedEvent.gallery.map((url, idx) => (
                        <div key={idx} className="aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-150">
                          <img src={url} alt="" className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs font-medium border border-dashed border-slate-200 rounded-xl bg-slate-50/20">
                      No photos uploaded yet. RSVPs can contribute photos to show off the gathering!
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* CREATE EVENT MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-sm tracking-tight flex items-center gap-1.5">
                  <Calendar className="h-5 w-5 text-emerald-500" />
                  Plan & Establish Meetup Event
                </h3>
                <button 
                  aria-label="Close create event modal"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 hover:bg-slate-200 rounded-lg transition text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateEvent} className="p-5 space-y-4 overflow-y-auto max-h-[450px]">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Event Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Creative Jam Session, Board Game Night"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Description</label>
                  <textarea
                    placeholder="What is the plan? Where to meet? What to bring?..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Date *</label>
                    <input
                      type="date"
                      required
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Time *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 7:00 PM, 14:30"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Location *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Golden Gate Park, Online"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Online Meeting Link (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. https://meet.google.com/abc"
                      value={newMeetingLink}
                      onChange={(e) => setNewMeetingLink(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Privacy</label>
                    <select
                      value={newPrivacy}
                      onChange={(e) => setNewPrivacy(e.target.value as 'public' | 'private')}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none"
                    >
                      <option value="public">Public Event</option>
                      <option value="private">Private (Invite Only)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Banner Image URL</label>
                    <input
                      type="text"
                      placeholder="https://example.com/banner.jpg"
                      value={newBanner}
                      onChange={(e) => setNewBanner(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-50 px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition cursor-pointer shadow-sm shadow-emerald-500/15"
                  >
                    Publish Meetup
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

interface XProps {
  className?: string;
}

const X: React.FC<XProps> = ({ className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    fill="none" 
    viewBox="0 0 24 24" 
    strokeWidth={2.5} 
    stroke="currentColor" 
    className={className}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
