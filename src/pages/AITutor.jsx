import React,{useState,useEffect}from'react';
import axios from'axios';import api from'../services/api';
import{Sparkles,Send,Brain,BookOpen,Lightbulb,RefreshCw,UserRound,MessageCircle}from'lucide-react';

const suggestions=[
  {icon:BookOpen,text:'Explain a difficult concept in simple words'},
  {icon:Lightbulb,text:'Help me solve my homework step by step'},
  {icon:Brain,text:'Create a study plan for my exams'},
];
export default function AITutor(){
 const currentUser=JSON.parse(localStorage.getItem('avenqori-user')||'{}');
 const [messages,setMessages]=useState([{role:'assistant',content:`Hi ${currentUser.name||'there'}! 👋 I’m your AVENQORI AI Tutor. Ask me anything about your lessons, homework, or study goals. I’ll help you understand it step by step.`}]);
 const [input,setInput]=useState('');
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>{api.get('/ai/tutor/history').then(r=>{const rows=Array.isArray(r.data)?r.data:[];if(rows.length)setMessages(rows.map(m=>({role:m.role==='assistant'?'assistant':'user',content:m.text||''}))) }).catch(()=>{/* fresh authenticated session may have no AI history yet */})},[]);
 const send=async(text=input)=>{
  const prompt=text.trim();if(!prompt||loading)return;
  setMessages(prev=>[...prev,{role:'user',content:prompt}]);setInput('');setError('');setLoading(true);
  try{
   const base=(import.meta.env.VITE_API_URL||'http://localhost:4000/api').replace(/\/$/,'');
   const token=localStorage.getItem('avenqori_token')||localStorage.getItem('av-token')||localStorage.getItem('token');
   const response=await axios.post(`${base}/ai/tutor`,{message:prompt,question:prompt,history:messages.map(m=>({role:m.role,content:m.content}))},{headers:token?{Authorization:`Bearer ${token}`}:{},timeout:60000});
   const data=response.data;
   const answer=data.reply||data.answer||data.message||data.response||data.result?.reply||data.result?.answer;
   if(typeof answer!=='string'||!answer.trim())throw new Error('AI endpoint returned an empty response. Please check the backend response format.');
   setMessages(prev=>[...prev,{role:'assistant',content:answer}]);
  }catch(e){
   const status=e.response?.status;
   const detail=e.response?.data?.message||e.response?.data?.error||e.message;
   setError(status?`AI request failed (${status}): ${detail}`:`Could not connect to the AI service: ${detail}`);
  }finally{setLoading(false)}
 };
 return <div className="ai-page">
  <div className="ai-page-heading"><div><span className="ai-eyebrow">YOUR PERSONAL LEARNING COMPANION</span><h1><Sparkles size={29}/> AI Tutor</h1><p>Understand concepts, practice questions, and learn at your own pace.</p></div><div className="ai-status"><i/> AI learning assistant</div></div>
  <div className="ai-chat-panel">
   <div className="ai-chat-top"><div className="ai-bot-icon"><Sparkles size={22}/></div><div><b>AVENQORI AI Tutor</b><small>Here to support your learning</small></div><button className="ai-clear" title="Start a new chat" onClick={()=>{setMessages([{role:'assistant',content:'New chat started! What would you like to learn today?'}]);setError('')}}><RefreshCw size={16}/> New chat</button></div>
   <div className="ai-messages">
    {messages.map((m,i)=><div className={`ai-message-row ${m.role==='user'?'user':''}`} key={i}><div className={`ai-message-avatar ${m.role==='user'?'student':''}`}>{m.role==='user'?<UserRound size={17}/>:<Sparkles size={17}/>}</div><div className={`ai-message ${m.role==='user'?'user-bubble':'assistant-bubble'}`}><small>{m.role==='user'?'You':'AI Tutor'}</small><p>{m.content}</p></div></div>)}
    {loading&&<div className="ai-message-row"><div className="ai-message-avatar"><Sparkles size={17}/></div><div className="ai-message assistant-bubble typing"><small>AI Tutor</small><p>Thinking and preparing your answer…</p></div></div>}
    <div id="ai-chat-bottom"/>
   </div>
   {messages.length===1&&!loading&&<div className="ai-suggestion-area"><span>TRY ASKING</span><div>{suggestions.map(s=><button key={s.text} onClick={()=>send(s.text)}><s.icon size={17}/>{s.text}</button>)}</div></div>}
   {error&&<div className="ai-error"><b>Couldn’t get an AI response</b><p>{error}</p><small>Check that the backend is running and its AI provider key is configured.</small></div>}
   <form className="ai-composer" onSubmit={e=>{e.preventDefault();send()}}><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}} placeholder="Ask your AI Tutor anything…" rows={2} disabled={loading}/><button type="submit" disabled={!input.trim()||loading}><Send size={18}/><span>Send</span></button></form>
   <div className="ai-disclaimer"><MessageCircle size={13}/> AI can make mistakes. Review important academic answers.</div>
  </div>
 </div>
}
