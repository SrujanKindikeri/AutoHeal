#!/usr/bin/env python3
"""
MovieFlow - Unified Single-Command Application Runner
Runs both Backend (Daphne ASGI :8000) and Frontend (Next.js :3000)
together with port management, automatic recovery, live logs, and clean shutdown.
"""

import os
import sys
import time
import signal
import shutil
import socket
import subprocess
import threading
from pathlib import Path

# Enable ANSI colors on Windows console
if sys.platform == "win32":
    os.system("color")
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

# ANSI Color codes
CYAN = "\033[96m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
BOLD = "\033[1m"
DIM = "\033[2m"
RESET = "\033[0m"


def find_directories():
    """Locate backend and frontend directories relative to current working directory or script location."""
    search_roots = [
        Path.cwd(),
        Path(__file__).resolve().parent,
        Path.cwd() / "MultiFlow",
        Path(__file__).resolve().parent / "MultiFlow",
        Path.cwd().parent,
    ]

    backend_dir = None
    frontend_dir = None

    for root in search_roots:
        b_candidate = root / "backend"
        f_candidate = root / "frontend"
        if b_candidate.exists() and (b_candidate / "manage.py").exists() and not backend_dir:
            backend_dir = b_candidate.resolve()
        if f_candidate.exists() and (f_candidate / "package.json").exists() and not frontend_dir:
            frontend_dir = f_candidate.resolve()
        if backend_dir and frontend_dir:
            break

    if not backend_dir or not frontend_dir:
        print(f"{RED}[ERROR] Could not locate backend and frontend directories.{RESET}", flush=True)
        print(f"Searched in: {[str(r) for r in search_roots]}", flush=True)
        sys.exit(1)

    return backend_dir, frontend_dir


def find_python(backend_dir: Path) -> str:
    """Find the best Python executable (preferring venv inside backend)."""
    candidates = [
        backend_dir / "venv" / "Scripts" / "python.exe",
        backend_dir / "venv" / "bin" / "python",
        backend_dir.parent / "venv" / "Scripts" / "python.exe",
        backend_dir.parent / "venv" / "bin" / "python",
        Path(sys.executable),
    ]

    for c in candidates:
        if c.exists() and os.access(c, os.X_OK):
            return str(c)

    return sys.executable


def find_npm() -> str:
    """Find npm executable on the system."""
    npm = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm:
        print(f"{RED}[ERROR] 'npm' was not found in PATH. Please install Node.js.{RESET}", flush=True)
        sys.exit(1)
    return npm


