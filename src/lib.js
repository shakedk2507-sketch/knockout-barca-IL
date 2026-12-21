import {useCallback,useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
export const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)

// שמות העמודות בסכימה שלך. אם משהו שונה, מתקנים רק כאן.
export const C={round:'round',order:'match_number',p1:'player1_id',p2:'player2_id',winner:'winner_id',
  pick:'selected_player_id',pct1:'player1_pct',pct2:'player2_pct',total:'total_votes'}

const get=async q=>{const {data,error}=await q;if(error)throw error;return data}

export function useData(){
  const [d,setD]=useState(null),[error,setError]=useState('')
  const load=useCallback(async()=>{try{
    const [t,players,matches,results,board]=await Promise.all([
      get(sb.from('tournaments').select('*').limit(1).single()),
      get(sb.from('players').select('*').order('seed_order')),
      get(sb.from('matches').select('*').order(C.order)),
      get(sb.from('match_results').select('*')),
      get(sb.from('public_leaderboard').select('*'))])
    const groups={};matches.forEach(m=>(groups[m[C.round]]??=[]).push(m))
    setD({t,matches,board,
      rounds:Object.values(groups).sort((a,b)=>b.length-a.length),
      player:Object.fromEntries(players.map(p=>[p.id,p])),
      result:Object.fromEntries(results.map(r=>[r.match_id??r.id,r]))})
    setError('')
  }catch(e){setError(e.message)}},[])
  useEffect(()=>{
    load();let timer
    const soon=()=>{clearTimeout(timer);timer=setTimeout(load,300)}
    const ch=sb.channel('live')
    ;['matches','votes','tournaments'].forEach(table=>ch.on('postgres_changes',{event:'*',schema:'public',table},soon))
    ch.subscribe()
    const poll=setInterval(load,20000) // גיבוי: RLS עלול לחסום אירועי votes
    return()=>{sb.removeChannel(ch);clearInterval(poll);clearTimeout(timer)}
  },[load])
  return {d,error,load}
}
export const ROUND_NAMES=['שמינית הגמר','רבע הגמר','חצי הגמר','הגמר']
export const STATUS={locked:'נעול',open:'פתוח להצבעה',closed:'סגור'}
