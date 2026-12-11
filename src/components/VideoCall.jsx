import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Video, VideoOff, Mic, MicOff, PhoneOff, MonitorUp, AlertCircle, Maximize, Minimize, LoaderCircle } from 'lucide-react';
import api from '../services/api';

const API_BASE = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '');

export default function VideoCall({ room, onClose }) {
  const localVideo = useRef(null), stage = useRef(null), socketRef = useRef(null), streamRef = useRef(null);
  const peersRef = useRef(new Map()), remoteVideos = useRef(new Map()), queuedIce = useRef(new Map()), screenTrack = useRef(null);
  const [micOn,setMicOn]=useState(true), [cameraOn,setCameraOn]=useState(true), [sharing,setSharing]=useState(false);
  const [status,setStatus]=useState('Checking meeting access…'), [error,setError]=useState(''), [loading,setLoading]=useState(true);
  const [meeting,setMeeting]=useState(null), [remote,setRemote]=useState({}), [full,setFull]=useState(false);

  useEffect(()=>{
    let alive=true;
    const closePeer=(id)=>{const pc=peersRef.current.get(id);if(pc){pc.close();peersRef.current.delete(id);}queuedIce.current.delete(id);setRemote(old=>{const next={...old};delete next[id];return next;});};
    const createPeer=(peerId, iceServers, shouldOffer)=>{
      if(peersRef.current.has(peerId))return peersRef.current.get(peerId);
      const pc=new RTCPeerConnection({iceServers});peersRef.current.set(peerId,pc);
      streamRef.current?.getTracks().forEach(track=>pc.addTrack(track,streamRef.current));
      pc.onicecandidate=e=>{if(e.candidate)socketRef.current?.emit('call:signal',{room,peerId,signal:{type:'ice',candidate:e.candidate}})};
      pc.ontrack=e=>{const stream=e.streams?.[0];if(stream){setRemote(old=>({...old,[peerId]:{...(old[peerId]||{}),stream}}));setStatus('Connected');}};
      pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')setError('Peer connection failed. Check TURN server configuration and network access.');};
      if(shouldOffer)pc.createOffer().then(offer=>pc.setLocalDescription(offer)).then(()=>socketRef.current?.emit('call:signal',{room,peerId,signal:{type:'offer',description:pc.localDescription}})).catch(e=>setError(e.message));
      return pc;
    };
    const start=async()=>{
      try{
        const token=localStorage.getItem('avenqori_token');if(!token)throw new Error('Please sign in again to join the call.');
        const {data}=await api.get(`/video/meetings/${encodeURIComponent(room)}`);
        if(!alive)return;setMeeting(data);
        const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:true});
        if(!alive){stream.getTracks().forEach(t=>t.stop());return;}streamRef.current=stream;if(localVideo.current)localVideo.current.srcObject=stream;
        const socket=io(API_BASE,{auth:{token},transports:['websocket','polling']});socketRef.current=socket;
        socket.on('connect',()=>{setStatus('Joining secure meeting…');socket.emit('call:join',{room});});
        socket.on('call:joined',({peers=[],maxParticipants})=>{
          if(!alive)return;setStatus(peers.length?'Connecting participants…':'Waiting for participants…');
          peers.forEach(p=>{setRemote(old=>({...old,[p.peerId]:{name:p.name||'Participant',avatar:p.avatar||'',role:p.role||''}}));const pc=createPeer(p.peerId,data.iceServers,true);});
          setMeeting(old=>({...old,maxParticipants}));
        });
        socket.on('call:participant-joined',p=>{if(!alive)return;setRemote(old=>({...old,[p.peerId]:{name:p.name||'Participant',avatar:p.avatar||'',role:p.role||''}}));setStatus('A participant joined');});
        socket.on('call:signal',async({peerId,signal})=>{
          try{
            let pc=peersRef.current.get(peerId)||createPeer(peerId,data.iceServers,false);
            if(signal?.type==='offer'){await pc.setRemoteDescription(signal.description);const pending=queuedIce.current.get(peerId)||[];for(const c of pending)await pc.addIceCandidate(c);queuedIce.current.delete(peerId);const answer=await pc.createAnswer();await pc.setLocalDescription(answer);socket.emit('call:signal',{room,peerId,signal:{type:'answer',description:pc.localDescription}});}
            else if(signal?.type==='answer'){await pc.setRemoteDescription(signal.description);const pending=queuedIce.current.get(peerId)||[];for(const c of pending)await pc.addIceCandidate(c);queuedIce.current.delete(peerId);}
            else if(signal?.type==='ice'&&signal.candidate){if(pc.remoteDescription)await pc.addIceCandidate(signal.candidate);else queuedIce.current.set(peerId,[...(queuedIce.current.get(peerId)||[]),signal.candidate]);}
          }catch(e){setError(`Connection issue: ${e.message}`);}
        });
        socket.on('call:peer-left',({peerId})=>{closePeer(peerId);setStatus('A participant left the class.');});
        socket.on('error:message',m=>{setError(String(m));setStatus('Unable to join');});
        socket.on('connect_error',e=>setError(e.message||'Secure signaling connection failed.'));
        setLoading(false);
      }catch(e){if(alive){setError(e.response?.data?.message||e.message||'Could not start video call.');setStatus('Unable to join');setLoading(false);}}
    };
    start();
    return()=>{alive=false;socketRef.current?.emit('call:leave',{room});socketRef.current?.disconnect();peersRef.current.forEach(pc=>pc.close());peersRef.current.clear();streamRef.current?.getTracks().forEach(t=>t.stop());screenTrack.current?.stop();};
  },[room]);

  const toggleMic=()=>{const next=!micOn;streamRef.current?.getAudioTracks().forEach(t=>t.enabled=next);setMicOn(next);};
  const toggleCamera=()=>{const next=!cameraOn;streamRef.current?.getVideoTracks().forEach(t=>t.enabled=next);setCameraOn(next);};
  const shareScreen=async()=>{
    try{
      if(sharing){screenTrack.current?.stop();return;}
      const display=await navigator.mediaDevices.getDisplayMedia({video:true});const track=display.getVideoTracks()[0];screenTrack.current=track;
      peersRef.current.forEach(pc=>{const sender=pc.getSenders().find(s=>s.track?.kind==='video');if(sender)sender.replaceTrack(track);});
      if(localVideo.current)localVideo.current.srcObject=display;setSharing(true);
      track.onended=()=>{const camera=streamRef.current?.getVideoTracks()[0];peersRef.current.forEach(pc=>{const sender=pc.getSenders().find(s=>s.track?.kind==='video');if(sender)sender.replaceTrack(camera||null);});if(localVideo.current)localVideo.current.srcObject=streamRef.current;screenTrack.current=null;setSharing(false);};
    }catch(e){setError(e.message||'Screen sharing was cancelled.');}
  };
  const leave=()=>{socketRef.current?.emit('call:leave',{room});onClose?.();};
  const toggleFull=async()=>{try{if(!document.fullscreenElement){await stage.current?.requestFullscreen();setFull(true);}else{await document.exitFullscreen();setFull(false);}}catch(e){setError(e.message||'Full-screen mode is unavailable.');}};
  const peers=Object.entries(remote);
  return <div ref={stage} className="avenqori-call-overlay" style={{position:'fixed',inset:0,zIndex:9999,background:'#10131b',color:'#fff',display:'flex',flexDirection:'column',padding:16,fontFamily:'Inter,system-ui',boxSizing:'border-box'}}>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:14,flexWrap:'wrap'}}><div><strong>AVENQORI · Live Class</strong><div style={{fontSize:12,color:'#aab3c5',marginTop:4}}>{meeting?.subject||'Secure video meeting'} · {peers.length+1}/{meeting?.maxParticipants||6} participants</div></div><span style={{color:'#aab3c5'}}>{status}</span></header>
    {error&&<div role="alert" style={{background:'#542c35',padding:10,borderRadius:8,marginBottom:12,display:'flex',gap:8,alignItems:'center'}}><AlertCircle size={18}/>{error}</div>}
    {loading&&<div style={{display:'flex',gap:10,alignItems:'center',justifyContent:'center',padding:24}}><LoaderCircle className="animate-spin"/> Verifying booking and preparing camera…</div>}
    <div style={{flex:1,minHeight:0,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(280px,100%),1fr))',gridAutoRows:'minmax(180px,1fr)',gap:12,overflow:'auto'}}>
      <div style={tileStyle}><video ref={localVideo} autoPlay muted playsInline style={videoStyle}/>{meeting?.currentUser?.avatar&&<img src={meeting.currentUser.avatar} alt="Your avatar" style={avatarStyle}/>}<span style={nameStyle}>{meeting?.currentUser?.name||'You'} {sharing?'· Sharing screen':''} · You</span></div>
      {peers.map(([id,p])=><div key={id} style={tileStyle}><RemoteVideo stream={p.stream} style={videoStyle}/>{p.avatar&&<img src={p.avatar} alt={`${p.name||'Participant'} avatar`} style={avatarStyle}/>}<span style={nameStyle}>{p.name||'Participant'}{p.role?` · ${p.role}`:''}</span></div>)}
      {!loading&&!peers.length&&<div style={{...tileStyle,display:'grid',placeItems:'center',color:'#aab3c5'}}>Waiting for the other class participants to join…</div>}
    </div>
    <div style={{display:'flex',justifyContent:'center',gap:10,paddingTop:16,flexWrap:'wrap'}}>
      <button onClick={toggleMic} style={btnStyle}>{micOn?<Mic/>:<MicOff/>}{micOn?'Mute':'Unmute'}</button>
      <button onClick={toggleCamera} style={btnStyle}>{cameraOn?<Video/>:<VideoOff/>}{cameraOn?'Camera off':'Camera on'}</button>
      <button onClick={shareScreen} style={btnStyle}><MonitorUp/>{sharing?'Stop sharing':'Share screen'}</button>
      <button onClick={toggleFull} style={btnStyle}>{full?<Minimize/>:<Maximize/>}Full screen</button>
      <button onClick={leave} style={{...btnStyle,background:'#e44757'}}><PhoneOff/>Leave call</button>
    </div>
  </div>;
}
function RemoteVideo({stream,style}){const ref=useRef(null);useEffect(()=>{if(ref.current&&stream)ref.current.srcObject=stream;},[stream]);return <video ref={ref} autoPlay playsInline style={style}/>;}
const tileStyle={position:'relative',background:'#202533',borderRadius:14,overflow:'hidden',minHeight:180};
const videoStyle={width:'100%',height:'100%',minHeight:180,objectFit:'contain'};
const avatarStyle={position:'absolute',top:12,left:12,width:38,height:38,borderRadius:'50%',objectFit:'cover',border:'2px solid #ffffffaa'};
const nameStyle={position:'absolute',left:12,bottom:10,background:'#10131bcc',padding:'6px 9px',borderRadius:7,fontSize:13};
const btnStyle={display:'flex',alignItems:'center',gap:8,border:0,borderRadius:10,padding:'12px 16px',background:'#343b4b',color:'#fff',cursor:'pointer'};
