import {check,db,spaces,staff,type Role,type Space,type Viewer} from './shared'
import {normalize} from './routes'

export type Voice={id:number;name:string;title:string}
export type Card=Voice & {
  user_id:string;role:Role;category:string;area:string;created_at:string;preview:string;pinned:boolean;closed:boolean
  replies:number;latest:string;last_id:number|null;last_author:string|null;last_body:string|null
}
type Result={total:number;current:number;topics:Card[];voices:Voice[]}
type Filters={board:string;area:string;search:string;order:string;mine:boolean;requested:number;directory:boolean}
type Board=Omit<Space,'topics'|'replies'|'latest'|'moderators'|'moderator_ids'>
type Author={name:string;role:Role}
type Topic={
  id:number;board_id:number;user_id:string;profiles:Author|null;title:string
  pinned:boolean;closed:boolean;created_at:string
}
function relatedName(author:{name:string}|{name:string}[]|null|undefined){
  return (Array.isArray(author)?author[0]:author)?.name??null
}
type Reply={id:number;topic_id:number;created_at:string;user_id:string}
type Counts={count:number;last:Reply;participated:boolean}
const empty:Result={total:0,current:1,topics:[],voices:[]}

// Only use the initial schema for missing database objects, never for a
// permission denial, a network failure or a failed mutation.
function unavailable(error:unknown){
  return ['PGRST205','PGRST202','42P01','42883'].includes(String((error as {code?:string})?.code))
}

export async function loadForum(filters:Filters,me:Viewer) {
  const {board,area,search,order,mine,requested,directory}=filters
  try {
    const [boards,result]=await Promise.all([spaces(),directory?null:db().rpc('forum_page',{
      space_name:board,area_name:area,term:search,sort_by:order,personal:mine,requested
    })])
    const feed:Result=result?check(result):empty
    return {boards,...feed,initial:false}
  } catch(error) {
    if(!unavailable(error))throw error
    return initialForum(filters,me)
  }
}

// Page through metadata by primary key, respecting the API's configured row cap.
// The normal schema runs all grouping and pagination in PostgreSQL.
async function collect<T extends {id:number}>(read:(after:number)=>PromiseLike<{data:unknown;error:unknown}>){
  const rows:T[]=[]
  for(;;){
    const after=rows.at(-1)?.id??0
    const next=check(await read(after)) as T[]
    if(!next.length)return rows
    if(next[next.length-1].id<=after)throw new Error('Invalid page')
    rows.push(...next)
  }
}

async function baseBoards():Promise<Space[]>{
  const boards=await collect<Board>(id=>db().from('boards').select('*').gt('id',id).order('id').limit(500))
  return boards.sort((a,b)=>a.sort_order-b.sort_order||a.id-b.id).map(b=>({
    ...b,topics:0,replies:0,latest:null,moderators:[],moderator_ids:[]
  }))
}

// Reading a thread only needs the board's name and posting permissions.
export async function threadBoards(){
  try{return await spaces()}
  catch(error){
    if(!unavailable(error))throw error
    return baseBoards()
  }
}

