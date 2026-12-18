import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {motion as m,views,sync,unit} from './motion'
import logo from './emblem.webp'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/great-vibes/latin-400.css'
import './style.css'
const names=['Welcome','Invitation','Carnival','Sangeet','Haldi','Wedding','Grand finale']
const titles=['Riya & Rishab','You’re invited','Jalsa Under the Sun','Lights, Camera, Dance!','Rang Rasiya','The Beginning of Forever','Riya & Rishab']
const code=['17 – 18 January 2027','Join us for two days of music, colour and celebration.','Pastels, Florals, Fun Prints.','Sequins, Shimmery, Bollywood Glam.','Bandhej, Lehariya, Desi prints.','Go full traditional!','We can’t wait to celebrate with you.']
const date=(i:number)=>i<4?'17 January 2027':'18 January 2027'
let audio:AudioContext|undefined,timer:number
function Music(){
 const [on,set]=useState(false)
 useEffect(()=>()=>clearInterval(timer),[])
 return <button aria-label="Music" aria-pressed={on} className="circle" onClick={()=>{
 if(on){clearInterval(timer);audio?.close();audio=undefined}
 else{const ctx=audio=new AudioContext();let i=0
 function note(){const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
 o.frequency.value=[294,440,587,659,740,659,440,370,330,440,494,587,494,440,370,330][i++%16]
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.055,t+.06);v.gain.exponentialRampToValueAtTime(.0001,t+2.6);o.connect(v).connect(ctx.destination);o.start();o.stop(t+2.7)}
 note();timer=window.setInterval(note,550)}
 set(!on)}}>{on?'Ⅱ':'♫'}</button>
}

function Countdown(){
 const [now,tick]=useState(Date.now)
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),1000);return ()=>clearInterval(id)},[])
 const t=Math.floor((Date.parse('2027-01-17T00:00:00+05:30')-now)/1000)
 return t>0?<div className="clock">{Math.floor(t/86400)} days · {Math.floor(t/3600)%24} hrs · {Math.floor(t/60)%60} min · {t%60} sec</div>:null
}
const guestForm='https://docs.google.com/forms/d/e/1FAIpQLSfi-VVlyd_LZt3CSEWe2WW5VYOldA0552UajIWRhNPjB9Y0kw/viewform'
function Reply(){
 return <div className="guestForm">
 <iframe title="Wedding RSVP" src={guestForm+'?embedded=true'} width="640" height="657"/>
 <a href={guestForm} target="_blank" rel="noopener noreferrer">Open form in a new tab ↗</a>
 </div>
}

