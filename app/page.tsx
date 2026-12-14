"use client";

import { useMemo, useState } from "react";
import { Aperture, Clapperboard, Download, Film, Image as ImageIcon, Mic2, Play, Sparkles, WandSparkles } from "lucide-react";

const starter = [
  ["The Hook","00:00–00:07","A striking opening image introduces the central idea.","रुकिए — यह विचार आपका नजरिया बदल सकता है।","Curiosity"],
  ["The World","00:07–00:14","Establish the setting with a cinematic wide shot.","हर दिन एक जैसी चुनौती, और समय हमेशा कम।","Atmospheric"],
  ["The Challenge","00:14–00:21","Show the problem through a focused human moment.","लेकिन हर मुश्किल के पीछे एक बेहतर रास्ता छिपा होता है।","Tension"],
  ["The Shift","00:21–00:28","A visual transition signals a new possibility.","बदलाव की शुरुआत एक नए विचार से होती है।","Hopeful"],
  ["The Solution","00:28–00:35","Reveal the product or idea in a clean hero shot.","यह समाधान काम को आसान और व्यवस्थित बनाता है।","Confident"],
  ["The Details","00:35–00:42","Show close-up details and the experience in motion.","एक आइडिया, एक प्लान और फिर सही कदम।","Precise"],
  ["The Result","00:42–00:52","A satisfying outcome demonstrates the transformation.","छोटी प्रगति भी बड़े बदलाव की शुरुआत है।","Uplifting"],
  ["The Call","00:52–01:00","End on a memorable frame with a clear call to action.","आज ही अपनी नई शुरुआत कीजिए।","Inspiring"]
];

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState("YouTube Short");
  const [duration, setDuration] = useState("60 seconds");
  const [language, setLanguage] = useState("Hindi");
  const [ratio, setRatio] = useState("9:16 Vertical");
  const [tone, setTone] = useState("Cinematic");
  const [generated, setGenerated] = useState(false);
  const [active, setActive] = useState(0);
  const scenes = useMemo(() => starter.map((s, i) => ({
    title: s[0], time: s[1],
    visual: generated ? s[2] + " Tailored to: " + prompt.trim() + ". " + tone + " direction, " + ratio + "." : s[2],
    voice: language === "Hindi" ? s[3] : language === "Hinglish" ? ["Rukiye — this idea can change your perspective.","Har din same challenge, aur time hamesha kam.","Lekin har mushkil ke peeche ek better raasta hai.","Badlav ki shuruaat ek naye idea se hoti hai.","Yeh solution kaam ko easy banata hai.","Ek idea, ek plan aur phir sahi step.","Chhoti progress bhi bade badlav ki shuruaat hai.","Aaj hi apni nayi shuruaat kijiye."][i] : ["Wait — this idea could change your perspective.","Every day brings the same challenge, and time is short.","But every challenge hides a better path.","Change begins with a new idea.","This solution makes work simpler.","One idea, one plan, then the right step.","Small progress can start a big change.","Start your next chapter today."][i],
    mood: s[4], overlay: i === 0 && generated ? prompt.slice(0,32).toUpperCase() : s[0].toUpperCase()
  })), [generated,prompt,tone,ratio,language]);
  const makePlan = () => { if (prompt.trim()) { setGenerated(true); setActive(0); } };
  const exportPlan = () => {
    const text = ["FRAMEFORGE STORYBOARD PLAN", "Prompt: "+prompt, "Format: "+format+" | "+duration+" | "+language+" | "+ratio+" | "+tone, "", ...scenes.map((s,i)=>"SCENE "+(i+1)+" — "+s.time+"\n"+s.title+"\nVISUAL: "+s.visual+"\nVOICE: "+s.voice+"\nMOOD: "+s.mood)].join("\n\n");
    const url = URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
    const a = document.createElement("a"); a.href=url; a.download="frameforge-storyboard.txt"; a.click(); URL.revokeObjectURL(url);
  };
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brandIcon"><Aperture size={22}/></span><span><b>FRAMEFORGE</b><small>AI FILMMAKER STUDIO</small></span></div>
      <p className="navLabel">WORKSPACE</p><div className="nav active"><Clapperboard size={17}/> Video Studio</div><div className="nav"><Film size={17}/> My Projects</div><div className="nav"><ImageIcon size={17}/> Assets Library</div><div className="nav"><Mic2 size={17}/> Voice Library</div>
      <div className="sideBottom"><div className="plan"><b><Sparkles size={14}/> Creator workspace</b><p>Build your first production-ready storyboard.</p><small>Starter preview · 1 project</small></div><div className="user"><span>M</span><div><b>My Workspace</b><small>Free preview</small></div></div></div>
    </aside>
    <section className="main"><header className="topbar">Workspace <span>/</span> <b>Video Studio</b><label>● PREVIEW MODE</label></header>
      <div className="content"><div className="heading"><div><small>✦ YOUR CREATIVE ENGINE</small><h1>Turn ideas into <em>cinema.</em></h1><p>One prompt. A complete production plan. Your next story starts here.</p></div><span className="tag">▣ AI VIDEO WORKFLOW　01 / 04</span></div>
        <div className="grid">
          <section className="panel"><div className="panelHead"><h2><i>01</i> Describe your video</h2><small>CREATIVE BRIEF</small></div><label>WHAT DO YOU WANT TO CREATE?</label><textarea maxLength={1000} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe your idea, product, story or message..."/><div className="count">{prompt.length} / 1000</div>
            <div className="fields"><div><label>VIDEO TYPE</label><select value={format} onChange={e=>setFormat(e.target.value)}><option>YouTube Short</option><option>YouTube Video</option><option>Product Advertisement</option><option>Brand Film</option><option>Explainer Video</option></select></div><div><label>DURATION</label><select value={duration} onChange={e=>setDuration(e.target.value)}><option>60 seconds</option><option>90 seconds</option><option>120 seconds</option></select></div><div><label>LANGUAGE</label><select value={language} onChange={e=>setLanguage(e.target.value)}><option>Hindi</option><option>Hinglish</option><option>English</option></select></div><div><label>ASPECT RATIO</label><select value={ratio} onChange={e=>setRatio(e.target.value)}><option>9:16 Vertical</option><option>16:9 Horizontal</option><option>1:1 Square</option></select></div><div className="wide"><label>VISUAL TONE</label><select value={tone} onChange={e=>setTone(e.target.value)}><option>Cinematic</option><option>Emotional</option><option>Energetic</option><option>Minimal</option><option>Documentary</option></select></div></div>
            <button className="primary" onClick={makePlan}><WandSparkles size={17}/> Generate storyboard <span>→</span></button><p className="note">Preview mode: sample storyboard content is generated locally. AI APIs and video rendering are not connected yet.</p>
          </section>
          <section className="panel"><div className="panelHead"><h2><i>02</i> Production preview</h2><small className="green">● PREVIEW</small></div><div className="screen"><div className="screenGrid"/><div className="screenCenter"><span><Play size={22} fill="currentColor"/></span><b>{generated?"STORYBOARD READY":"YOUR STORY STARTS HERE"}</b><small>{generated?"8 scenes · Production plan":"Generate a storyboard to preview"}</small></div><small className="corner">FRAMEFORGE ORIGINAL</small></div><div className="meta"><div><small>FORMAT</small><b>{ratio}</b></div><div><small>LANGUAGE</small><b>{language}</b></div><div><small>RUNTIME</small><b>{duration}</b></div></div></section>
        </div>
        <section className="story"><div className="storyHead"><div><small>✦ THE CREATIVE BLUEPRINT</small><h2>Scene storyboard <span>8 scenes</span></h2></div><button onClick={exportPlan}><Download size={15}/> Export plan</button></div><div className="storyGrid"><div className="sceneList">{scenes.map((s,i)=><button key={s.title} className={active===i?"selected":""} onClick={()=>setActive(i)}><span className="sceneNo">{String(i+1).padStart(2,"0")}</span><span><b>{s.title}</b><small>{s.time}</small></span><span>›</span></button>)}</div><div className="sceneDetail"><div className="art"><small>SCENE {String(active+1).padStart(2,"0")}</small><strong>{scenes[active].overlay}</strong><span>{scenes[active].time}</span></div><div className="detailText"><small>SHOT DIRECTION</small><h3>{scenes[active].title}</h3><p>{scenes[active].visual}</p><div className="voice"><b>◖ VOICEOVER · {language}</b><p>“{scenes[active].voice}”</p><small>MOOD: {scenes[active].mood} · Captions planned</small></div></div></div></div></section>
        <div className="pipeline"><small>YOUR PRODUCTION PIPELINE</small><div><span>✦ <b>Script & Storyboard</b><em>Current step</em></span><span>▧ <b>Scene generation</b><em>Coming next</em></span><span>♫ <b>Voice & sound</b><em>Coming next</em></span><span>▣ <b>Final render</b><em>Coming next</em></span></div></div>
        <footer>FRAMEFORGE STUDIO <span>Built for stories worth watching.</span><span>MVP 0.1.0 · Preview build</span></footer>
      </div>
    </section>
  </main>;
}
