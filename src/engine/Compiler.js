export class Compiler {
    constructor() { this.code = []; this.map = []; }
    emit(s, id) { this.code.push(s); this.map.push(id); }
    compile(ast) {
        this.code = []; this.map = [];
        ast.body.forEach(n => this.visit(n));
        return { code: this.code, map: this.map };
    }
    visit(n) {
        if(!n || n.type==="Skipped") return;
        if(n.type==="VarDecl" || n.type==="Assign") { this.visit(n.value); this.emit(`STORE ${n.name}`, n.id); }
        else if(n.type==="Print") { this.visit(n.value); this.emit("PRINT", n.id); }
        else if(n.type==="If") { this.visit(n.test); this.emit("JIF_SKIP", n.id); n.body.forEach(b=>this.visit(b)); this.emit("END_IF", n.id); }
        else if(n.type==="Binary") { this.visit(n.left); this.visit(n.right); this.emit(`OP ${n.op}`, n.id); }
        else if(n.type==="Literal") { const v = n.kind==="STRING"?`"${n.value}"`:n.value; this.emit(`PUSH ${v}`, n.id); }
        else if(n.type==="Identifier") this.emit(`LOAD ${n.value}`, n.id);
    }
}