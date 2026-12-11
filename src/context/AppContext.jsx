import React,{createContext,useContext,useEffect,useMemo,useState}from'react';
import api from'../services/api';
const C=createContext(null);export const useApp=()=>useContext(C);
const normalizeCourse=c=>({id:String(c._id||c.id),title:c.title||'Untitled course',teacher:c.trainer?.name||'Trainer',description:c.description||'',price:Number(c.price||0),progress:Number(c.enrollment?.progress||0),status:Number(c.enrollment?.progress||0)>0?'In Progress':'Not Started',image:c.image||'',lessons:Array.isArray(c.lessons)?c.lessons:[],published:!!c.published});
const rows=d=>Array.isArray(d)?d:Array.isArray(d?.data)?d.data:[];
export function AppProvider({children}){
 const[courses,setCourses]=useState([]);const[publicCourses,setPublicCourses]=useState([]);const[user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('avenqori-user')||'{}')}catch{return {}}});
 const[tutorCount,setTutorCount]=useState(0);const[loadingData,setLoadingData]=useState(true);const[dataError,setDataError]=useState('');const[dark,setDark]=useState(()=>localStorage.getItem('av-dark')==='1');const[notifications,setNotifications]=useState([]);const[bookings,setBookings]=useState([]);const[messages,setMessages]=useState([]);
 const refresh=async()=>{const [me,enrolled,published,tutors,notice,booking]=await Promise.all([api.get('/auth/me'),api.get('/courses/enrolled'),api.get('/courses'),api.get('/tutors'),api.get('/notifications'),api.get('/bookings')]);
 const actualUser=me.data?.user||me.data;setUser(actualUser||{});if(actualUser)localStorage.setItem('avenqori-user',JSON.stringify(actualUser));
 setCourses(rows(enrolled.data).map(normalizeCourse));setPublicCourses(rows(published.data).map(normalizeCourse));setTutorCount(rows(tutors.data).length);
 setNotifications(rows(notice.data).map(n=>({id:String(n._id||n.id),text:n.body||n.title||'Notification',title:n.title||'Notification',time:n.createdAt?new Date(n.createdAt).toLocaleString():'',read:!!n.read,unread:!n.read})));
 setBookings(rows(booking.data));};
 useEffect(()=>{let live=true;(async()=>{try{await refresh();if(live)setDataError('')}catch(e){if(live){setDataError(e.response?.data?.message||'Live data could not load. Check backend URL, MongoDB and your login token.');setCourses([]);setPublicCourses([]);setTutorCount(0);setNotifications([]);setBookings([])}}finally{if(live)setLoadingData(false)}})();return()=>{live=false}},[]);
 useEffect(()=>{localStorage.setItem('av-dark',dark?'1':'0');document.documentElement.classList.toggle('dark',dark)},[dark]);
 const value=useMemo(()=>({courses,setCourses,publicCourses,setPublicCourses,user,setUser,tutorCount,loadingData,dataError,dark,setDark,notifications,setNotifications,bookings,setBookings,messages,setMessages,refresh}),[courses,publicCourses,user,tutorCount,loadingData,dataError,dark,notifications,bookings,messages]);return <C.Provider value={value}>{children}</C.Provider>
}
