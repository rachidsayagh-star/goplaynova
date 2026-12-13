#!/usr/bin/env python3
"""Conservative JS minifier for GoPlayNova portal.js/site.js (Track B prep).

Strips comments and collapses whitespace only. No renaming, no AST
rewrites, strings/regex literals passed through byte-identical.
A newline is kept wherever removing it could change ASI semantics
(previous token can end a statement and the next is not a clear
continuation), so the output stays a faithful, checkable transform.
Usage: minify_js.py in.js out.js   (also importable: minify(src)->str)
"""
import re, sys

WORD = re.compile(r"[A-Za-z_$][A-Za-z0-9_$]*")
NUM = re.compile(r"(?:0[xX][0-9a-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)")
REGEX_PREV_PUNCT = set("=(:,[!&|?{};+-*%<>^~")
REGEX_PREV_WORD = {"return", "typeof", "case", "in", "of", "new",
                   "delete", "void", "instanceof", "do", "else"}
# next-token texts that clearly continue the previous expression
CONT = set(".,;)]}:?!&|+-*/%<>=^~")

def tokenize(src):
    toks, i, n = [], 0, len(src)
    prev = None  # (kind, text) of last emitted token
    pending_nl = False
    while i < n:
        c = src[i]
        if c in " \t\r\n\f\v":
            if c == "\n":
                pending_nl = True
            i += 1
            continue
        if src.startswith("//", i):
            j = src.find("\n", i)
            i = n if j < 0 else j
            continue
        if src.startswith("/*", i):
            j = src.find("*/", i + 2)
            assert j >= 0, "unterminated comment"
            if "\n" in src[i:j]:
                pending_nl = True
            i = j + 2
            continue
        if c in "'\"`":
            j = i + 1
            while j < n:
                if src[j] == "\\":
                    j += 2
                    continue
                if src[j] == c:
                    break
                j += 1
            assert j < n, "unterminated string"
            tok = ("str", src[i:j + 1]); i = j + 1
        elif c == "/" and (prev is None or
                           (prev[0] == "punct" and prev[1][-1] in REGEX_PREV_PUNCT) or
                           (prev[0] == "word" and prev[1] in REGEX_PREV_WORD)):
            j, in_class = i + 1, False
            while j < n:
                if src[j] == "\\":
                    j += 2; continue
                if src[j] == "[":
                    in_class = True
                elif src[j] == "]":
                    in_class = False
                elif src[j] == "/" and not in_class:
                    break
                elif src[j] == "\n":
                    raise AssertionError("newline in regex literal")
                j += 1
            assert j < n, "unterminated regex"
            j += 1
            while j < n and src[j].isalpha():
                j += 1
            tok = ("regex", src[i:j]); i = j
        elif c.isalpha() or c in "_$":
            m = WORD.match(src, i)
            tok = ("word", m.group()); i = m.end()
        elif c.isdigit() or (c == "." and i + 1 < n and src[i + 1].isdigit()):
            m = NUM.match(src, i)
            tok = ("num", m.group()); i = m.end()
        else:
            # longest punctuator we care about keeping glued
            three, two = src[i:i + 3], src[i:i + 2]
            if three in ("===", "!==", "...", "**=", "<<=", ">>=", ">>>"):
                tok = ("punct", three); i += 3
            elif two in ("==", "!=", "<=", ">=", "&&", "||", "++", "--",
                         "+=", "-=", "*=", "/=", "%=", "=>", "**", "<<",
                         ">>", "??", "?.", "&=", "|=", "^="):
                tok = ("punct", two); i += 2
            else:
                tok = ("punct", c); i += 1
        toks.append((tok[0], tok[1], pending_nl))
        pending_nl = False
        prev = tok
    return toks

def needs_space(a, b):
    ka, ta, kb, tb = a[0], a[1], b[0], b[1]
    if ka in ("word", "num") and kb in ("word", "num", "str", "regex"):
        return True
    if ka in ("str", "regex") and kb in ("word", "num"):
        return True
    if ta.endswith("+") and tb.startswith("+"):
        return True
    if ta.endswith("-") and tb.startswith("-"):
        return True
    if ta.endswith("/") and tb[:1] in ("*", "/"):
        return True
    if ta.endswith("<") and tb.startswith("!"):
        return True
    return False

def minify(src):
    toks = tokenize(src)
    out = []
    for idx, tok in enumerate(toks):
        if idx:
            prev = toks[idx - 1]
            # ASI guard: keep the newline when the previous token could
            # end a statement and this one is not an obvious continuation.
            prev_ends = (prev[0] in ("word", "num", "str", "regex") or
                         prev[1] in (")", "]", "}", "++", "--"))
            cont = tok[1][:1] in CONT or tok[1] in ("instanceof", "in")
            if tok[2] and prev_ends and not cont and prev[1] not in (";", "{", "}"):
                out.append("\n")
            elif needs_space(prev, tok):
                out.append(" ")
        out.append(tok[1])
    return "".join(out) + "\n"

if __name__ == "__main__":
    src = open(sys.argv[1], encoding="utf-8").read()
    open(sys.argv[2], "w", encoding="utf-8").write(minify(src))
    print(sys.argv[1], len(src.encode()), "->", sys.argv[2],
          len(minify(src).encode()))
