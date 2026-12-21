import {useCallback,useEffect,useState} from 'react'
import {sb,useData,C,ROUND_NAMES,STATUS} from './lib'
import {share} from './share'

export default function Admin(){
  const [ok,setOk]=useState(false),[msg,setMsg]=useState('')
  const check=useCallback(async()=>{
    const {data:{session}}=await sb.auth.getSession();if(!session)return
    const {data}=await sb.rpc('is_admin')
    if(data)setOk(true);else{setMsg('למשתמש הזה אין הרשאת אדמין');await sb.auth.signOut()}
  },[])
  useEffect(()=>{check()},[check])
  async function login(e){
    e.preventDefault();const f=new FormData(e.target)
    const {error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('password')})
    if(error)setMsg('ההתחברות נכשלה: '+error.message);else check()
  }
  if(ok)return <Panel/>
  return <main><h1>כניסת אדמין</h1><form onSubmit={login}>
    <input name="email" type="email" placeholder="אימייל" required/>
    <input name="password" type="password" placeholder="סיסמה" required/>
    <button>התחברות</button></form><p role="alert">{msg}</p></main>
}

function Panel(){
  const {d,error,load}=useData(),[log,setLog]=useState([]),[msg,setMsg]=useState('')
  const loadLog=useCallback(async()=>{
    const {data}=await sb.from('audit_log').select('*').order('created_at',{ascending:false}).limit(20);setLog(data||[])},[])
  useEffect(()=>{loadLog()},[loadLog,d])
  async function run(q){
    const {error}=await q;setMsg(error?'הפעולה נכשלה: '+error.message:'הפעולה בוצעה');load();loadLog()}
  if(!d)return <main>{error||'טוען…'}</main>
  const setting=patch=>run(sb.from('tournaments').update(patch).eq('id',d.t.id).select().single())
  const status=(m,s,f)=>run(sb.rpc('admin_set_match_status',{p_match_id:m.id,p_status:s,p_set_featured:f}))
  return <main>
    <header><h1>ניהול הטורניר</h1><a href="/">לדף הקהל</a> <button onClick={()=>sb.auth.signOut().then(()=>location.reload())}>התנתקות</button></header>
    <p role="status">{msg||error}</p>
    <section className="settings">
      {[['hide_live_percentages','הסתרת אחוזים בזמן הצבעה'],['allow_vote_change','אפשר לשנות בחירה']].map(([k,l])=>
        <label key={k}><input type="checkbox" checked={!!d.t[k]} onChange={e=>setting({[k]:e.target.checked})}/> {l}</label>)}
      <label>נקודות לניחוש נכון <input type="number" min="0" key={d.t.points_per_correct_vote}
        defaultValue={d.t.points_per_correct_vote} onBlur={e=>e.target.value!==''&&setting({points_per_correct_vote:+e.target.value})}/></label>
    </section>
    {d.rounds.map((ms,i)=><section key={i}><h3>{ROUND_NAMES[i]}</h3>{ms.map(m=>{
      const a=d.player[m[C.p1]],b=d.player[m[C.p2]]
      return <article className="match" key={m.id}>
        <b>{a?.name||'טרם נקבע'} – {b?.name||'טרם נקבע'}</b> <small>{STATUS[m.status]}{m.is_featured&&', קרב חי'}</small>
        <div className="actions">
          {m.status!=='closed'&&<>
            <button disabled={!a||!b} onClick={()=>status(m,'open',!!m.is_featured)}>פתיחה</button>
            <button onClick={()=>status(m,'locked',!!m.is_featured)}>נעילה</button>
            <button onClick={()=>status(m,m.status,true)}>קביעה כקרב חי</button>
            {[a,b].map(p=>p&&<button key={p.id} disabled={!a||!b} onClick={()=>confirm(`לסגור ולקדם את ${p.name}?`)&&
              run(sb.rpc('admin_close_match_and_advance',{p_match_id:m.id,p_winner_id:p.id}))}>ניצחון ל{p.name}</button>)}
          </>}
          {m.status==='closed'&&<button onClick={()=>confirm('לפתוח את הקרב מחדש?')&&
            run(sb.rpc('admin_reopen_match_safe',{p_match_id:m.id}))}>פתיחה מחדש</button>}
          {a&&b&&<button onClick={()=>share(a,b)}>שיתוף לוואטסאפ</button>}
          {a&&b&&<button onClick={()=>share(a,b,true)}>תמונה לסטורי</button>}
        </div></article>})}</section>)}
    <h3>פעולות אחרונות</h3>
    <ul className="log">{log.map((l,i)=><li key={l.id??i}><code>{JSON.stringify(l)}</code></li>)}</ul>
  </main>
}
