import React, { useEffect, useRef, useState } from 'react';
import { useCall } from '../context/CallContext';
import { useAuth } from '../context/AuthContext';
import { 
  Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Volume2, VolumeX, 
  Maximize2, Minimize2, ShieldAlert, Wifi, Clock, Hand, Sparkles, 
  MonitorUp, MonitorOff, RotateCw, Smile, Users, ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const CallOverlay: React.FC = () => {
  const { user } = useAuth();
  const {
    callState,
    callType,
    callerInfo,
    receiverInfo,
    localStream,
    remoteStream,
    cameraEnabled,
    micEnabled,
    speakerEnabled,
    isFullScreen,
    duration,
    networkQuality,
    
    // Group call properties
    isGroupCall,
    roomId,
    groupParticipants,
    screenSharing,
    backgroundBlurred,
    raisedHand,
    emojiReactions,
    isMinimized,
    facingMode,

    // Operations
    acceptCall,
    rejectCall,
    endCall,
    leaveGroupCall,
    toggleCamera,
    toggleMic,
    toggleSpeaker,
    toggleFullScreen,
    setMinimized,
    toggleFacingMode,
    toggleBackgroundBlur,
    toggleRaiseHand,
    sendEmojiReaction,
    toggleScreenShare
  } = useCall();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [showEmojiPanel, setShowEmojiPanel] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Participant Video refs mapping
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});

  // Bind streams to video tags
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, callState, isMinimized]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, callState, isMinimized]);

  // Bind group streams dynamically
  useEffect(() => {
    if (isGroupCall && groupParticipants.length > 0) {
      groupParticipants.forEach(p => {
        const videoElement = videoRefs.current[p.id];
        if (videoElement && p.stream) {
          videoElement.srcObject = p.stream;
        }
      });
    }
  }, [groupParticipants, isGroupCall, callState, isMinimized]);

  if (callState === 'idle') return null;

  // Format Duration timer
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const activeEmojis = ['❤️', '👍', '😂', '😮', '😢', '🎉', '🔥', '👏'];

  // Render Minimized Floating view
  if (isMinimized) {
    return (
      <AnimatePresence>
        <motion.div 
          initial={{ opacity: 0, scale: 0.85, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85 }}
          className="fixed bottom-4 right-4 z-50 w-72 bg-slate-900/95 border border-slate-800 text-slate-100 rounded-3xl shadow-2xl p-4 backdrop-blur-md flex flex-col gap-3"
          id="minimized-call-bubble"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping absolute -top-0.5 -right-0.5" />
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full absolute -top-0.5 -right-0.5" />
                <Users className="h-4 w-4 text-emerald-400" />
              </div>
              <span className="text-xs font-bold font-mono tracking-wider text-slate-300">
                {isGroupCall ? 'Group call room' : `${callType?.toUpperCase()} CALL`}
              </span>
            </div>
            
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">
                {formatDuration(duration)}
              </span>
              <button 
                onClick={() => setMinimized(false)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                title="Restore call window"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 py-1 border-y border-slate-800/50">
            <img 
              src={(receiverInfo || callerInfo)?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
              alt="Call profile"
              className="w-10 h-10 rounded-full object-cover border border-slate-700"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {isGroupCall ? `Active Call (${groupParticipants.length} on)` : (receiverInfo || callerInfo)?.name}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {isGroupCall ? 'Click restore to join grid' : 'Tap to restore full panel'}
              </p>
            </div>
          </div>

          {/* Quick controls */}
          <div className="flex items-center justify-between mt-1">
            <div className="flex gap-1.5">
              <button
                onClick={toggleMic}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  micEnabled 
                    ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' 
                    : 'bg-rose-500/20 border-rose-500/40 text-rose-500'
                }`}
                title="Toggle Mic"
              >
                {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              </button>

              {callType === 'video' && (
                <button
                  onClick={toggleCamera}
                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                    cameraEnabled 
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' 
                      : 'bg-rose-500/20 border-rose-500/40 text-rose-500'
                  }`}
                  title="Toggle Camera"
                >
                  {cameraEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>
              )}
            </div>

            <button
              onClick={() => isGroupCall ? leaveGroupCall() : endCall()}
              className="px-3.5 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-500/20 flex items-center gap-1 cursor-pointer transition-transform hover:scale-103"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span>Leave</span>
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      <div className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-md transition-all duration-300 ${
        isFullScreen ? 'p-0' : 'p-4 sm:p-6'
      }`}>
        {/* Floating Flying Emoji Reactions Layer */}
        <div className="absolute inset-x-0 bottom-32 top-10 pointer-events-none z-40 overflow-hidden">
          <AnimatePresence>
            {emojiReactions.map((reaction, i) => (
              <motion.div
                key={reaction.id}
                initial={{ opacity: 0, y: 400, x: Math.random() * 200 - 100, scale: 0.5 }}
                animate={{ opacity: [0, 1, 1, 0], y: -200, x: Math.random() * 300 - 150, scale: [0.5, 1.4, 1.4, 0.8] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 3.5, ease: 'easeOut' }}
                className="absolute left-1/2 flex flex-col items-center gap-1"
              >
                <span className="text-5xl filter drop-shadow-md select-none">{reaction.emoji}</span>
                <span className="text-[10px] text-white/80 bg-black/50 px-2 py-0.5 rounded-full backdrop-blur-sm shadow font-medium">
                  {reaction.userName}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className={`w-full max-w-5xl bg-slate-900 border border-slate-800 text-slate-100 flex flex-col overflow-hidden relative shadow-2xl transition-all duration-300 ${
          isFullScreen ? 'h-full w-full max-w-none border-none rounded-none' : 'h-[85vh] rounded-3xl'
        }`}>
          
          {/* Top Panel Bar */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-30">
            {/* Header / Type / Mode */}
            <div className="flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-800/80 shadow text-xs font-bold text-slate-300 select-none">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-1" />
              {isGroupCall ? `Group Room: ${roomId?.substr(0, 8)}` : `${callType?.toUpperCase()} CHAT`}
            </div>

            {/* Quick Layout actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMinimized(true)}
                className="h-9 px-3 flex items-center gap-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-slate-800/80 text-slate-300 hover:text-white text-xs font-bold cursor-pointer transition-all hover:bg-slate-800"
                title="Minimize Call Window"
              >
                <Minimize2 className="h-4 w-4" />
                <span className="hidden sm:inline">Minimize</span>
              </button>

              <button
                onClick={() => setShowDetailsModal(true)}
                className="h-9 px-3 flex items-center gap-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-slate-800/80 text-slate-300 hover:text-white text-xs font-bold cursor-pointer transition-all hover:bg-slate-800"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">Details</span>
              </button>
            </div>
          </div>

          {/* 1. OUTGOING CALL SCREEN */}
          {callState === 'calling' && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center relative overflow-hidden">
              {/* Pulsating decorative background circles */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-56 h-56 sm:w-64 sm:h-64 bg-emerald-500/10 rounded-full animate-ping duration-1000" />
                <div className="w-72 h-72 sm:w-96 sm:h-96 bg-emerald-500/5 rounded-full animate-pulse" />
              </div>

              <div className="relative z-10 flex flex-col items-center">
                <img
                  src={receiverInfo?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                  alt={receiverInfo?.name}
                  referrerPolicy="no-referrer"
                  className="h-28 w-28 rounded-full object-cover border-4 border-slate-700/50 shadow-2xl mb-6"
                />
                <h2 className="text-2xl font-bold tracking-tight text-white mb-2">{receiverInfo?.name}</h2>
                <p className="text-slate-400 text-sm mb-8">@{receiverInfo?.username}</p>
                
                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/80 border border-slate-700 mb-16 animate-pulse">
                  {callType === 'video' ? <Video className="h-4.5 w-4.5 text-emerald-400" /> : <Phone className="h-4.5 w-4.5 text-emerald-400" />}
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                    Calling via {callType} call...
                  </span>
                </div>

                <button
                  onClick={() => endCall('no-answer')}
                  className="h-16 w-16 flex items-center justify-center rounded-full bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/20 cursor-pointer hover:scale-105 transition-transform"
                >
                  <PhoneOff className="h-7 w-7" />
                </button>
              </div>
            </div>
          )}

          {/* 2. INCOMING CALL SCREEN */}
          {callState === 'incoming' && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center relative overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-56 h-56 sm:w-64 sm:h-64 bg-teal-500/10 rounded-full animate-ping duration-1000" />
                <div className="w-72 h-72 sm:w-96 sm:h-96 bg-teal-500/5 rounded-full animate-pulse" />
              </div>

              <div className="relative z-10 flex flex-col items-center">
                <img
                  src={callerInfo?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                  alt={callerInfo?.name}
                  referrerPolicy="no-referrer"
                  className="h-28 w-28 rounded-full object-cover border-4 border-slate-700/50 shadow-2xl mb-6"
                />
                <h2 className="text-2xl font-bold tracking-tight text-white mb-2">{callerInfo?.name}</h2>
                <p className="text-slate-400 text-sm mb-8">@{callerInfo?.username}</p>
                
                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/80 border border-slate-700 mb-16 animate-bounce">
                  {callType === 'video' ? <Video className="h-4.5 w-4.5 text-teal-400" /> : <Phone className="h-4.5 w-4.5 text-teal-400" />}
                  <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
                    Incoming {callType} call...
                  </span>
                </div>

                <div className="flex items-center gap-8">
                  <button
                    onClick={rejectCall}
                    className="h-16 w-16 flex items-center justify-center rounded-full bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/20 cursor-pointer hover:scale-105 transition-transform"
                    title="Decline Call"
                  >
                    <PhoneOff className="h-7 w-7" />
                  </button>

                  <button
                    onClick={acceptCall}
                    className="h-16 w-16 flex items-center justify-center rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 cursor-pointer hover:scale-105 transition-transform"
                    title="Accept Call"
                  >
                    <Phone className="h-7 w-7" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. REJECTED RE-ROUTE */}
          {callState === 'rejected' && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-900">
              <div className="h-20 w-20 rounded-full bg-rose-500/10 flex items-center justify-center border border-rose-500/20 mb-6">
                <ShieldAlert className="h-10 w-10 text-rose-500" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Call Declined / Busy</h2>
              <p className="text-slate-400 text-sm">The user is busy or declined your call request.</p>
            </div>
          )}

          {/* 4. ONGOING CALL SCREEN */}
          {callState === 'ongoing' && (
            <div className="flex-1 flex flex-col relative bg-slate-950 overflow-hidden">
              
              {/* Main Content Area (Either Grid or 1-to-1 View) */}
              <div className="flex-1 w-full h-full relative flex items-center justify-center bg-slate-950 p-4 pt-16">
                {isGroupCall ? (
                  /* GROUP CALL PARTICIPANTS GRID */
                  <div className={`grid gap-4 w-full h-full max-w-5xl mx-auto items-center justify-center ${
                    groupParticipants.length <= 1 
                      ? 'grid-cols-1 max-w-xl' 
                      : groupParticipants.length === 2 
                      ? 'grid-cols-1 md:grid-cols-2' 
                      : 'grid-cols-2 lg:grid-cols-3'
                  }`}>
                    {groupParticipants.map((p, pIdx) => {
                      const isActiveSpeaker = p.micEnabled && Math.random() > 0.65; // Simulated active voice feedback
                      
                      return (
                        <div 
                          key={`${p.id}-${pIdx}`} 
                          className={`relative aspect-video sm:aspect-auto sm:h-full bg-slate-900 border-2 rounded-2xl overflow-hidden flex flex-col items-center justify-center group/tile transition-all duration-300 ${
                            isActiveSpeaker ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.25)] scale-[1.01]' : 'border-slate-800'
                          }`}
                        >
                          {/* Live participant video or standard avatar feedback */}
                          {callType === 'video' && p.cameraEnabled ? (
                            <video
                              ref={el => { videoRefs.current[p.id] = el; }}
                              autoPlay
                              playsInline
                              muted={p.id === user?.id} // mute self locally to avoid echo
                              className={`w-full h-full object-cover ${
                                p.id === user?.id ? 'scale-x-[-1]' : ''
                              } ${
                                p.id === user?.id && backgroundBlurred ? 'filter blur-md brightness-90' : ''
                              }`}
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-3">
                              <img
                                src={p.avatarUrl}
                                alt={p.name}
                                className={`w-20 h-20 rounded-full object-cover border-4 border-slate-800 shadow-xl ${
                                  isActiveSpeaker ? 'ring-4 ring-emerald-500 ring-offset-4 ring-offset-slate-900' : ''
                                }`}
                              />
                              <p className="text-slate-400 text-xs font-mono">
                                {p.cameraEnabled === false ? 'Video Off' : 'Connecting feed...'}
                              </p>
                            </div>
                          )}

                          {/* Top left overlay indicators (Mic slash, Raised Hand, Screen Share) */}
                          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-20">
                            {p.micEnabled === false && (
                              <div className="bg-rose-500 px-2 py-1 rounded-full text-white text-[10px] font-bold flex items-center gap-1 shadow">
                                <MicOff className="h-3 w-3" />
                                <span>Muted</span>
                              </div>
                            )}

                            {p.raisedHand && (
                              <div className="bg-amber-500 text-slate-950 px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shadow animate-bounce">
                                <Hand className="h-3 w-3 fill-slate-950" />
                                <span>Hand Raised</span>
                              </div>
                            )}

                            {p.isSharingScreen && (
                              <div className="bg-sky-500 text-white px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shadow">
                                <MonitorUp className="h-3 w-3" />
                                <span>Screen Share</span>
                              </div>
                            )}
                          </div>

                          {/* User Identification Banner */}
                          <div className="absolute bottom-3 left-3 right-3 bg-slate-950/80 backdrop-blur-md border border-slate-800/80 p-2.5 rounded-xl flex items-center justify-between z-20">
                            <span className="text-xs font-bold text-white truncate">
                              {p.name} {p.id === user?.id && '(You)'}
                            </span>
                            {isActiveSpeaker && (
                              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* 1-to-1 CALL VIEW */
                  <div className="w-full h-full relative flex items-center justify-center">
                    {callType === 'video' ? (
                      <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-center">
                        <div className="relative mb-6">
                          <div className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
                          <img
                            src={(receiverInfo || callerInfo)?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                            alt="Remote Avatar"
                            referrerPolicy="no-referrer"
                            className="h-32 w-32 rounded-full object-cover border-4 border-slate-700/50 shadow-2xl relative z-10"
                          />
                        </div>
                        <h3 className="text-xl font-bold text-white">{(receiverInfo || callerInfo)?.name}</h3>
                        <p className="text-slate-400 text-xs mt-1">Ongoing voice chat...</p>
                      </div>
                    )}

                    {/* Local Picture-in-Picture Video */}
                    {callType === 'video' && (
                      <div className="absolute bottom-4 right-4 w-28 sm:w-44 h-20 sm:h-32 rounded-xl overflow-hidden border-2 border-slate-700 shadow-2xl bg-slate-900 z-20">
                        <video
                          ref={localVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className={`w-full h-full object-cover scale-x-[-1] ${
                            backgroundBlurred ? 'filter blur-md brightness-90' : ''
                          }`}
                        />
                      </div>
                    )}

                    {/* Top Status Panel */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
                      <div className="flex items-center gap-3 bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-800 pointer-events-auto">
                        <img
                          src={(receiverInfo || callerInfo)?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                          alt="Peer Avatar"
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 rounded-full object-cover border border-slate-700"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-white">{(receiverInfo || callerInfo)?.name}</span>
                          <span className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">Connected</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-800 text-white">
                          <Clock className="h-4 w-4 text-emerald-400 animate-pulse" />
                          <span className="text-xs font-mono font-bold">{formatDuration(duration)}</span>
                        </div>

                        <div className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-800" title="Network Quality">
                          <Wifi className="h-4 w-4 text-emerald-400" />
                          <span className="text-[9px] font-bold text-slate-300 uppercase hidden sm:inline">
                            {networkQuality}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Call Controls Panel */}
              <div className="bg-slate-900 border-t border-slate-800 py-6 px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4 z-30 relative">
                
                {/* Secondary Toggles (Mic, Camera, Speaker, Front/Back Camera, Screen Share) */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    onClick={toggleMic}
                    className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${
                      micEnabled 
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' 
                        : 'bg-rose-500/20 border-rose-500/40 text-rose-500'
                    }`}
                    title={micEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
                  >
                    {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                  </button>

                  {(callType === 'video' || isGroupCall) && (
                    <>
                      <button
                        onClick={toggleCamera}
                        className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${
                          cameraEnabled 
                            ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' 
                            : 'bg-rose-500/20 border-rose-500/40 text-rose-500'
                        }`}
                        title={cameraEnabled ? 'Turn Camera Off' : 'Turn Camera On'}
                      >
                        {cameraEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                      </button>

                      {/* Front / Back camera swap */}
                      <button
                        onClick={toggleFacingMode}
                        className="h-11 w-11 flex items-center justify-center rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
                        title={`Flip Camera (Currently ${facingMode === 'user' ? 'Front' : 'Back'})`}
                      >
                        <RotateCw className="h-5 w-5" />
                      </button>

                      {/* Screen Sharing Toggle */}
                      <button
                        onClick={toggleScreenShare}
                        className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${
                          screenSharing 
                            ? 'bg-sky-500/20 border-sky-500/40 text-sky-400' 
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                        title={screenSharing ? 'Stop Screen Sharing' : 'Share Screen'}
                      >
                        {screenSharing ? <MonitorOff className="h-5 w-5" /> : <MonitorUp className="h-5 w-5" />}
                      </button>

                      {/* Background Blur Toggle */}
                      <button
                        onClick={toggleBackgroundBlur}
                        className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${
                          backgroundBlurred 
                            ? 'bg-purple-500/20 border-purple-500/40 text-purple-400' 
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                        title="Background Blur"
                      >
                        <Sparkles className="h-5 w-5" />
                      </button>
                    </>
                  )}

                  <button
                    onClick={toggleSpeaker}
                    className={`h-11 w-11 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${
                      speakerEnabled 
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' 
                        : 'bg-rose-500/20 border-rose-500/40 text-rose-500'
                    }`}
                    title={speakerEnabled ? 'Mute Audio Feed' : 'Unmute Audio Feed'}
                  >
                    {speakerEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                  </button>
                </div>

                {/* Center / Primary Actions (Hangup and Premium Reactions) */}
                <div className="flex items-center gap-3">
                  {/* Emoji Button */}
                  <div className="relative">
                    <button
                      onClick={() => setShowEmojiPanel(!showEmojiPanel)}
                      className={`h-11 px-4 flex items-center gap-1.5 rounded-xl border transition-all cursor-pointer ${
                        showEmojiPanel ? 'bg-slate-750 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                      }`}
                    >
                      <Smile className="h-5 w-5 text-amber-400" />
                      <span className="text-xs font-bold">React</span>
                    </button>

                    {/* Emoji Reaction Drawer */}
                    {showEmojiPanel && (
                      <div className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3 flex gap-2 z-40">
                        {activeEmojis.map(emoji => (
                          <button
                            key={emoji}
                            onClick={() => {
                              sendEmojiReaction(emoji);
                              setShowEmojiPanel(false);
                            }}
                            className="text-2xl hover:scale-130 transition-transform cursor-pointer p-1"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Raise Hand Button */}
                  {isGroupCall && (
                    <button
                      onClick={toggleRaiseHand}
                      className={`h-11 px-4 flex items-center gap-1.5 rounded-xl border transition-all cursor-pointer ${
                        raisedHand ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                      }`}
                    >
                      <Hand className="h-5 w-5" />
                      <span className="text-xs font-bold">{raisedHand ? 'Raised' : 'Raise Hand'}</span>
                    </button>
                  )}

                  {/* End call button */}
                  <button
                    onClick={() => isGroupCall ? leaveGroupCall() : endCall()}
                    className="px-6 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-xl flex items-center gap-2 font-bold text-sm shadow-lg shadow-rose-500/20 hover:scale-102 transition-all cursor-pointer"
                  >
                    <PhoneOff className="h-4.5 w-4.5" />
                    <span>{isGroupCall ? 'Leave Room' : 'End Call'}</span>
                  </button>
                </div>

                {/* Right / Layout Toggles */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleFullScreen}
                    className="h-11 w-11 flex items-center justify-center rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-750 hover:text-white transition-all cursor-pointer"
                    title={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
                  >
                    {isFullScreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>

      {/* Details / Diagnostics Modal Overlay */}
      {showDetailsModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-3xl p-6 relative">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <span>Call Session Information</span>
            </h3>

            <div className="space-y-4 text-sm text-slate-300 font-sans">
              <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-2xl flex flex-col gap-2">
                <div className="flex justify-between">
                  <span className="text-slate-400 text-xs font-medium">Session ID</span>
                  <span className="font-mono text-xs text-slate-200">{roomId || 'One-to-One Call'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 text-xs font-medium">Call Quality</span>
                  <span className="text-emerald-400 font-bold uppercase text-xs">{networkQuality} (Good)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 text-xs font-medium">Codec / Feed Type</span>
                  <span className="font-mono text-xs text-slate-200">VP8, Opus Stereo</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 text-xs font-medium">Media Protocol</span>
                  <span className="font-mono text-xs text-slate-200">WebRTC (RTCDataChannel enabled)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 text-xs font-medium">Camera Swap Support</span>
                  <span className="text-emerald-400 font-semibold text-xs">Supported ({facingMode})</span>
                </div>
              </div>

              <div>
                <p className="text-slate-400 text-xs font-medium mb-2">Connected Participants ({isGroupCall ? groupParticipants.length : 2})</p>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {isGroupCall ? (
                    groupParticipants.map((p, pIdx) => (
                      <div key={`${p.id}-${pIdx}`} className="flex items-center gap-3 bg-slate-950/40 p-2 rounded-xl border border-slate-800/40">
                        <img src={p.avatarUrl} alt={p.name} className="w-6 h-6 rounded-full object-cover" />
                        <span className="text-xs text-white truncate font-medium">{p.name}</span>
                        {p.raisedHand && <Hand className="h-3 w-3 text-amber-400 fill-amber-400 ml-auto" />}
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="flex items-center gap-3 bg-slate-950/40 p-2 rounded-xl border border-slate-800/40">
                        <img src={user?.avatarUrl} alt="You" className="w-6 h-6 rounded-full object-cover" />
                        <span className="text-xs text-white truncate font-medium">{user?.name} (You)</span>
                      </div>
                      <div className="flex items-center gap-3 bg-slate-950/40 p-2 rounded-xl border border-slate-800/40">
                        <img src={(receiverInfo || callerInfo)?.avatarUrl} alt="Peer" className="w-6 h-6 rounded-full object-cover" />
                        <span className="text-xs text-white truncate font-medium">{(receiverInfo || callerInfo)?.name}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowDetailsModal(false)}
              className="mt-6 w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Close Diagnostics
            </button>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