def is_port_in_use(port: int) -> bool:
    """Check if a TCP port is in use."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


def free_port(port: int):
    """Terminate any process holding a specific port on Windows / Linux."""
    if not is_port_in_use(port):
        return

    print(f"{YELLOW}[PORT] Port {port} is occupied. Freeing it...{RESET}", flush=True)
    if sys.platform == "win32":
        try:
            cmd = f"$conn = Get-NetTCPConnection -LocalPort {port} -ErrorAction SilentlyContinue; if ($conn) {{ Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue }}"
            subprocess.run(["powershell", "-NoProfile", "-Command", cmd], capture_output=True, timeout=5)
            time.sleep(1)
        except Exception:
            pass
    else:
        try:
            subprocess.run(f"fuser -k {port}/tcp", shell=True, capture_output=True, timeout=5)
            time.sleep(1)
        except Exception:
            pass


def print_banner(backend_url: str, frontend_url: str):
    """Print the launch banner."""
    print(flush=True)
    print(f"{CYAN}{BOLD}{'═' * 64}{RESET}", flush=True)
    print(f"{CYAN}{BOLD}   🎬 MovieFlow — All-In-One Application Runner{RESET}", flush=True)
    print(f"{CYAN}{BOLD}{'═' * 64}{RESET}", flush=True)
    print(f"   {GREEN}▶ Frontend UI  :{RESET} {BOLD}{frontend_url}{RESET}", flush=True)
    print(f"   {CYAN}▶ Backend API  :{RESET} {BOLD}{backend_url}{RESET}", flush=True)
    print(f"   {YELLOW}▶ Press Ctrl+C :{RESET} {DIM}Gracefully stop both services{RESET}", flush=True)
    print(f"{CYAN}{BOLD}{'═' * 64}{RESET}", flush=True)
    print(flush=True)


def stream_output(pipe, prefix: str, color: str):
    """Read lines from subprocess pipe and print with colored prefix."""
    try:
        for line in iter(pipe.readline, ""):
            if not line:
                break
            text = line.rstrip()
            if text:
                print(f"{color}{prefix}{RESET} {text}", flush=True)
    except Exception:
        pass
    finally:
        try:
            pipe.close()
        except Exception:
            pass


def start_backend(python_exe: str, backend_dir: Path):
    """Spawn the Daphne ASGI server."""
    cmd = [
        python_exe,
        "-m",
        "daphne",
        "-b",
        "0.0.0.0",
        "-p",
        "8000",
        "movieflow.asgi:application",
    ]
    proc = subprocess.Popen(
        cmd,
        cwd=str(backend_dir),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    t = threading.Thread(
        target=stream_output,
        args=(proc.stdout, "[BACKEND ]", CYAN),
        daemon=True,
    )
    t.start()
    return proc


def start_frontend(npm_exe: str, frontend_dir: Path):
    """Spawn the Next.js dev server."""
    cmd = [npm_exe, "run", "dev"]
    proc = subprocess.Popen(
        cmd,
        cwd=str(frontend_dir),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    t = threading.Thread(
        target=stream_output,
        args=(proc.stdout, "[FRONTEND]", GREEN),
        daemon=True,
    )
    t.start()
    return proc


def main():
    backend_dir, frontend_dir = find_directories()
    python_exe = find_python(backend_dir)
    npm_exe = find_npm()

    print(f"{DIM}[INIT] Backend : {backend_dir}{RESET}", flush=True)
    print(f"{DIM}[INIT] Frontend: {frontend_dir}{RESET}", flush=True)
    print(f"{DIM}[INIT] Python  : {python_exe}{RESET}", flush=True)
    print(f"{DIM}[INIT] NPM     : {npm_exe}{RESET}", flush=True)

    # Free ports 8000 and 3000 if occupied
    free_port(8000)
    free_port(3000)

    # Run DB migrations
    print(f"{YELLOW}[DATABASE] Checking database migrations...{RESET}", flush=True)
    try:
        subprocess.run(
            [python_exe, "manage.py", "migrate", "--noinput"],
            cwd=str(backend_dir),
            check=True,
            capture_output=True,
            text=True,
            timeout=30,
        )
        print(f"{GREEN}[DATABASE] Migrations up to date.{RESET}", flush=True)
    except Exception as e:
        print(f"{YELLOW}[DATABASE] Notice: Migration check returned: {e}{RESET}", flush=True)

    print_banner("http://localhost:8000", "http://localhost:3000")

    is_shutting_down = False
    backend_proc = start_backend(python_exe, backend_dir)
    frontend_proc = start_frontend(npm_exe, frontend_dir)

    def cleanup():
        nonlocal is_shutting_down
        if is_shutting_down:
            return
        is_shutting_down = True
        print(f"\n{YELLOW}[SHUTDOWN] Stopping MovieFlow services...{RESET}", flush=True)

        if frontend_proc and frontend_proc.poll() is None:
            if sys.platform == "win32":
                subprocess.run(f"taskkill /F /T /PID {frontend_proc.pid}", shell=True, capture_output=True)
            else:
                frontend_proc.terminate()

        if backend_proc and backend_proc.poll() is None:
            if sys.platform == "win32":
                subprocess.run(f"taskkill /F /T /PID {backend_proc.pid}", shell=True, capture_output=True)
            else:
                backend_proc.terminate()

        free_port(8000)
        free_port(3000)
        print(f"{GREEN}[SHUTDOWN] All MovieFlow services stopped cleanly. Goodbye!{RESET}", flush=True)

    def sig_handler(sig, frame):
        cleanup()
        sys.exit(0)

    try:
        signal.signal(signal.SIGINT, sig_handler)
        if hasattr(signal, "SIGTERM"):
            signal.signal(signal.SIGTERM, sig_handler)
    except (ValueError, AttributeError):
        pass

    try:
        while not is_shutting_down:
            time.sleep(1)

            # Auto-recovery: If Daphne unexpectedly exits, restart it
            if not is_shutting_down and backend_proc.poll() is not None:
                code = backend_proc.poll()
                print(f"{YELLOW}[BACKEND] Process exited ({code}). Restarting backend server...{RESET}", flush=True)
                free_port(8000)
                time.sleep(1)
                backend_proc = start_backend(python_exe, backend_dir)

            # Auto-recovery: If Next.js unexpectedly exits, restart it
            if not is_shutting_down and frontend_proc.poll() is not None:
                code = frontend_proc.poll()
                print(f"{YELLOW}[FRONTEND] Process exited ({code}). Restarting frontend server...{RESET}", flush=True)
                free_port(3000)
                time.sleep(1)
                frontend_proc = start_frontend(npm_exe, frontend_dir)

    except KeyboardInterrupt:
        pass
    finally:
        cleanup()


if __name__ == "__main__":
    main()
