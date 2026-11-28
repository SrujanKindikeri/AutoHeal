#!/usr/bin/env python3
"""
MovieFlow - Unified Single-Command Application Runner
Runs both Backend (Daphne ASGI :8000) and Frontend (Next.js :3000)
together with port management, live logs, and clean shutdown.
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
        print(f"{RED}[ERROR] Could not locate backend and frontend directories.{RESET}")
        print(f"Searched in: {[str(r) for r in search_roots]}")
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
        print(f"{RED}[ERROR] 'npm' was not found in PATH. Please install Node.js.{RESET}")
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

    print(f"{YELLOW}[PORT] Port {port} is occupied. Freeing it...{RESET}")
    if sys.platform == "win32":
        try:
            # Use PowerShell to find and stop owning process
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
    print()
    print(f"{CYAN}{BOLD}{'═' * 64}{RESET}")
    print(f"{CYAN}{BOLD}   🎬 MovieFlow — All-In-One Application Runner{RESET}")
    print(f"{CYAN}{BOLD}{'═' * 64}{RESET}")
    print(f"   {GREEN}▶ Frontend UI  :{RESET} {BOLD}{frontend_url}{RESET}")
    print(f"   {CYAN}▶ Backend API  :{RESET} {BOLD}{backend_url}{RESET}")
    print(f"   {YELLOW}▶ Press Ctrl+C :{RESET} {DIM}Gracefully stop both services{RESET}")
    print(f"{CYAN}{BOLD}{'═' * 64}{RESET}")
    print()


def stream_output(pipe, prefix: str, color: str):
    """Read lines from subprocess pipe and print with colored prefix."""
    try:
        for line in iter(pipe.readline, ""):
            if not line:
                break
            text = line.rstrip()
            if text:
                print(f"{color}{prefix}{RESET} {text}")
    except Exception:
        pass
    finally:
        try:
            pipe.close()
        except Exception:
            pass


def main():
    backend_dir, frontend_dir = find_directories()
    python_exe = find_python(backend_dir)
    npm_exe = find_npm()

    print(f"{DIM}[INIT] Backend : {backend_dir}{RESET}")
    print(f"{DIM}[INIT] Frontend: {frontend_dir}{RESET}")
    print(f"{DIM}[INIT] Python  : {python_exe}{RESET}")
    print(f"{DIM}[INIT] NPM     : {npm_exe}{RESET}")

    # Free ports 8000 and 3000 if occupied
    free_port(8000)
    free_port(3000)

    # Run DB migrations
    print(f"{YELLOW}[DATABASE] Checking database migrations...{RESET}")
    try:
        subprocess.run(
            [python_exe, "manage.py", "migrate", "--noinput"],
            cwd=str(backend_dir),
            check=True,
            capture_output=True,
            text=True,
            timeout=30,
        )
        print(f"{GREEN}[DATABASE] Migrations up to date.{RESET}")
    except Exception as e:
        print(f"{YELLOW}[DATABASE] Notice: Migration check returned: {e}{RESET}")

    print_banner("http://localhost:8000", "http://localhost:3000")

    # Launch Backend (Daphne ASGI Server)
    backend_cmd = [
        python_exe,
        "-m",
        "daphne",
        "-b",
        "0.0.0.0",
        "-p",
        "8000",
        "movieflow.asgi:application",
    ]

    backend_proc = subprocess.Popen(
        backend_cmd,
        cwd=str(backend_dir),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    # Launch Frontend (Next.js dev server on port 3000)
    frontend_cmd = [npm_exe, "run", "dev"]
    frontend_proc = subprocess.Popen(
        frontend_cmd,
        cwd=str(frontend_dir),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    # Start output streaming threads
    t_backend = threading.Thread(
        target=stream_output,
        args=(backend_proc.stdout, "[BACKEND ]", CYAN),
        daemon=True,
    )
    t_frontend = threading.Thread(
        target=stream_output,
        args=(frontend_proc.stdout, "[FRONTEND]", GREEN),
        daemon=True,
    )
    t_backend.start()
    t_frontend.start()

    def cleanup():
        print(f"\n{YELLOW}[SHUTDOWN] Stopping MovieFlow services...{RESET}")

        # Terminate frontend
        if frontend_proc.poll() is None:
            if sys.platform == "win32":
                subprocess.run(f"taskkill /F /T /PID {frontend_proc.pid}", shell=True, capture_output=True)
            else:
                frontend_proc.terminate()

        # Terminate backend
        if backend_proc.poll() is None:
            if sys.platform == "win32":
                subprocess.run(f"taskkill /F /T /PID {backend_proc.pid}", shell=True, capture_output=True)
            else:
                backend_proc.terminate()

        free_port(8000)
        free_port(3000)
        print(f"{GREEN}[SHUTDOWN] All MovieFlow services stopped cleanly. Goodbye!{RESET}")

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
        while True:
            # Check if any process exited prematurely
            b_code = backend_proc.poll()
            f_code = frontend_proc.poll()

            if b_code is not None:
                print(f"{RED}[BACKEND] Process exited with code {b_code}.{RESET}")
                break
            if f_code is not None:
                print(f"{RED}[FRONTEND] Process exited with code {f_code}.{RESET}")
                break

            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        cleanup()


if __name__ == "__main__":
    main()
