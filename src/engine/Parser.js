let globalNodeId = 0;
export class Parser {
    constructor(tokens) { this.tokens = tokens; this.pos = 0; }
    peek() { return this.tokens[this.pos]; }
    consume(v) { const t=this.tokens[this.pos]; if(t&&(!v||t.value===v||t.type===v)) { this.pos++; return t; } return null; }
    createNode(obj) { obj.id = "n" + (globalNodeId++); return obj; }
    
    parse() {
       
        if(this.peek()?.value==="class" || this.peek()?.value==="int" || this.peek()?.value==="public") {
           while(this.pos<this.tokens.length && this.tokens[this.pos].value!=="{") this.pos++; this.pos++;
           if(this.tokens[this.pos-2]?.value==="class") { while(this.pos<this.tokens.length && this.tokens[this.pos].value!=="{") this.pos++; this.pos++; }
        }
        const body = [];
        while(this.pos < this.tokens.length && this.tokens[this.pos].value!=="}") body.push(this.parseStmt());
        return this.createNode({ type: "Program", body });
    }

    parseStmt() {
        const t = this.peek();
        if(!t) return this.createNode({ type: "EOF" });
        if(t.type==="TYPE" || t.value==="var" || t.value==="let") {
            let typeName = "var";
            if(t.type==="TYPE") { typeName = t.value; this.pos++; }
            const name = this.consume("IDENTIFIER")?.value || "unknown";
            const op = this.consume("OPERATOR")?.value; 
            const val = this.parseExpr();
            this.consume(";");
            return this.createNode({ type: "VarDecl", varType: typeName, name, value: val });
        }
        if(["print","System","std"].includes(t.value)) {
            while(this.peek().type!=="STRING" && this.peek().type!=="IDENTIFIER" && this.peek().type!=="NUMBER") this.pos++;
            const val = this.parseExpr();
            while(this.peek()?.value!==";") this.pos++; this.consume(";");
            return this.createNode({ type: "Print", value: val });
        }
        if(t.value==="if") {
            this.pos++; this.consume("("); const test = this.parseExpr(); this.consume(")");
            this.consume("{"); const body=[]; while(this.peek().value!=="}") body.push(this.parseStmt()); this.consume("}");
            return this.createNode({ type: "If", test, body });
        }
        if(t.type==="IDENTIFIER") { 
             const name = this.consume("IDENTIFIER").value;
             this.consume("OPERATOR"); // =
             const val = this.parseExpr();
             this.consume(";");
             return this.createNode({ type: "Assign", name, value: val });
        }
        this.pos++; return this.createNode({ type: "Skipped" });
    }
    parseExpr() {
        let left = this.parsePrimary();
        while(this.pos<this.tokens.length && ["+","-","*","/",">","<"].includes(this.peek().value)) {
            const op = this.consume().value;
            const right = this.parsePrimary();
            left = this.createNode({ type: "Binary", left, right, op });
        }
        return left;
    }
    parsePrimary() {
        const t = this.tokens[this.pos++];
        if(["NUMBER","STRING","BOOL"].includes(t.type)) return this.createNode({ type: "Literal", value: t.value, kind: t.type });
        if(t.type==="IDENTIFIER") return this.createNode({ type: "Identifier", value: t.value });
        return this.createNode({ type: "Literal", value: 0 });
    }
}