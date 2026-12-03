import React, { useEffect, useState } from 'react';
import { api, setToken } from './api';

const empty = { name: '', email: '', address: '', password: '' };
function App() {
  const [user,setUser] = useState(null);
  const [mode,setMode] = useState('login');
  const [form,setForm] = useState(empty);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [refresh,setRefresh] = useState(0);

  useEffect(() => {
    if (localStorage.getItem('token')) api('/auth/me').then(d=>setUser(d.user)).catch(()=>setToken(null));
  }, []);
  const change = e => setForm({...form,[e.target.name]:e.target.value});
  async function submit(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const data = mode === 'register'
        ? await api('/auth/register',{method:'POST',body:JSON.stringify(form)})
        : await api('/auth/login',{method:'POST',body:JSON.stringify({email:form.email,password:form.password})});
      setToken(data.token); setUser(data.user); setForm(empty);
    } catch(err) { setError(err.message); }
  }
  function logout(){ setToken(null); setUser(null); setMode('login'); }
  if (!user) return <main className="auth-wrap"><section className="auth card">
    <div className="brand">Rate<span>Store</span></div><h1>{mode==='login'?'Welcome back':'Create your account'}</h1>
    <p className="muted">One place to discover and rate local stores.</p>
    <form onSubmit={submit}>
      {mode==='register' && <>
        <label>Full name (20–60 characters)<input name="name" minLength="20" maxLength="60" required value={form.name} onChange={change}/></label>
        <label>Address<input name="address" maxLength="400" value={form.address} onChange={change}/></label>
      </>}
      <label>Email<input type="email" name="email" required value={form.email} onChange={change}/></label>
      <label>Password<input type="password" name="password" required minLength="8" maxLength="16" value={form.password} onChange={change}/></label>
      {mode==='register' && <small>8–16 characters, at least one uppercase letter and one special character.</small>}
      {error && <p className="error">{error}</p>}
      <button className="primary">{mode==='login'?'Log in':'Sign up'}</button>
    </form>
    <p className="switch">{mode==='login'?"New here?":"Already registered?"} <button className="link" onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?'Create account':'Log in'}</button></p>
  </section></main>;

  return <div className="app-shell">
    <header><div className="brand">Rate<span>Store</span></div><div className="user-area"><span>{user.name} <b className="role">{user.role}</b></span><button className="ghost" onClick={logout}>Log out</button></div></header>
    <main className="content">
      <div className="welcome"><div><p className="eyebrow">STORE RATINGS PLATFORM</p><h1>{user.role==='ADMIN'?'Admin overview':user.role==='OWNER'?'Store owner dashboard':'Find your next favourite store'}</h1><p className="muted">Manage stores, discover places and share your experience.</p></div></div>
      {notice && <p className="success">{notice}</p>}
      {error && <p className="error">{error}</p>}
      {user.role==='ADMIN' ? <Admin onError={setError} onNotice={setNotice} refresh={refresh}/> :
       user.role==='OWNER' ? <Owner/> : <UserStores onError={setError} onNotice={setNotice} refresh={refresh}/>}
      <PasswordPanel onError={setError} onNotice={setNotice}/>
    </main>
  </div>;
}

function Admin({onError,onNotice}) {
  const [stats,setStats]=useState({}); const [stores,setStores]=useState([]); const [users,setUsers]=useState([]);
  const [search,setSearch]=useState(''); const [role,setRole]=useState(''); const [sort,setSort]=useState('name'); const [order,setOrder]=useState('asc');
  const [tab,setTab]=useState('stores'); const [store,setStore]=useState({name:'',email:'',address:''});
  const [person,setPerson]=useState({name:'',email:'',address:'',password:'',role:'USER'});
  async function load(){
    try { const s=await api('/admin/stats');setStats(s);
      const st=await api(`/admin/stores?search=${encodeURIComponent(search)}&sort=${sort}&order=${order}`);setStores(st.stores);
      const us=await api(`/admin/users?search=${encodeURIComponent(search)}&role=${role}&sort=${sort}&order=${order}`);setUsers(us.users);
    } catch(e){onError(e.message);}
  }
  useEffect(()=>{load()},[search,role,sort,order]);
  async function addStore(e){e.preventDefault();try{await api('/admin/stores',{method:'POST',body:JSON.stringify(store)});setStore({name:'',email:'',address:''});onNotice('Store added');load()}catch(e){onError(e.message)}}
  async function addUser(e){e.preventDefault();try{await api('/admin/users',{method:'POST',body:JSON.stringify(person)});setPerson({name:'',email:'',address:'',password:'',role:'USER'});onNotice('User added');load()}catch(e){onError(e.message)}}
  return <>
    <div className="stats">
      <Stat label="Total users" value={stats.total_users}/><Stat label="Registered stores" value={stats.total_stores}/><Stat label="Ratings submitted" value={stats.total_ratings}/>
    </div>
    <div className="tabs"><button className={tab==='stores'?'active':''} onClick={()=>setTab('stores')}>Stores</button><button className={tab==='users'?'active':''} onClick={()=>setTab('users')}>Users</button><button className={tab==='add'?'active':''} onClick={()=>setTab('add')}>Add records</button></div>
    <section className="card">
      {tab!=='add' ? <>
        <div className="toolbar"><input placeholder="Filter by name, email or address…" value={search} onChange={e=>setSearch(e.target.value)}/>{tab==='users'&&<select value={role} onChange={e=>setRole(e.target.value)}><option value="">All roles</option><option>ADMIN</option><option>USER</option><option>OWNER</option></select>}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Sort: Name</option><option value="email">Email</option><option value="address">Address</option><option value={tab==='stores'?'rating':'role'}>{tab==='stores'?'Rating':'Role'}</option></select><button className="ghost" onClick={()=>setOrder(order==='asc'?'desc':'asc')}>{order==='asc'?'Ascending ↑':'Descending ↓'}</button></div>
        {tab==='stores'?<DataTable headers={['Store','Email','Address','Average rating']} rows={stores.map(s=>[s.name,s.email,s.address,s.average_rating??'—'])}/>:<DataTable headers={['Name','Email','Address','Role']} rows={users.map(u=>[u.name,u.email,u.address,u.role])}/>}
      </>:<div className="forms-grid">
        <form onSubmit={addStore}><h3>Add a store</h3><Field label="Store name" name="name" value={store.name} onChange={e=>setStore({...store,name:e.target.value})}/><Field label="Store email" name="email" type="email" value={store.email} onChange={e=>setStore({...store,email:e.target.value})}/><Field label="Address" name="address" value={store.address} onChange={e=>setStore({...store,address:e.target.value})}/><button className="primary">Create store</button></form>
        <form onSubmit={addUser}><h3>Add a user</h3><Field label="Name (20–60 chars)" name="name" minLength="20" maxLength="60" value={person.name} onChange={e=>setPerson({...person,name:e.target.value})}/><Field label="Email" name="email" type="email" value={person.email} onChange={e=>setPerson({...person,email:e.target.value})}/><Field label="Address" name="address" maxLength="400" value={person.address} onChange={e=>setPerson({...person,address:e.target.value})}/><Field label="Password" name="password" type="password" minLength="8" maxLength="16" value={person.password} onChange={e=>setPerson({...person,password:e.target.value})}/><label>Role<select value={person.role} onChange={e=>setPerson({...person,role:e.target.value})}><option>USER</option><option>ADMIN</option><option>OWNER</option></select></label><button className="primary">Create user</button></form>
      </div>}
    </section>
  </>;
}
function Stat({label,value}){return <div className="stat card"><span>{label}</span><strong>{value??'—'}</strong></div>}
function DataTable({headers,rows}){return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??'—'}</td>)}</tr>):<tr><td colSpan={headers.length} className="empty">No records found</td></tr>}</tbody></table></div>}
function Field({label,...props}){return <label>{label}<input required {...props}/></label>}