async function initialForum(f:Filters,me:Viewer){
  const [boards,topics,replies]=await Promise.all([
    baseBoards(),
    collect<Topic>(id=>db().from('topics')
      .select('id,user_id,board_id,title,pinned,closed,created_at,profiles(name,role)')
      .eq('hidden',false).gt('id',id).order('id').limit(500)),
    collect<Reply>(id=>db().from('replies').select('id,topic_id,user_id,created_at')
      .eq('hidden',false).gt('id',id).order('id').limit(500))
  ])
  const byId=new Map(boards.map(b=>[b.id,b]))
  const counts=new Map<number,Counts>()
  for(const reply of replies){
    const previous=counts.get(reply.topic_id)
    counts.set(reply.topic_id,{
      count:(previous?.count??0)+1,last:reply,
      participated:!!previous?.participated||reply.user_id===me?.id
    })
  }
  const matches=new Set<number>()
  if(!f.directory&&f.search){
    const escaped=f.search.replace(/[\\%_]/g,'\\$&')
    const found=await collect<{id:number}>(id=>db().from('topics').select('id').eq('hidden',false)
      .ilike('body','%'+escaped+'%').gt('id',id).order('id').limit(500))
    for(const row of found)matches.add(row.id)
  }
  const cards:Card[]=[]
  const voices:(Voice&{created_at:string})[]=[]
  for(const t of topics){
    const board=byId.get(t.board_id)
    if(!board)continue
    const activity=counts.get(t.id)
    const latest=activity?.last.created_at??t.created_at
    board.topics++
    board.replies+=activity?.count??0
    if(!board.latest||Date.parse(latest)>Date.parse(board.latest))board.latest=latest
    if(f.directory||(f.board&&board.name!==f.board)||(f.area&&board.area!==f.area))continue
    const {name,role}=t.profiles??{name:'Utente',role:'member'}
    const unanswered=!activity&&!t.closed&&board.active&&(board.post_access==='member'||staff(me))
    if(unanswered&&t.user_id!==me?.id)voices.push({id:t.id,title:t.title,name,created_at:t.created_at})
    if(f.order==='aperte'&&!unanswered)continue
    if(f.mine&&t.user_id!==me?.id&&!activity?.participated)continue
    if(f.search&&!matches.has(t.id)&&!normalize([t.title,name,board.name].join(' ')).includes(normalize(f.search)))continue
    cards.push({
      id:t.id,user_id:t.user_id,title:t.title,name,role,category:board.name,area:board.area,
      created_at:t.created_at,pinned:t.pinned,closed:t.closed,latest,replies:activity?.count??0,
      last_id:activity?.last.id??null,preview:'',last_author:null,last_body:null
    })
  }
  voices.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id)
  cards.sort((a,b)=>(f.order==='discusse'?b.replies-a.replies:Number(b.pinned)-Number(a.pinned))
    ||Date.parse(b.latest)-Date.parse(a.latest)||b.id-a.id)
  const current=Math.min(f.requested,Math.max(1,Math.ceil(cards.length/15)))
  const page=cards.slice((current-1)*15,current*15)
  // Only retrieve message bodies for the visible page and its latest replies.
  const ids=page.map(t=>t.id)
  const latestIds=page.flatMap(t=>t.last_id?[t.last_id]:[])
  const [messages,latest]=await Promise.all([
    ids.length?db().from('topics').select('id,body').in('id',ids).eq('hidden',false):null,
    latestIds.length?db().from('replies').select('id,body,profiles(name)').in('id',latestIds).eq('hidden',false):null
  ])
  const bodies:{id:number;body:string}[]=messages?check(messages)??[]:[]
  const previews=latest?check(latest)??[]:[]
  for(const card of page){
    card.preview=bodies.find(t=>t.id===card.id)?.body.slice(0,300)??''
    const last=previews.find(r=>r.id===card.last_id)
    card.last_author=relatedName(last?.profiles)
    card.last_body=last?.body.slice(0,350)??null
  }
  return {boards,topics:page,voices:voices.slice(0,5),total:cards.length,current,initial:true}
}

export async function publishTopic(input:{board_id:number;title:string;body:string},userId:string,initial:boolean){
  if(!initial){
    const row=check(await db().from('topics').insert(input).select('id').single())
    return row!.id
  }
  // With the first migration, the read policy cannot see the row in RETURNING.
  // Insert exactly once. If the read-back fails, navigate to the board.
  check(await db().from('topics').insert(input))
  const {data}=await db().from('topics').select('id,title').eq('board_id',input.board_id)
    .eq('user_id',userId).order('id',{ascending:false}).limit(1).maybeSingle()
  return data?.title===input.title?data?.id:null
}