const times=['','','','','','']
const venue='Rupasi Rupnarayan Kuthi'
const events=[2,3,4,5]
const link='https://www.bing.com/maps/directions?ty=0&v=2&sV=1&rtp=%7Epos.22.43507194519043_87.89797973632812__Rupasi%2520Rupnarayan%2520Kuthi_&cp=22.436601%7E87.897047&lvl=16.6&style=r'
function Hanger(){return <svg aria-hidden="true" viewBox="0 0 42 28" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round"><path d="M17 7a4 4 0 1 1 4 4v3L2 24q-1 1 1 1h36q2 0 1-1L21 14"/></svg>}
const palettes=['','','#e9b9c8 #b3d6e3 #f4e1a5 #c9b8de #a5ba91','#88162b #4b1020 #be9445 #efd4a6 #2c1920','#f0b533 #eb89b2 #eee4c2 #70864d #26837e','#b28a43 #fff2d6 #d6b998 #174838 #761a2d']
function Look({i}:{i:number}){
 return <article className={'outfit look'+i}><Hanger/><h2>{names[i]}</h2><small>{date(i)}</small>
 <img src={'look'+i+'.webp'} alt={names[i]+' outfit inspiration'}/>
 <p>{code[i]}</p><small>Colour inspiration</small><div className="chips">{palettes[i].split(' ').map(c=><span key={c} style={{background:c}}/>)}</div></article>
}
function App(){
 const [ready,show]=useState(false),[requested,enter]=useState(false)
 const [lite,setLite]=useState(matchMedia('(prefers-reduced-motion: reduce)').matches||location.hash==='#lite')
 const [i,set]=useState(0),[cover,intro]=useState(true),[panel,open]=useState(''),[selected,select]=useState(2)
 const stage=useRef<HTMLDivElement>(null!),dialog=useRef<HTMLDialogElement>(null!),copy=useRef<HTMLDivElement>(null!),progress=useRef<HTMLDivElement>(null!)
 const event=events.includes(i)
 function modal(name:string,j=event?i:2){m.paused=true;m.auto=false;m.goal=m.p;sync();select(j);open(name);if(!dialog.current.open)dialog.current.showModal()}
 function close(){dialog.current.close();open('');m.paused=false;m.wake()}
 function go(j:number){close();intro(false);m.goal=j;m.auto=!lite;if(lite){m.p=j;sync()}m.wake()}
 useEffect(()=>{
 let old=-1,previous=''
 const routeName=document.getElementById('route')!,footer=document.getElementById('destination')!
 const update=(j:number)=>{
 if(j!==old){old=j;set(j);show(true)}
 const distance=Math.abs(m.p-j)
 const direct=m.auto&&Math.abs(m.goal-m.p)>.78
 const a=lite?1:direct?0:Math.max(0,Math.min(1,(.29-distance)*7))
 const label=m.p>2.62&&m.p<2.82?'Bollywood entrance':['Through the gates','The palm garden','Sunset promenade','Lotus veranda','The wedding aisle','With love'][Math.floor(m.p)]||''
 const here=distance>.29?label:events.includes(j)?'0'+(j-1)+' / 04 · '+names[j]:['Entrance','Courtyard'][j]||'#RISHtagotRIYAL'
 if(previous!==here){footer.textContent=here;previous=here}
 if(routeName.textContent!==label)routeName.textContent=label
 routeName.style.opacity=String(lite||direct?0:Math.min(1,Math.max(0,(distance-.30)*10)))
 copy.current.style.opacity=String(a);if(copy.current.inert!==(a<.3))copy.current.inert=a<.3
 progress.current.style.transform='scaleX('+m.p/6+')'
 }
 let dispose:(()=>void)|undefined
 let active=true
 if(!lite)import('./venue').then(({mount})=>{if(active)dispose=mount(stage.current,update,()=>setLite(true))}).catch(()=>setLite(true))
 if(lite)m.wake=()=>{if(!m.paused){m.p=m.goal;update(Math.round(m.p))}}
 function scroll(){
 if(m.paused||scrollY===m.written)return
 m.auto=false;m.written=-1;m.goal=Math.min(6,Math.max(0,scrollY/unit));m.wake()
 }
 function stop(e:Event){if(!m.auto)return
 m.auto=false;m.goal=m.p
 if(e instanceof WheelEvent&&e.cancelable){
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?unit:1)
 m.goal=Math.min(6,Math.max(0,m.p+delta/unit))
 m.written=Math.round(m.goal*unit);scrollTo(0,m.written);m.wake()
 }else scroll()
 }
 addEventListener('wheel',stop,{passive:false});addEventListener('touchstart',stop,{passive:true})
 if(lite)m.wake()
 addEventListener('scroll',scroll,{passive:true})
 return ()=>{active=false;dispose?.();removeEventListener('wheel',stop);removeEventListener('touchstart',stop);removeEventListener('scroll',scroll)}
 },[lite])
 useEffect(()=>{if(requested&&(ready||lite))intro(false)},[requested,ready,lite])
 const buttons=['Itinerary','Venue','Gallery','Guest information','RSVP']
 const badge=<img className="badge" src={logo} alt="Riya and Rishab"/>
 return <main className={'c'+i+(lite?' lite':'')}>
 <div className="stage" ref={stage}>{lite&&<><img className="flat" src={'v'+views[i]+'.webp'}/>{!i&&<div className="flatGate"><img src="gate.webp"/><img src="left.webp"/><img src="right.webp"/></div>}</>}</div>
 <div id="route" aria-hidden="true"/><div className="copy" ref={copy} aria-live="polite">
 {i===6?<div className="final">{badge}<h1>Riya &amp; Rishab</h1><p>Your gracious presence and heartfelt blessings will make our celebration truly special.</p><p>With love and warm regards,<br/>Agrawal &amp; Agarwal Family</p><small>17th &amp; 18th January 2027<br/>#RISHtagotRIYAL</small><br/><button onClick={()=>modal('RSVP')}>RSVP</button><button onClick={()=>modal('Venue')}>Venue</button></div>:<>
 <small>{event?date(i):i?'Together with our families':'Welcome to Kolaghat'}</small>
 <h1>{event?names[i]:i?'Riya & Rishab':venue}</h1>
 <p>{event?titles[i]:i?'We invite you to celebrate our wedding':'17th & 18th January 2027'}</p>
 {event&&<button className="attire" aria-label="Click for Wardrobe" onClick={()=>modal('Attire')}><Hanger/><span>Click for Wardrobe</span></button>}
 {event&&<button className="ticket" onClick={()=>modal('Event')}>{['Carnival ticket','Cinema ticket','Open invitation','Unroll invitation'][i-2]} ✧</button>}
 </>}
 </div>
 <header><button className="brand" aria-label="Return to entrance" onClick={()=>go(0)}>{badge}</button><Music/><button onClick={()=>modal("Itinerary")}>Events</button><button onClick={()=>modal('Venue')}>Venue</button><button onClick={()=>modal('RSVP')}>RSVP</button><button aria-label="Menu" onClick={()=>modal('Menu')}>☰</button></header>
 <footer><button disabled={!i} aria-label="Previous" onClick={()=>go(i-1)}>↑</button><span id="destination"/><button className="next" onClick={()=>go((i+1)%7)}>{!i?'Open gates':i===6?'Return':'Continue'} ↓</button></footer><div className="progress" ref={progress}/>
 {cover&&<section>{badge}<small>॥ श्री गणेशाय नमः ॥</small><h1>Riya &amp; Rishab</h1><p>17th &amp; 18th January 2027</p><small>#RISHtagotRIYAL</small><Countdown/><button className="enter" onClick={()=>enter(true)}>{requested&&!ready?"Opening the garden…":"Enter the Celebrations"}</button><button className="direct" onClick={()=>{setLite(true);intro(false);modal('Itinerary')}}>View Invitation Directly</button></section>}
 <dialog ref={dialog} aria-label={panel} className={panel==='Attire'?'fashion':''} onCancel={close}>
 <button className="close" aria-label="Close" onClick={close}>×</button>
 {panel==='Menu'?<><h2>Explore</h2>{buttons.map(b=><button className="row" key={b} onClick={()=>modal(b)}>{b}</button>)}<button className="row" onClick={()=>{setLite(!lite);close()}}>{lite?'Enable motion':'Reduce motion'}</button></>:panel==='Attire'?<Look i={selected}/>:panel==='RSVP'?<Reply/>:panel==='Itinerary'?<><h2>Our celebrations</h2>{events.map(j=><div key={j} className="entry"><button onClick={()=>go(j)}>{names[j]} ↗</button><p>{titles[j]} · {date(j)} {times[j]}</p>{code[j]}</div>)}<button onClick={()=>modal('Venue')}>Venue</button><button onClick={()=>modal('RSVP')}>RSVP</button></>:panel==='Venue'?<><h2>{venue}</h2><img src="photo30.webp" alt="The resort lawn"/><p>Kolaghat, West Bengal</p><a href={link} target="_blank" rel="noreferrer">Get directions ↗</a></>:panel==='Gallery'?<><h2>At the resort</h2><img src="photo45.webp" alt="Entrance"/><img src="photo30.webp" alt="Lawn"/></>:panel==='Event'?<><h2>{titles[selected]}</h2><p>{names[selected]} · {date(selected)}<br/>{times[selected]||'Time to be confirmed'}</p><small>Dress code</small><p>{code[selected]}</p><button onClick={()=>modal('Attire',selected)}>View outfits</button></>:panel==='Guest information'?<><h2>For our guests</h2><p>Join us at {venue}, Kolaghat, on 17 and 18 January 2027. Ceremony times will be shared separately.</p><p>Please include your family size and select each celebration you’ll join when you RSVP.</p><button onClick={()=>modal('RSVP')}>RSVP</button></>:null}
 </dialog></main>
}
history.scrollRestoration='manual';scrollTo(0,0)
createRoot(document.getElementById('root')!).render(<App/>)




