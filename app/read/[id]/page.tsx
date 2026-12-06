import {createClient} from '@supabase/supabase-js';
import {notFound} from 'next/navigation';
export const dynamic='force-dynamic';
export default async function ReadPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return <main className="shell"><h1>Public journal unavailable</h1><p>Application configuration is missing.</p><a href="/">NOEMA home</a></main>;
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});
 const {data,error}=await client.from('public_articles').select('title,body,published_at').eq('id',id).maybeSingle();
 if(error)throw Error('Public article lookup failed');
 if(!data)notFound();
 return <main className="shell"><header><a className="brand" href="/">NOEMA.</a><span className="muted">Public journal</span></header><article className="card editorial"><p className="eyebrow">Public edition · {data.published_at.slice(0,10)}</p><h1>{data.title}</h1><p className="note">{data.body}</p></article></main>
}
