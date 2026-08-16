"""
Voice for All - Phase 11 Local HTTP Test Server
------------------------------------------------
Simple, zero-dependency HTTP server built using Python's standard library.
Used to verify local Wi-Fi / Hotspot connectivity between Android (Redmi K50i)
and Windows Laptop before establishing device communication.
"""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import socket
import sys


def get_local_ip() -> str:
    """Detects active local IPv4 address connected to the hotspot/router."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # Connect to gateway or external probe to resolve outbound interface
        s.connect(("10.170.111.133", 80))
        ip = s.getsockname()[0]
    except Exception:
        try:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
        except Exception:
            ip = "127.0.0.1"
    finally:
        s.close()
    return ip


class VoiceForAllTestHandler(BaseHTTPRequestHandler):
    """Handles HTTP GET requests for connectivity verification."""

    protocol_version = "HTTP/1.1"

    # Suppress default noisy stderr logging in favor of clean format
    def log_message(self, format: str, *args) -> None:
        pass

    def do_GET(self) -> None:
        client_ip = self.client_address[0]
        path = self.path.split("?")[0]  # Strip query params if any
        self.close_connection = True

        if path == "/test":
            response_body = "VOICE FOR ALL - CONNECTION SUCCESSFUL".encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(response_body)))
            self.send_header("Connection", "close")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(response_body)

            print(f"\n[HTTP] GET /test", flush=True)
            print(f"[HTTP] Status: 200", flush=True)
            print(f"[HTTP] Client: {client_ip}", flush=True)

        elif path == "/api/status":
            payload = {
                "success": True,
                "project": "Voice for All",
                "device": "laptop",
                "status": "online",
            }
            response_body = json.dumps(payload, indent=4).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(response_body)))
            self.send_header("Connection", "close")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(response_body)

            print(f"\n[HTTP] GET /api/status", flush=True)
            print(f"[HTTP] Status: 200", flush=True)
            print(f"[HTTP] Client: {client_ip}", flush=True)

        else:
            response_body = b"404 Not Found"
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(response_body)))
            self.send_header("Connection", "close")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(response_body)

            print(f"\n[HTTP] GET {path}", flush=True)
            print(f"[HTTP] Status: 404 (Not Found)", flush=True)
            print(f"[HTTP] Client: {client_ip}", flush=True)


def run_server(host: str = "0.0.0.0", port: int = 8000) -> None:
    """Starts the multi-threaded HTTP server on the specified host and port."""
    local_ip = get_local_ip()

    server_address = (host, port)
    httpd = ThreadingHTTPServer(server_address, VoiceForAllTestHandler)
    httpd.daemon_threads = True

    print("========================================", flush=True)
    print("       VOICE FOR ALL TEST SERVER        ", flush=True)
    print("========================================", flush=True)
    print(f"\nServer:", flush=True)
    print(f"{host}:{port}", flush=True)
    print(f"\nLaptop IP:", flush=True)
    print(f"{local_ip}", flush=True)
    print(f"\nTest URL:", flush=True)
    print(f"http://{local_ip}:{port}/test", flush=True)
    print(f"\nStatus URL:", flush=True)
    print(f"http://{local_ip}:{port}/api/status", flush=True)
    print("\nWaiting for connection...", flush=True)
    print("(Press Ctrl+C to stop server)\n", flush=True)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n\nServer stopped by user.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    run_server()
