export function lexer(input) {
    let tokens = [], cursor = 0;
    while (cursor < input.length) {
        let char = input[cursor];
        if (/\s/.test(char)) { cursor++; continue; }
        if (char === '"') {
            let val = ""; cursor++; while (cursor < input.length && input[cursor] !== '"') val += input[cursor++];
            cursor++; tokens.push({ type: "STRING", value: val }); continue;
        }
        if (/[a-zA-Z]/.test(char)) {
            let word = ""; while (cursor < input.length && /[a-zA-Z0-9_]/.test(input[cursor])) word += input[cursor++];
            if (["int","float","String","boolean","let"].includes(word)) tokens.push({ type: "TYPE", value: word });
            else if (["true","false"].includes(word)) tokens.push({ type: "BOOL", value: word });
            else if (["if","print","System","class","public","static","void","main","std","return"].includes(word)) tokens.push({ type: "KEYWORD", value: word });
            else tokens.push({ type: "IDENTIFIER", value: word });
            continue;
        }
        if (/[0-9]/.test(char)) {
            let num = ""; while (cursor < input.length && /[0-9\.]/.test(input[cursor])) num += input[cursor++];
            tokens.push({ type: "NUMBER", value: parseFloat(num) }); continue;
        }
        if (char === ':' && input[cursor+1] === '=') { tokens.push({type:"OPERATOR", value:":="}); cursor+=2; continue; }
        if (/[\+\-\*\/\=\<\>\;\{\}\(\)\.]/.test(char)) { tokens.push({ type: (char.match(/[\{\}\(\)]/)) ? "SYMBOL" : "OPERATOR", value: char }); cursor++; continue; }
        cursor++;
    }
    return tokens;
}