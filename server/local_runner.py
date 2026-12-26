#!/usr/bin/env python3
"""
THEODORO CODE LAB — Ponte Local Nativa Opcional (127.0.0.1)
Permite compilacao e execucao nativa local (OpenJDK 21 javac/java, CPython 3, GCC/G++)
quando executada voluntariamente pelo usuario no computador desktop.

Seguranca:
- Escuta EXCLUSIVAMENTE em 127.0.0.1 (nunca exposta em rede externa).
- Executa em diretorio temporario efemero excluido ao final de cada execucao.
- Usa shell=False (sem interpolacao de comandos), timeout de 8s e teto de 200 KB de saida.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = "127.0.0.1"
PORT = 47821
TIMEOUT_SECONDS = 8
MAX_OUTPUT_CHARS = 200_000


def detect_version(cmd: list[str]) -> str | None:
    try:
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            timeout=3,
            shell=False,
        )
        first_line = (proc.stdout or "").strip().splitlines()
        return first_line[0] if first_line else "disponivel"
    except Exception:
        return None


def get_capabilities() -> dict:
    runtimes = {}
    py_ver = detect_version([sys.executable, "--version"])
    if py_ver:
        runtimes["python"] = {"available": True, "version": py_ver, "command": sys.executable}

    if shutil.which("javac") and shutil.which("java"):
        java_ver = detect_version(["java", "-version"])
        runtimes["java"] = {"available": True, "version": java_ver or "OpenJDK", "command": "javac + java"}

    if shutil.which("gcc"):
        gcc_ver = detect_version(["gcc", "--version"])
        runtimes["c"] = {"available": True, "version": gcc_ver or "gcc", "command": "gcc"}

    if shutil.which("g++"):
        gpp_ver = detect_version(["g++", "--version"])
        runtimes["cpp"] = {"available": True, "version": gpp_ver or "g++", "command": "g++"}

    return {"status": "ok", "host": HOST, "port": PORT, "runtimes": runtimes}


def truncate_out(text: str) -> str:
    if len(text) > MAX_OUTPUT_CHARS:
        return text[:MAX_OUTPUT_CHARS] + "\n[AVISO] Saida truncada em 200 KB.\n"
    return text


def extract_diagnostics(stderr: str) -> list[dict]:
    diags = []
    for line in stderr.splitlines():
        m = re.search(r":(\d+):", line) or re.search(r"line\s+(\d+)", line, re.IGNORECASE)
        if m:
            diags.append({"line": max(1, int(m.group(1))), "column": 1, "message": line.strip(), "severity": "error"})
            if len(diags) >= 5:
                break
    return diags


def execute_native(language: str, code: str, file_name: str, stdin_text: str) -> dict:
    started = time.perf_counter()
    with tempfile.TemporaryDirectory(prefix="tclab_") as tmpdir:
        try:
            if language == "python":
                src_path = os.path.join(tmpdir, "main.py")
                with open(src_path, "w", encoding="utf-8") as f:
                    f.write(code)
                proc = subprocess.run(
                    [sys.executable, "-I", src_path],
                    input=stdin_text,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=TIMEOUT_SECONDS,
                    cwd=tmpdir,
                    shell=False,
                )
                return {
                    "status": "ok" if proc.returncode == 0 else "error",
                    "exitCode": proc.returncode,
                    "durationMs": int((time.perf_counter() - started) * 1000),
                    "engineLabel": f"CPython Nativo ({sys.version.split()[0]})",
                    "stdout": truncate_out(proc.stdout),
                    "stderr": truncate_out(proc.stderr),
                    "diagnostics": extract_diagnostics(proc.stderr),
                }

            if language == "java":
                m = re.search(r"public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)", code)
                class_name = m.group(1) if m else "Main"
                src_path = os.path.join(tmpdir, f"{class_name}.java")
                with open(src_path, "w", encoding="utf-8") as f:
                    f.write(code)
                comp = subprocess.run(
                    ["javac", "-encoding", "UTF-8", src_path],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=TIMEOUT_SECONDS,
                    cwd=tmpdir,
                    shell=False,
                )
                if comp.returncode != 0:
                    return {
                        "status": "error",
                        "exitCode": comp.returncode,
                        "durationMs": int((time.perf_counter() - started) * 1000),
                        "engineLabel": "OpenJDK Nativo (javac)",
                        "stdout": "",
                        "stderr": truncate_out(comp.stderr),
                        "compileOutput": "[javac] Falha de compilacao.\n",
                        "diagnostics": extract_diagnostics(comp.stderr),
                    }
                proc = subprocess.run(
                    ["java", "-Xmx128m", "-cp", tmpdir, class_name],
                    input=stdin_text,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=TIMEOUT_SECONDS,
                    cwd=tmpdir,
                    shell=False,
                )
                return {
                    "status": "ok" if proc.returncode == 0 else "error",
                    "exitCode": proc.returncode,
                    "durationMs": int((time.perf_counter() - started) * 1000),
                    "engineLabel": "OpenJDK Nativo (javac + java)",
                    "stdout": truncate_out(proc.stdout),
                    "stderr": truncate_out(proc.stderr),
                    "compileOutput": f"[javac] {class_name}.java compilado com sucesso.\n",
                    "diagnostics": extract_diagnostics(proc.stderr),
                }

            if language in ("c", "cpp"):
                compiler = "gcc" if language == "c" else "g++"
                if not shutil.which(compiler):
                    return {
                        "status": "error",
                        "exitCode": 1,
                        "durationMs": 0,
                        "engineLabel": f"{compiler} (nao instalado)",
                        "stdout": "",
                        "stderr": f"Compilador nativo '{compiler}' nao encontrado no sistema. Use a engine offline JSCPP.",
                        "diagnostics": [],
                    }
                ext = ".c" if language == "c" else ".cpp"
                src_path = os.path.join(tmpdir, f"main{ext}")
                bin_path = os.path.join(tmpdir, "program.exe" if os.name == "nt" else "program")
                with open(src_path, "w", encoding="utf-8") as f:
                    f.write(code)
                comp = subprocess.run(
                    [compiler, src_path, "-o", bin_path, "-lm"],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=TIMEOUT_SECONDS,
                    cwd=tmpdir,
                    shell=False,
                )
                if comp.returncode != 0:
                    return {
                        "status": "error",
                        "exitCode": comp.returncode,
                        "durationMs": int((time.perf_counter() - started) * 1000),
                        "engineLabel": f"{compiler} Nativo",
                        "stdout": "",
                        "stderr": truncate_out(comp.stderr),
                        "diagnostics": extract_diagnostics(comp.stderr),
                    }
                proc = subprocess.run(
                    [bin_path],
                    input=stdin_text,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=TIMEOUT_SECONDS,
                    cwd=tmpdir,
                    shell=False,
                )
                return {
                    "status": "ok" if proc.returncode == 0 else "error",
                    "exitCode": proc.returncode,
                    "durationMs": int((time.perf_counter() - started) * 1000),
                    "engineLabel": f"{compiler} Nativo",
                    "stdout": truncate_out(proc.stdout),
                    "stderr": truncate_out(proc.stderr),
                    "diagnostics": extract_diagnostics(proc.stderr),
                }

            return {
                "status": "error",
                "exitCode": 1,
                "durationMs": 0,
                "engineLabel": "Ponte Local",
                "stdout": "",
                "stderr": f"Linguagem '{language}' nao suportada pela Ponte Local.",
                "diagnostics": [],
            }
        except subprocess.TimeoutExpired:
            return {
                "status": "timeout",
                "exitCode": 124,
                "durationMs": int((time.perf_counter() - started) * 1000),
                "engineLabel": f"Ponte Local ({language})",
                "stdout": "",
                "stderr": f"Execucao nativa interrompida por limite de tempo ({TIMEOUT_SECONDS}s).\n",
                "diagnostics": [{"line": 1, "column": 1, "message": "Timeout de execucao nativa", "severity": "error"}],
            }


class BridgeHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:
        self._send_json(200, {"ok": True})

    def do_GET(self) -> None:
        if self.path == "/api/health":
            self._send_json(200, get_capabilities())
            return
        self._send_json(404, {"error": "Endpoint nao encontrado"})

    def do_POST(self) -> None:
        if self.path != "/api/run":
            self._send_json(404, {"error": "Endpoint nao encontrado"})
            return
        length = int(self.headers.get("Content-Length", "0"))
        if length > 512_000:
            self._send_json(413, {"error": "Codigo excede limite de 512 KB"})
            return
        body = json.loads(self.rfile.read(length).decode("utf-8"))
        res = execute_native(
            language=str(body.get("language", "")),
            code=str(body.get("code", "")),
            file_name=str(body.get("fileName", "main")),
            stdin_text=str(body.get("stdin", "")),
        )
        self._send_json(200, res)

    def log_message(self, format: str, *args) -> None:
        return


if __name__ == "__main__":
    caps = get_capabilities()
    print(f"[Theodoro Code Lab] Ponte Local Nativa ativa em http://{HOST}:{PORT}")
    print("[Runtimes detectados]:", ", ".join(caps["runtimes"].keys()) or "nenhum")
    server = HTTPServer((HOST, PORT), BridgeHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[Theodoro Code Lab] Ponte Local encerrada.")
