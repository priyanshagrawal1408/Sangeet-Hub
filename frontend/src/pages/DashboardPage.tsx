import { useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { upload as uploadToBlob } from '@vercel/blob/client';
import { api } from '../services/api';
import type { Movie } from '../types';
import BrandWordmark from '../components/BrandWordmark';

const nav = [
  ['Overview',''], ['Movies','movies'], ['Upload Movie','upload'], ['Categories','categories'], ['Guests','guests'], ['Settings','settings'],
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen pt-16 flex bg-[#0d0f12]">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-white/10 p-5">
        <div className="mb-8 font-black"><BrandWordmark /> <span className="text-white/60">ADMIN</span></div>
        {nav.map(([label, path]) => <Link key={path} to={`/dashboard/${path}`} className="px-3 py-3 rounded-md text-sm text-white/70 hover:bg-white/5 hover:text-white">{label}</Link>)}
      </aside>
      <div className="flex-1 p-4 md:p-8 overflow-hidden">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="movies" element={<MovieAdmin />} />
          <Route path="upload" element={<MovieUpload />} />
          <Route path="categories" element={<CategoriesAdmin />} />
          <Route path="guests" element={<GuestAdmin />} />
          <Route path="settings" element={<Settings />} />
        </Routes>
      </div>
    </main>
  );
}

function CategoriesAdmin() {
  const qc=useQueryClient();
  const [name,setName]=useState('');
  const [message,setMessage]=useState('');
  const {data=[]}=useQuery<{id:string;name:string}[]>({queryKey:['admin-categories'],queryFn:async()=> (await api.get('/api/organizer/categories')).data});
  async function create(event:React.FormEvent) { event.preventDefault(); try{await api.post('/api/organizer/categories',{name});setName('');setMessage('');qc.invalidateQueries({queryKey:['admin-categories']});}catch(error:any){setMessage(error.response?.data?.error||'Could not create category');}}
  async function remove(id:string) {try{await api.delete(`/api/organizer/categories/${id}`);qc.invalidateQueries({queryKey:['admin-categories']});}catch(error:any){setMessage(error.response?.data?.error||'Could not delete category');}}
  return <><h1 className="text-3xl font-black mb-6">Categories</h1><form onSubmit={create} className="flex gap-3 mb-5"><input value={name} onChange={(event)=>setName(event.target.value)} placeholder="Category name" className="h-11 w-72 rounded-md bg-white/5 border border-white/10 px-3" /><button className="rounded-md bg-[#c91d33] px-5 font-bold">Create</button></form>{message&&<div className="mb-4 text-red-300 text-sm">{message}</div>}<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{data.map((category)=><div key={category.id} className="flex justify-between rounded-md border border-white/10 p-4"><span>{category.name}</span><button onClick={()=>remove(category.id)} className="text-red-400">Delete</button></div>)}</div></>;
}

function GuestAdmin() {
  const qc=useQueryClient();
  const [form,setForm]=useState({name:'',username:''});
  const [message,setMessage]=useState('');
  const {data=[]}=useQuery<any[]>({queryKey:['guests'],queryFn:async()=> (await api.get('/api/organizer/guests')).data});
  async function create(event:React.FormEvent) {event.preventDefault();try{await api.post('/api/organizer/guests',form);setForm({name:'',username:''});setMessage('Guest account created');qc.invalidateQueries({queryKey:['guests']});}catch(error:any){setMessage(error.response?.data?.error||'Could not create guest');}}
  async function toggle(user:any) {await api.put(`/api/organizer/guests/${user.id}`,{isActive:!user.isActive});qc.invalidateQueries({queryKey:['guests']});}
  return <><h1 className="text-3xl font-black mb-6">Guest Accounts</h1><form onSubmit={create} className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 mb-6">{(['name','username'] as const).map((field)=><input key={field} type="text" value={form[field]} onChange={(event)=>setForm({...form,[field]:event.target.value})} placeholder={field[0].toUpperCase()+field.slice(1)} className="h-11 rounded-md bg-white/5 border border-white/10 px-3" />)}<button className="h-11 rounded-md bg-[#c91d33] px-5 font-bold">Create</button></form>{message&&<div className="mb-4 text-sm text-white/70">{message}</div>}<div className="rounded-lg border border-white/10">{data.map((user)=><div key={user.id} className="flex items-center justify-between border-b border-white/10 p-4"><div><div className="font-bold">{user.name}</div><div className="text-sm text-white/50">{user.username}</div></div><button onClick={()=>toggle(user)} className={`rounded-md px-3 py-2 text-sm ${user.isActive?'border border-white/20':'bg-green-600'}`}>{user.isActive?'Disable':'Enable'}</button></div>)}</div></>;
}

function Settings() {
  return <><h1 className="text-3xl font-black mb-6">Settings</h1><div className="max-w-lg rounded-lg border border-amber-400/30 bg-amber-400/5 p-5 text-sm text-amber-100">Username-only sign-in is enabled. Anyone who knows the organizer username can manage this library. Use a private password or identity provider if you need to restrict access.</div></>;
}

function Overview() {
  const { data } = useQuery({ queryKey:['stats'], queryFn:async()=> (await api.get('/api/organizer/stats')).data });
  const cards = [['Total movies',data?.movies||0],['Categories',data?.categories||0],['Guest accounts',data?.guests||0],['Published',data?.published||0]];
  return <><h1 className="text-3xl font-black mb-6">Organizer Dashboard</h1><div className="mb-6 flex flex-wrap gap-3"><Link to="/dashboard/upload" className="rounded-md bg-[#c91d33] px-5 py-3 font-bold">Upload a video</Link><Link to="/dashboard/movies" className="rounded-md border border-white/20 px-5 py-3 font-bold">Manage / delete videos</Link></div><div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{cards.map(([label,value])=> <div key={String(label)} className="rounded-lg border border-white/10 bg-white/[.03] p-5"><div className="text-white/50 text-sm">{label}</div><div className="text-4xl font-black mt-3">{value}</div></div>)}</div></>;
}

function MovieAdmin() {
  const qc = useQueryClient();
  const [message,setMessage] = useState('');
  const {data=[]}=useQuery<Movie[]>({queryKey:['admin-movies'],queryFn:async()=> (await api.get('/api/organizer/movies')).data});
  async function remove(id:string) { if (!confirm('Delete this movie and its uploaded media? This cannot be undone.')) return; try { await api.delete(`/api/organizer/movies/${id}`); setMessage('Movie and its uploaded media were deleted.'); qc.invalidateQueries({queryKey:['admin-movies']}); qc.invalidateQueries({queryKey:['movies']}); qc.invalidateQueries({queryKey:['movie']}); qc.invalidateQueries({queryKey:['featured']}); qc.invalidateQueries({queryKey:['browse']}); qc.invalidateQueries({queryKey:['search']}); qc.invalidateQueries({queryKey:['stats']}); } catch(error:any) { setMessage(error.response?.data?.error || 'Could not delete the video.'); } }
  async function feature(movie:Movie) { try { await api.post(`/api/organizer/featured/${movie.id}`,{featured:!movie.isFeatured}); qc.invalidateQueries({queryKey:['admin-movies']}); qc.invalidateQueries({queryKey:['featured']}); } catch(error:any) { setMessage(error.response?.data?.error || 'Could not update featured status.'); } }
  return <><h1 className="text-3xl font-black mb-6">Manage Videos</h1><div className="mb-4"><Link to="/dashboard/upload" className="inline-block rounded-md bg-[#c91d33] px-4 py-2 font-bold">Upload a video</Link></div>{message&&<p role="status" className="mb-4 text-sm text-white/70">{message}</p>}<div className="overflow-x-auto rounded-lg border border-white/10"><table className="w-full text-sm"><thead className="bg-white/5 text-white/50"><tr><th className="p-3 text-left">Title</th><th>Year</th><th>Status</th><th>Featured</th><th>Actions</th></tr></thead><tbody>{data.map((movie)=><tr key={movie.id} className="border-t border-white/10"><td className="p-3 flex items-center gap-3"><img src={movie.posterUrl} className="w-10 h-14 object-cover rounded" alt="" />{movie.title}</td><td>{movie.releaseYear}</td><td>{movie.published?'Published':'Draft'}</td><td><button onClick={()=>feature(movie)} className={movie.isFeatured?'text-[#d51f36]':'text-white/40'}>{movie.isFeatured?'Yes':'No'}</button></td><td className="text-right pr-3"><button onClick={()=>remove(movie.id)} className="rounded border border-red-500/30 px-3 py-2 text-red-300">Delete video</button></td></tr>)}</tbody></table></div></>;
}

function MovieUpload() {
  const qc=useQueryClient();
  const [form,setForm]=useState({title:'',description:'',releaseYear:'2026',duration:'100',primaryGenre:'Drama',language:'English',contentRating:'PG-13',cast:'',categories:'Drama',published:false,fullMovieUrl:'',trailerUrl:'',posterUrl:'',thumbnailUrl:'',bannerUrl:'',subtitleUrl:''});
  const [progress,setProgress]=useState(0);
  const [message,setMessage]=useState('');
  async function uploadField(field:string,file:File) {
    setMessage('');
    try {
      if (import.meta.env.PROD) {
        const authorization = api.defaults.headers.common.Authorization;
        const mimeType = file.type || ({
          jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',
          mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',m3u8:'application/vnd.apple.mpegurl',vtt:'text/vtt',
        } as Record<string,string>)[file.name.split('.').pop()?.toLowerCase() || ''];
        const blob = await uploadToBlob(
          `uploads/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`,
          file,
          {
            access:'public',
            handleUploadUrl:new URL('/api/uploads',api.defaults.baseURL).toString(),
            multipart:true,
            contentType:mimeType,
            headers:typeof authorization==='string'?{Authorization:authorization}:{},
            onUploadProgress:({percentage})=>setProgress(Math.round(percentage)),
          },
        );
        setForm((old)=>({...old,[field]:blob.url}));
      } else {
        const data=new FormData(); data.append('files',file);
        const response=await api.post('/api/uploads',data,{onUploadProgress:(event)=>setProgress(Math.round((event.loaded/(event.total||1))*100))});
        setForm((old)=>({...old,[field]:response.data[0].url}));
      }
      setProgress(0);
    } catch (error) {
      setProgress(0);
      setMessage(axios.isAxiosError(error) ? error.response?.data?.error || error.message : error instanceof Error ? error.message : 'Upload failed.');
    }
  }
  async function create(event:React.FormEvent) {
    event.preventDefault();
    try {
      await api.post('/api/organizer/movies',{...form,releaseYear:Number(form.releaseYear),duration:Number(form.duration),cast:form.cast.split(',').map((v)=>v.trim()).filter(Boolean),categories:form.categories.split(',').map((v)=>v.trim()).filter(Boolean)});
      setMessage('Movie published to the library.');
      qc.invalidateQueries({queryKey:['admin-movies']});
      qc.invalidateQueries({queryKey:['movies']});
      qc.invalidateQueries({queryKey:['featured']});
      qc.invalidateQueries({queryKey:['browse']});
      qc.invalidateQueries({queryKey:['search']});
      qc.invalidateQueries({queryKey:['stats']});
    } catch (error) {
      setMessage(axios.isAxiosError(error) ? error.response?.data?.error || error.message : error instanceof Error ? error.message : 'Could not create movie.');
    }
  }
  const update=(field:string,value:any)=>setForm((old)=>({...old,[field]:value}));
  return <><h1 className="text-3xl font-black mb-6">Upload Movie</h1><div className="grid lg:grid-cols-[1fr_380px] gap-6"><form onSubmit={create} className="grid md:grid-cols-2 gap-4">
    {[
      ['title','Title','text'],['description','Description','textarea'],['releaseYear','Release year','number'],['duration','Duration (minutes)','number'],['primaryGenre','Genre','text'],['language','Language','text'],['contentRating','Content rating','text'],['cast','Cast (comma separated)','text'],['categories','Categories (comma separated)','text'],
    ].map(([field,label,type])=> type==='textarea'?<label key={field} className="md:col-span-2 text-sm text-white/60">{label}<textarea value={(form as any)[field]} onChange={(event)=>update(field,event.target.value)} className="mt-2 w-full h-24 rounded-md bg-white/5 border border-white/10 p-3" /></label>:<label key={field} className="text-sm text-white/60">{label}<input type={type} value={(form as any)[field]} onChange={(event)=>update(field,event.target.value)} className="mt-2 h-11 w-full rounded-md bg-white/5 border border-white/10 px-3" /></label>)}
    <label className="flex gap-2 items-center md:col-span-2"><input type="checkbox" checked={form.published} onChange={(event)=>update('published',event.target.checked)} /> Published</label>
    {[
      ['posterUrl','Poster'],['thumbnailUrl','Thumbnail'],['bannerUrl','Banner'],['trailerUrl','Trailer'],['fullMovieUrl','Full movie'],['subtitleUrl','Subtitles'],
    ].map(([field,label])=> <label key={field} className="text-sm text-white/60">{label}<input type="file" accept={field==='posterUrl'||field==='thumbnailUrl'||field==='bannerUrl'?'image/jpeg,image/png,image/webp':field==='subtitleUrl'?'.vtt':'.mp4,.webm,.mov,.m3u8'} onChange={(event)=>event.target.files?.[0]&&uploadField(field,event.target.files[0])} className="mt-2 block w-full text-xs" /></label>)}
    {progress>0&&<div className="md:col-span-2 h-2 bg-white/10 rounded"><div className="h-full bg-[#d51f36]" style={{width:`${progress}%`}} /></div>}
    {message&&<div className="md:col-span-2 text-sm text-white/70">{message}</div>}
    <button className="md:col-span-2 h-12 rounded-md bg-[#c91d33] font-bold">Save Movie</button>
  </form><aside className="rounded-lg overflow-hidden border border-white/10 h-fit"><img src={form.posterUrl||'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop'} className="h-96 w-full object-cover" alt="" /><div className="p-4"><h3 className="text-xl font-bold">{form.title||'Untitled'}</h3><p className="text-sm text-white/60 line-clamp-3 mt-2">{form.description||'Description preview'}</p></div></aside></div></>;
}
