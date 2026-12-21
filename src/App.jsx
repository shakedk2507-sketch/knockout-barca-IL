import {useState} from 'react'
import {sb,useData,C,ROUND_NAMES,STATUS} from './lib'

const store=(k,v)=>{try{if(v!==undefined)localStorage.setItem(k,v);return localStorage.getItem(k)}catch{return null}}
const token=store('voter_token')||crypto.randomUUID();store('voter_token',token)

function Img({src,name,cls}){
  const [bad,setBad]=useState(false)
  return src&&!bad?<img className={cls} src={src} alt={name} onError={()=>setBad(true)}/>
    :<span className={cls}>{(name||'?').split(' ').map(w=>w[0]).slice(0,2).join('')}</span>
}

function Match({m,d,picks,vote}){
  const r=d.result[m.id]||{},closed=m.status==='closed',open=m.status==='open'
  const hidden=open&&d.t.hide_live_percentages,mine=picks[m.id]
  return <article className={'match '+m.status}>
    <small>{STATUS[m.status]}</small>
    {[[m[C.p1],r[C.pct1]],[m[C.p2],r[C.pct2]]].map(([id,pct],i)=>{
      const p=d.player[id],show=!hidden&&(open||closed)&&pct!=null
      return <button key={i} disabled={!open||!p||(mine&&!d.t.allow_vote_change)}
        className={[mine&&mine===id&&'mine',closed&&m[C.winner]===id&&'winner'].filter(Boolean).join(' ')}
        onClick={()=>vote(m,id)}>
        {show&&<i style={{width:pct+'%'}}/>}
        <Img cls="face" src={p?.avatar_url} name={p?.name}/>
        <span className="name"><b>{p?.name||'ממתין למנצח'}</b>
          {mine&&mine===id&&<em>הבחירה שלך</em>}{closed&&m[C.winner]===id&&<em>מנצח</em>}</span>
        {p&&<Img cls="club" src={p.club_logo_url} name={p.club}/>}
        {show&&<strong>{Math.round(pct)}%</strong>}
      </button>})}
    <footer>{hidden?'תוצאות ייחשפו בסגירה':m.status==='locked'?'ההצבעה טרם נפתחה':
      r[C.total]!=null?`${r[C.total]} הצבעות`:''}</footer>
  </article>
}

export default function App(){
  const {d,error,load}=useData()
  const [tab,setTab]=useState('bracket'),[msg,setMsg]=useState('')
  const [nick,setNick]=useState(store('voter_nickname')||'')
  const [picks,setPicks]=useState(()=>{try{return JSON.parse(store('picks'))||{}}catch{return {}}})
  if(!d)return <main>{error?'טעינה נכשלה: '+error:'טוען…'}</main>

  async function vote(m,id){
    const {error}=await sb.from('votes').upsert(
      {match_id:m.id,voter_token:token,voter_nickname:nick.trim()||null,[C.pick]:id},
      {onConflict:'match_id,voter_token',ignoreDuplicates:!d.t.allow_vote_change})
    if(error)return setMsg('ההצבעה לא נשמרה: '+error.message)
    const next={...picks,[m.id]:id};setPicks(next);store('picks',JSON.stringify(next))
    setMsg('ההצבעה נשמרה');load()
  }
  const live=d.matches.find(m=>m.is_featured)||d.matches.find(m=>m.status==='open')
  const props={d,picks,vote}
  return <main>
    <header><h1>שחקן השנה</h1><p>נוקאאוט 433, עונת 2026</p></header>
    <input aria-label="כינוי" placeholder="הכינוי שלך לטבלת הניחושים" maxLength={24} value={nick}
      onChange={e=>{setNick(e.target.value);store('voter_nickname',e.target.value)}}/>
    <p role="status">{msg||error}</p>
    {live&&<section className="hero"><h2>{live.status==='open'?'הקרב החי עכשיו':'הקרב המרכזי'}</h2><Match m={live} {...props}/></section>}
    <nav>{[['bracket','בראקט'],['board','טבלת ניחושים']].map(([k,l])=>
      <button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{l}</button>)}</nav>
    {tab==='bracket'?<div className="bracket">{d.rounds.map((ms,i)=>
      <section key={i}><h3>{ROUND_NAMES[i]}</h3><div>{ms.map(m=><Match key={m.id} m={m} {...props}/>)}</div></section>)}</div>
    :<table><thead><tr><th>מקום</th><th>כינוי</th><th>נקודות</th></tr></thead><tbody>
      {[...d.board].sort((a,b)=>(b.points??b.score)-(a.points??a.score)).map((u,i)=>
        <tr key={i}><td>{i+1}</td><td>{u.voter_nickname??u.nickname??'אנונימי'}</td><td>{u.points??u.score}</td></tr>)}
    </tbody></table>}
  </main>
}
