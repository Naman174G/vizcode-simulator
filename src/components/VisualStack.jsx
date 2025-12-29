export default function VisualStack({ stack }) {
    return (
        <div className="box">
            <h3>5. CPU Stack</h3>
            <div className="stack-bucket">
                {stack.length === 0 ? <div style={{color:'#555', marginTop:'auto', textAlign:'center'}}>Empty</div> : 
                stack.map((v, i) => <div key={i} className="stack-item">{v}</div>)}
            </div>
        </div>
    );
}