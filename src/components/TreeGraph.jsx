import { useEffect, useRef } from "react";
import mermaid from "mermaid";

export default function TreeGraph({ graphDef, activeNodeId }) {
    const mermaidRef = useRef(null);

   
    useEffect(() => {
        mermaid.initialize({ startOnLoad: true, theme: 'dark', securityLevel: 'loose' });
        if(graphDef && mermaidRef.current) {
            mermaidRef.current.removeAttribute("data-processed");
            mermaidRef.current.innerHTML = graphDef; 
            mermaid.run({ nodes: [mermaidRef.current] });
        }
    }, [graphDef]);

    
    useEffect(() => {
        if (!mermaidRef.current) return;

      
        const allNodes = mermaidRef.current.querySelectorAll('g.node path, g.node rect, g.node circle, g.node polygon');
        allNodes.forEach(node => {
            node.style.fill = ""; 
            node.style.stroke = ""; 
            node.style.strokeWidth = "";
        });

       
        if (activeNodeId) {
           
            const targetNode = mermaidRef.current.querySelector(`g[id*="${activeNodeId}-"]`);
            
            if (targetNode) {
           const shape = targetNode.querySelector('path, rect, circle, polygon');
                if (shape) {
                    shape.style.fill = "#d29922"; 
                    shape.style.stroke = "#ffffff";
                    shape.style.strokeWidth = "2px";
                    shape.style.transition = "all 0.3s ease"; 
                }
            }
        }
    }, [activeNodeId]); 

    return (
        <div className="box" style={{height: '100%', overflow: 'hidden'}}>
            <h3>7. Visual AST</h3>
            <div className="mermaid" ref={mermaidRef} style={{display:'flex', justifyContent:'center'}}>
                {graphDef}
            </div>
        </div>
    );
}