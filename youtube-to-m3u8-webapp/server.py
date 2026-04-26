#!/usr/bin/env python3
"""
YouTube Live to M3U8 Converter - Python Implementation
Uses yt-dlp to extract HLS/DASH URLs from YouTube videos/livestreams

This is an alternative implementation to the Node.js version.
It uses yt-dlp which internally uses similar extraction methods as NewPipeExtractor.
"""

import json
import re
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import subprocess


def extract_stream_info(youtube_url: str) -> dict:
    """
    Extract stream information from a YouTube URL using yt-dlp
    
    Args:
        youtube_url: YouTube video or live stream URL
        
    Returns:
        Dictionary containing HLS/DASH URLs and metadata
    """
    try:
        # Run yt-dlp to get video info in JSON format
        cmd = [
            'yt-dlp',
            '--no-download',
            '--dump-json',
            '--format',
            'best',
            '--no-warnings',
            youtube_url
        ]
        
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=30
        )
        
        if result.returncode != 0:
            raise Exception(f"yt-dlp error: {result.stderr}")
        
        info = json.loads(result.stdout)
        
        return {
            'success': True,
            'hlsUrl': info.get('hls_manifest_url') or info.get('url'),
            'dashUrl': info.get('dash_manifest_url'),
            'title': info.get('title', 'Unknown'),
            'streamType': 'live_stream' if info.get('live_status') == 'is_live' else 'video',
            'duration': info.get('duration', 0),
            'uploader': info.get('uploader', 'Unknown'),
            'thumbnail': info.get('thumbnail')
        }
        
    except subprocess.TimeoutExpired:
        raise Exception("Extraction timed out")
    except json.JSONDecodeError:
        raise Exception("Failed to parse yt-dlp output")
    except Exception as e:
        raise Exception(f"Extraction failed: {str(e)}")


def validate_youtube_url(url: str) -> bool:
    """Validate if the URL is a valid YouTube URL"""
    pattern = r'^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$'
    return bool(re.match(pattern, url))


class ConversionHandler(SimpleHTTPRequestHandler):
    """HTTP request handler for the conversion API"""
    
    def do_GET(self):
        """Handle GET requests"""
        parsed_path = urlparse(self.path)
        
        # API endpoint
        if parsed_path.path == '/api/convert':
            self.handle_convert(parsed_path)
        # Health check
        elif parsed_path.path == '/api/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({
                'status': 'ok',
                'service': 'YouTube to M3U8 Converter (Python)'
            }).encode())
        # Static files
        else:
            super().do_GET()
    
    def handle_convert(self, parsed_path):
        """Handle the /api/convert endpoint"""
        query_params = parse_qs(parsed_path.query)
        
        # Check if URL parameter exists
        if 'url' not in query_params:
            self.send_error_response(400, 'URL parameter is required')
            return
        
        youtube_url = query_params['url'][0]
        
        # Validate YouTube URL
        if not validate_youtube_url(youtube_url):
            self.send_error_response(400, 'Invalid YouTube URL')
            return
        
        try:
            print(f"Processing URL: {youtube_url}")
            
            # Extract stream information
            result = extract_stream_info(youtube_url)
            
            if not result.get('hlsUrl') and not result.get('dashUrl'):
                self.send_error_response(404, 'No HLS or DASH stream found')
                return
            
            # Send success response
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())
            
        except Exception as e:
            self.send_error_response(500, str(e))
    
    def send_error_response(self, status_code: int, message: str):
        """Send an error response"""
        self.send_response(status_code)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps({
            'success': False,
            'error': message
        }).encode())
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def log_message(self, format, *args):
        """Custom log format"""
        print(f"[{self.log_date_time_string()}] {args[0]}")


def main():
    """Main entry point"""
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    
    server = HTTPServer(('0.0.0.0', port), ConversionHandler)
    
    print(f"🎬 YouTube to M3U8 Converter (Python)")
    print(f"📡 Server running on http://localhost:{port}")
    print(f"🔌 API endpoint: http://localhost:{port}/api/convert?url=<YOUTUBE_URL>")
    print(f"\nPress Ctrl+C to stop the server\n")
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n👋 Shutting down server...")
        server.shutdown()


if __name__ == '__main__':
    # Check if yt-dlp is installed
    try:
        subprocess.run(['yt-dlp', '--version'], capture_output=True, check=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("❌ Error: yt-dlp is not installed or not in PATH")
        print("   Install it with: pip install yt-dlp")
        print("   Or: sudo apt install yt-dlp")
        sys.exit(1)
    
    main()
