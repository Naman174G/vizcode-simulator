import { useState, useRef } from 'react';
import './App.css';


import { lexer } from './engine/Lexer';
import { Parser } from './engine/Parser';
import { Compiler } from './engine/Compiler';
import { playSound, speak } from './engine/Audio';


import VisualStack from './components/VisualStack';
import SymbolTable from './components/SymbolTable';
import TreeGraph from './components/TreeGraph';


const SAMPLES = {
  JAVA: `public class Main {\n  public static void main(String[] args) {\n    int score = 85;\n    if (score > 50) {\n       System.out.println("Gurutav Passed!");\n    }\n  }\n}`,
  CPP: `#include <iostream>\nint main() {\n  float val = 5.5;\n  val = val + 4.5;\n  std::cout << val;\n}`,
  PY: `val := 50\nif (val > 10) {\n  print val\n}`,
  JS: `let name = "Gurutav";\nprint name;`
};


function genGraph(n, p) {
  if (!n || n.type === "Skipped" || n.type === "EOF") return "";
  
  const id = n.id;
  let label = n.type;
  if (n.name) label += `\\n(${n.name})`;
  if (n.value && typeof n.value !== 'object') label += `\\n${n.value}`;
  
  let s = `${id}["${label}"]\n`;
  if (p) s += `${p}-->${id}\n`;
  
  if (n.body) n.body.forEach(c => s += genGraph(c, id));
  if (n.value && typeof n.value === 'object') s += genGraph(n.value, id);
  if (n.test) s += genGraph(n.test, id);
  if (n.left) s += genGraph(n.left, id);
  if (n.right) s += genGraph(n.right, id);
  
  return s;
}