function UserStores({onError,onNotice}) {
  const [stores,setStores]=useState([]);const [search,setSearch]=useState('');
  async function load(){try{const d=await api(`/stores?search=${encodeURIComponent(search)}`);setStores(d.stores)}catch(e){onError(e.message)}}
  useEffect(()=>{load()},[search]);
  async function rate(storeId,score){try{await api('/ratings',{method:'POST',body:JSON.stringify({storeId,score:Number(score)})});onNotice('Your rating has been saved');load()}catch(e){onError(e.message)}}
  return <section className="card"><div className="section-head"><div><h2>All stores</h2><p className="muted">Search by store name or address and rate your experience.</p></div><input className="search" placeholder="Search stores…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    <div className="store-grid">{stores.map(s=><article className="store-card" key={s.id}><div className="store-icon">S</div><h3>{s.name}</h3><p>{s.address}</p><div className="rating-line"><span>Overall rating</span><strong>★ {s.overall_rating??'Not rated'}</strong></div><div className="rating-line"><span>Your rating</span><strong>{s.user_rating?`${s.user_rating} / 5`:'Not submitted'}</strong></div><label>Your rating<select value={s.user_rating||''} onChange={e=>e.target.value&&rate(s.id,e.target.value)}><option value="" disabled>Select 1–5</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} star{n>1?'s':''}</option>)}</select></label></article>)}</div>
    {!stores.length&&<p className="empty">No stores match your search.</p>}
  </section>;
}

function Owner(){const [data,setData]=useState(null);const [error,setError]=useState('');useEffect(()=>{api('/owner/dashboard').then(setData).catch(e=>setError(e.message))},[]);
  if(error)return <p className="error">{error}</p>;if(!data)return <p className="muted">Loading dashboard…</p>;
  return <><div className="stats"><Stat label="Average store rating" value={data.average_rating??'—'}/><Stat label="Ratings received" value={data.rating_count}/></div><section className="card"><h2>{data.store.name}</h2><p className="muted">{data.store.address}</p><h3>Customer ratings</h3><DataTable headers={['Customer','Email','Rating','Last updated']} rows={data.ratings.map(r=>[r.name,r.email,`${r.score} / 5`,new Date(r.updated_at).toLocaleString()])}/></section></>;
}

function PasswordPanel({onError,onNotice}){const [open,setOpen]=useState(false);const [values,setValues]=useState({currentPassword:'',password:''});
 async function save(e){e.preventDefault();try{await api('/auth/password',{method:'PATCH',body:JSON.stringify(values)});setValues({currentPassword:'',password:''});setOpen(false);onNotice('Password changed successfully')}catch(e){onError(e.message)}}
 return <section className="card password-card"><div><h3>Security</h3><p className="muted">Keep your account secure by updating your password.</p></div><button className="ghost" onClick={()=>setOpen(!open)}>{open?'Cancel':'Change password'}</button>{open&&<form className="password-form" onSubmit={save}><Field label="Current password" type="password" name="currentPassword" value={values.currentPassword} onChange={e=>setValues({...values,currentPassword:e.target.value})}/><Field label="New password (8–16 chars, uppercase + special character)" type="password" name="password" minLength="8" maxLength="16" value={values.password} onChange={e=>setValues({...values,password:e.target.value})}/><button className="primary">Update password</button></form>}</section>
}
export default App;
