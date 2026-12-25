import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { 
  Phone, Video, Trash2, Calendar, Clock, PhoneCall, PhoneMissed, 
  PhoneForwarded, PhoneIncoming, AlertCircle, Ban, Trash, Users, 
  Plus, Play, RefreshCw, Activity, Check, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CallHistory } from '../types';

interface CallHistoryViewProps {
  onNavigateToProfile: (userId: string) => void;
}

interface ActiveSession {
  id: string;
  type: 'video' | 'voice';
  isGroup: boolean;
  hostId: string;
  participants: string[];
  createdAt: string;
}

export const CallHistoryView: React.FC<CallHistoryViewProps> = ({ onNavigateToProfile }) => {
  const { user } = useAuth();
  const { startCall, startGroupCall, joinGroupCall } = useCall();
  
  const [calls, setCalls] = useState<CallHistory[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [error, setError] = useState('');
  
  // Create group call states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomType, setRoomType] = useState<'video' | 'voice'>('video');

  // Selected call log details modal state
  const [selectedCall, setSelectedCall] = useState<CallHistory | null>(null);

  // Fetch call logs & active sessions
  const fetchCallLogs = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/calls/history');
      setCalls(res.data.calls);
      setError('');
    } catch (err) {
      console.error('Failed to load call history:', err);
      setError('Could not retrieve call logs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveSessions = async () => {
    try {
      setLoadingSessions(true);
      const res = await axios.get('/api/calls/sessions');
      setActiveSessions(res.data.sessions || []);
    } catch (err) {
      console.error('Failed to load active call sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    fetchCallLogs();
    fetchActiveSessions();
    // Poll active call sessions every 8 seconds to keep room listing perfectly live
    const interval = setInterval(fetchActiveSessions, 8000);
    return () => clearInterval(interval);
  }, []);

  // Format Duration
  const formatDurationText = (seconds: number, status: string) => {
    if (status === 'missed' || status === 'no-answer') return 'No answer';
    if (status === 'rejected') return 'Declined';
    if (seconds === 0) return '0s';
    
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  // Delete single record
  const handleDeleteRecord = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axios.delete(`/api/calls/history/${id}`);
      setCalls(prev => prev.filter(c => c.id !== id));
      if (selectedCall?.id === id) setSelectedCall(null);
    } catch (err) {
      console.error('Delete call record failed:', err);
    }
  };

  // Clear entire history
  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear your entire calling history?')) return;
    try {
      await axios.delete('/api/calls/clear');
      setCalls([]);
      setSelectedCall(null);
    } catch (err) {
      console.error('Clear call history failed:', err);
    }
  };

  const handleCreateGroupRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    
    const sanitizedRoomName = roomName.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    setShowCreateModal(false);
    setRoomName('');
    
    // Start group call session
    await startGroupCall(sanitizedRoomName, roomType);
  };

  const handleJoinCallSession = async (sessId: string) => {
    await joinGroupCall(sessId);
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      
      {/* 1. TOP PREMIUM CONTROL CARDS (Bento Grid Style) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Card A: Create Group Call Room */}
        <div className="rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-slate-100 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-start gap-4">
            <div className="h-11 w-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
              <Users className="h-5.5 w-5.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Group Video & Voice Rooms</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Start an open group conversation room. Anyone can join, share screens, raise hands, and react with floating emojis!
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-600/15 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Room</span>
          </button>
        </div>

        {/* Card B: Join Active Rooms */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Running Rooms</h3>
            </div>
            <button 
              onClick={fetchActiveSessions} 
              disabled={loadingSessions}
              className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 disabled:opacity-50 transition"
              title="Refresh Rooms"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingSessions ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex-1 max-h-36 overflow-y-auto space-y-2 pr-1">
            {activeSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-4 text-center">
                <p className="text-[11px] font-bold text-slate-400">No active rooms found</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Start one above to get the grid going!</p>
              </div>
            ) : (
              activeSessions.map((sess, sIdx) => (
                <div key={`${sess.id}-${sIdx}`} className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-700 truncate">Room: {sess.id}</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 font-medium">
                      <span className="capitalize">{sess.type} call</span>
                      <span>•</span>
                      <span>{sess.participants.length} connected</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleJoinCallSession(sess.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold transition cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-white" />
                    <span>Join Room</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* 2. MAIN CALL LOGS SECTION */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-5 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Call History Logs</h2>
            <p className="text-xs text-slate-400">Review your past peer connection sessions</p>
          </div>
          {calls.length > 0 && (
            <button
              onClick={handleClearAll}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer"
            >
              <Trash className="h-4 w-4" />
              <span>Clear Logs</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl text-xs font-medium flex items-center gap-2 mb-4">
            <AlertCircle className="h-4.5 w-4.5" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-slate-200 border-t-emerald-600 animate-spin" />
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Loading History...</span>
          </div>
        ) : calls.length === 0 ? (
          <div className="text-center py-20">
            <div className="h-14 w-14 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100 mx-auto mb-4">
              <PhoneCall className="h-6 w-6 text-slate-400" />
            </div>
            <h3 className="text-sm font-bold text-slate-700">No Calls Logged</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              Your audio and video calling history is currently empty. Connect with followers to start live calls!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Logs List Container */}
            <div className="lg:col-span-2 flex flex-col divide-y divide-slate-100">
              <AnimatePresence initial={false}>
                {calls.map((call, cIdx) => {
                  const isOutgoing = call.callerId === user.id;
                  const contact = isOutgoing ? call.receiver : call.caller;
                  
                  let statusColor = 'text-emerald-500';
                  let IconComponent = PhoneIncoming;
                  let statusLabel = 'Incoming';

                  if (isOutgoing) {
                    IconComponent = PhoneForwarded;
                    statusLabel = 'Outgoing';
                    statusColor = 'text-blue-500';
                    if (call.status === 'no-answer') {
                      statusLabel = 'Unanswered';
                      statusColor = 'text-slate-400';
                    } else if (call.status === 'rejected') {
                      statusLabel = 'Declined';
                      statusColor = 'text-rose-400';
                    }
                  } else {
                    if (call.status === 'missed') {
                      IconComponent = PhoneMissed;
                      statusLabel = 'Missed';
                      statusColor = 'text-rose-500';
                    } else if (call.status === 'rejected') {
                      IconComponent = Ban;
                      statusLabel = 'Declined';
                      statusColor = 'text-rose-400';
                    }
                  }

                  const isSelected = selectedCall?.id === call.id;

                  return (
                    <motion.div
                      key={`${call.id}-${cIdx}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      onClick={() => setSelectedCall(call)}
                      className={`py-4 px-3 rounded-2xl flex items-center justify-between gap-4 cursor-pointer transition-all duration-200 ${
                        isSelected ? 'bg-slate-50 border border-slate-100' : 'hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={contact?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                          alt={contact?.name}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 rounded-full object-cover border border-slate-100 cursor-pointer hover:opacity-90 shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (contact) onNavigateToProfile(contact.id);
                          }}
                        />
                        
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span 
                              className="text-xs font-bold text-slate-800 truncate"
                            >
                              {contact?.name}
                            </span>
                            <span className="text-[10px] text-slate-400 hidden sm:inline">@{contact?.username}</span>
                          </div>

                          {/* Call details status row */}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[11px] text-slate-400 font-medium">
                            <span className={`flex items-center gap-1 font-bold ${statusColor}`}>
                              <IconComponent className="h-3 w-3" />
                              <span>{statusLabel}</span>
                            </span>
                            
                            <span className="h-1 w-1 rounded-full bg-slate-200" />
                            
                            <span className="flex items-center gap-1">
                              {call.type === 'video' ? <Video className="h-3 w-3 text-slate-400" /> : <Phone className="h-3 w-3 text-slate-400" />}
                              <span className="capitalize">{call.type}</span>
                            </span>

                            <span className="h-1 w-1 rounded-full bg-slate-200" />

                            <span>{formatDurationText(call.duration, call.status)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Actions side */}
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-semibold text-slate-400 hidden sm:inline mr-2">
                          {new Date(call.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>

                        {contact && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                startCall(contact.id, 'voice');
                              }}
                              className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                              title="Voice Call Back"
                            >
                              <Phone className="h-4 w-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                startCall(contact.id, 'video');
                              }}
                              className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                              title="Video Call Back"
                            >
                              <Video className="h-4 w-4" />
                            </button>
                          </div>
                        )}

                        <button
                          onClick={(e) => handleDeleteRecord(call.id, e)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                          title="Delete record"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Selected Call Details Card Panel */}
            <div className="lg:col-span-1">
              {selectedCall ? (
                <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 sticky top-20">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Detailed Call Report</h4>
                  
                  <div className="flex flex-col items-center text-center pb-4 border-b border-slate-200/50">
                    <img
                      src={(selectedCall.callerId === user.id ? selectedCall.receiver?.avatarUrl : selectedCall.caller?.avatarUrl) || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                      alt="Peer profile"
                      className="w-16 h-16 rounded-full object-cover border-2 border-slate-200 mb-2 shadow"
                    />
                    <h5 className="text-sm font-bold text-slate-800">
                      {selectedCall.callerId === user.id ? selectedCall.receiver?.name : selectedCall.caller?.name}
                    </h5>
                    <p className="text-[11px] text-slate-400">
                      @{selectedCall.callerId === user.id ? selectedCall.receiver?.username : selectedCall.caller?.username}
                    </p>
                  </div>

                  <div className="py-4 space-y-3.5 text-xs text-slate-600 border-b border-slate-200/50">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Log Entry ID</span>
                      <span className="font-mono text-slate-700 font-bold">{selectedCall.id}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Session Type</span>
                      <span className="font-bold text-slate-700 capitalize flex items-center gap-1">
                        {selectedCall.type === 'video' ? <Video className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
                        <span>{selectedCall.type} Call</span>
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Disposition</span>
                      <span className={`font-bold capitalize ${
                        selectedCall.status === 'completed' ? 'text-emerald-600' : 'text-rose-500'
                      }`}>
                        {selectedCall.status}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Connection duration</span>
                      <span className="font-bold text-slate-700 flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>{formatDurationText(selectedCall.duration, selectedCall.status)}</span>
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Date & Timestamp</span>
                      <span className="font-bold text-slate-700 flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        <span>{new Date(selectedCall.createdAt).toLocaleDateString()}</span>
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center gap-1.5 justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-100/50 px-2.5 py-1 rounded-full">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>WebRTC Verified</span>
                    </div>
                    <button
                      onClick={() => setSelectedCall(null)}
                      className="text-[11px] text-slate-400 hover:text-slate-600 transition font-bold"
                    >
                      Deselect
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-400 sticky top-6">
                  <Activity className="h-8 w-8 mx-auto mb-3 text-slate-300" />
                  <p className="text-xs font-bold">Select a Log Entry</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Click any calling history item to view high-fidelity network, duration, and disposition details
                  </p>
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* Group Room Creation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
          <div className="bg-white max-w-sm w-full rounded-3xl p-6 shadow-2xl relative border border-slate-100">
            <h3 className="text-base font-bold text-slate-800 mb-1 flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              <span>Launch Group Room</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Anyone on the platform will be able to join your call immediately from their running list.
            </p>

            <form onSubmit={handleCreateGroupRoomSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Room ID / Identifier
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. general-discussion"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-700 text-xs focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Call Media Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRoomType('video')}
                    className={`py-3.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition ${
                      roomType === 'video' 
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold' 
                        : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <Video className="h-5 w-5" />
                    <span className="text-[10px]">Video Call</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRoomType('voice')}
                    className={`py-3.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition ${
                      roomType === 'voice' 
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold' 
                        : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <Phone className="h-5 w-5" />
                    <span className="text-[10px]">Voice Call</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-600/15"
                >
                  Launch Live
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