function App() {

  const [lang, setLang] = useState("JAVA");
  const [activeTab, setActiveTab] = useState("CODE"); 
  const [settings, setSettings] = useState({ sound: false, voice: false, opt: false });
  
  const [code, setCode] = useState(SAMPLES.JAVA);
  const [tokens, setTokens] = useState([]);
  const [bytecode, setBytecode] = useState([]);
  const [graphDef, setGraphDef] = useState("graph TD; A[Ready]");

 
  const [vmStack, setVmStack] = useState([]);
  const [vmMem, setVmMem] = useState({});
  const [vmTypes, setVmTypes] = useState({});
  const [vmConsole, setVmConsole] = useState(["System Ready..."]);
  const [activeLine, setActiveLine] = useState(-1);
  const [activeNode, setActiveNode] = useState(null); 

 
  const vmState = useRef({ ip: 0, stack: [], skip: false, bytecode: [], sourceMap: [] });

 
  const handleLangChange = (e) => {
    const newLang = e.target.value;
    setLang(newLang);
    setCode(SAMPLES[newLang]);
   
    setTokens([]); setBytecode([]); setVmConsole(["System Ready..."]); setActiveLine(-1); setActiveNode(null);
  };

 
  const handleBuild = () => {
    try {
     
      const t = lexer(code, lang);
      setTokens(t);

    
      const parser = new Parser(t);
      const ast = parser.parse();

      const compiler = new Compiler();
      const { code: instructions, map } = compiler.compile(ast);
      setBytecode(instructions);

    
      vmState.current = { ip: 0, stack: [], skip: false, bytecode: instructions, sourceMap: map };
      setVmStack([]); 
      setVmMem({}); 
      setVmTypes({}); 
      setVmConsole(["Build Successful. Ready to Step."]); 
      setActiveLine(-1);
      setActiveNode(null);

      
      let gd = "graph TD\nroot[Program]\n";
      ast.body.forEach(n => gd += genGraph(n, "root"));
      
      gd += "\nclassDef activeNode fill:#d29922,color:#ffffff,stroke:#fff,stroke-width:2px;";
      setGraphDef(gd);

     
      playSound('success', settings.sound);
      speak("Build Successful", settings.voice);

    } catch (e) {
      setVmConsole(["Error: " + e.message]);
      playSound('error', settings.sound);
      speak("Error in code", settings.voice);
    }
  };

  
  const handleStep = () => {
    const state = vmState.current;
    
    
    if (state.ip >= state.bytecode.length) {
       speak("Program Finished", settings.voice);
       return;
    }


    playSound('tick', settings.sound);
    
    const line = state.bytecode[state.ip];
    setActiveLine(state.ip); 
    
  
    const currentNodeId = state.sourceMap[state.ip];
    if(currentNodeId) {
        setActiveNode(currentNodeId); 
    }

    let speakText = "";

    
    const parts = line.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const cmd = parts[0]; 
    const arg = parts[1];

    if(line === "END_IF") { state.skip = false; speakText = "End If Block"; }
    else if(!state.skip) {
        if(cmd==="PUSH") {
            let val = arg;
            if(arg.startsWith('"')) val = arg.slice(1,-1);
            else if(arg==="true") val = true; else if(arg==="false") val = false;
            else val = parseFloat(arg);
            
            state.stack.push(val);
            speakText = "Push " + val;
        }
        else if(cmd==="STORE") {
            const val = state.stack.pop();
            setVmMem(prev => ({...prev, [arg]: val}));
            setVmTypes(prev => ({...prev, [arg]: typeof val}));
            speakText = "Store in " + arg;
        }
        else if(cmd==="LOAD") {
           
            state.stack.push("(val)"); 
            speakText = "Load variable " + arg;
        }
        else if(cmd==="PRINT") {
            const val = state.stack.pop();
            setVmConsole(prev => [...prev, `> ${val}`]);
            speakText = "Print output";
        }
        else if(cmd==="OP") {
           const b = state.stack.pop(); const a = state.stack.pop();
           let res = 0;
          
           if(arg==="+") { res = (Number(a)||0) + (Number(b)||0); speakText="Add"; }
           else if(arg==="-") { res = a - b; speakText="Subtract"; }
           else if(arg===">") { res = a > b; speakText="Check Greater"; }
           else if(arg==="<") { res = a < b; speakText="Check Less"; }
           state.stack.push(res);
        }
        else if(cmd==="JIF_SKIP") {
            const val = state.stack.pop();
            if(!val) state.skip = true;
            speakText = "Check Condition";
        }
    }

   
    setVmStack([...state.stack]);


    if(speakText) setTimeout(() => speak(speakText, settings.voice), 150);
    
   
    state.ip++;
  };

  
  const handleRunReal = async () => {
    setActiveTab("EXEC");
    setVmConsole(["Connecting to Server..."]);
    speak("Running on Real Server", settings.voice);
    
    let apiLang = "java"; let version = "15.0.2";
    if (lang === "CPP") { apiLang = "c++"; version = "10.2.0"; }
    if (lang === "PY") { apiLang = "python"; version = "3.10.0"; }
    if (lang === "JS") { apiLang = "javascript"; version = "18.15.0"; }

    try {
        const res = await fetch('https://emkc.org/api/v2/piston/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: apiLang, version, files: [{ content: code }] })
        });
        const data = await res.json();
        
        if(data.run) {
            setVmConsole([data.run.stdout + (data.run.stderr ? "\nErr: " + data.run.stderr : "")]);
            playSound('success', settings.sound);
            speak("Execution Complete", settings.voice);
        } else {
            throw new Error("API Error");
        }
    } catch(e) {
        setVmConsole(["Server Connection Failed"]);
        playSound('error', settings.sound);
    }
  };

  return (
    <div className="main-container">
      {/* HEADER */}
      <h1>⚡VizCode Simulator</h1>
      <div className="author">Architected by <span>GURUTAV</span></div>

      {/* CONTROLS BAR */}
      <div className="controls-bar">
        <div className="setting-group">
            <select value={lang} onChange={handleLangChange}>
                <option value="JAVA">Java</option>
                <option value="CPP">C++</option>
                <option value="PY">Python</option>
                <option value="JS">JavaScript</option>
            </select>
        </div>
        
        <div className="setting-group">
            <label className="checkbox-label">
                <input type="checkbox" checked={settings.sound} onChange={e=>setSettings({...settings, sound: e.target.checked})} /> 🔊 Tone
            </label>
            <label className="checkbox-label">
                <input type="checkbox" checked={settings.voice} onChange={e=>setSettings({...settings, voice: e.target.checked})} /> 🗣️ Voice
            </label>
        </div>

        <div className="btn-group">
            <button className="btn btn-build" onClick={handleBuild}>1. BUILD</button>
            <button className="btn btn-step" onClick={handleStep}>2. STEP ➡️</button>
            <button className="btn btn-server" onClick={handleRunReal}>☁️ RUN REAL</button>
            <button className="btn btn-reset" onClick={() => window.location.reload()}>RESET</button>
        </div>
      </div>

      {/* TABS NAVIGATION */}
      <div className="tabs-nav">
        <button className={`tab-btn ${activeTab==='CODE'?'active':''}`} onClick={()=>setActiveTab('CODE')}>📝 Code & Bytecode</button>
        <button className={`tab-btn ${activeTab==='EXEC'?'active':''}`} onClick={()=>setActiveTab('EXEC')}>⚙️ CPU & Memory</button>
        <button className={`tab-btn ${activeTab==='TREE'?'active':''}`} onClick={()=>setActiveTab('TREE')}>🌳 Visual Graph</button>
      </div>

      {/* TAB 1: CODE EDITOR */}
      <div className={`tab-content ${activeTab==='CODE'?'active':''}`}>
          <div className="layout-code">
              <div className="box">
                  <h3>Source Code</h3>
                  <textarea 
                    value={code} 
                    onChange={e=>setCode(e.target.value)} 
                    spellCheck="false"
                    style={{height:'100%', background:'transparent', color:'#e0e0e0', border:'none', outline:'none', resize:'none'}} 
                  />
              </div>
              <div className="box">
                  <h3>Tokens</h3>
                  <div>{tokens.map((t,i)=><span key={i} className={`token ${t.type}`}>{t.value}</span>)}</div>
              </div>
              <div className="box">
                  <h3>Bytecode</h3>
                  <div>{bytecode.map((l,i)=><div key={i} className={`instruction ${i===activeLine?'active':''}`}>{i}: {l}</div>)}</div>
              </div>
          </div>
      </div>

      {/* TAB 2: EXECUTION */}
      <div className={`tab-content ${activeTab==='EXEC'?'active':''}`}>
          <div className="layout-exec">
              <SymbolTable memory={vmMem} types={vmTypes} />
              <VisualStack stack={vmStack} />
              <div className="box">
                  <h3>Console Output</h3>
                  <pre style={{color:'#00ff9d', fontFamily:'Fira Code', margin:0}}>{vmConsole.join("\n")}</pre>
              </div>
          </div>
      </div>

      {/* TAB 3: TREE GRAPH (With Coloring Prop) */}
      <div className={`tab-content ${activeTab==='TREE'?'active':''}`}>
          <div className="layout-tree">
               <TreeGraph graphDef={graphDef} activeNodeId={activeNode} />
          </div>
      </div>

    </div>
  );
}

export default App;