export default function SymbolTable({ memory, types }) {
    return (
        <div className="box">
            <h3>4. Symbol Table</h3>
            <table>
                <thead><tr><th>Var</th><th>Type</th><th>Value</th></tr></thead>
                <tbody>
                    {Object.keys(memory).map(key => (
                        <tr key={key}>
                            <td>{key}</td>
                            <td><span className="token TYPE">{types[key] || "?"}</span></td>
                            <td>{memory[key]}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}