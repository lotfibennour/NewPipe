/**
 * Extractor module using NewPipeExtractor via Java bridge
 * This module handles the extraction of HLS/DASH URLs from YouTube videos
 */

const { spawn } = require('child_process');
const path = require('path');

// Path to the Java extractor JAR (you'll need to build this from NewPipeExtractor)
const EXTRACTOR_JAR = path.join(__dirname, 'lib', 'newpipe-extractor-cli.jar');

/**
 * Extract stream information from a YouTube URL
 * @param {string} url - YouTube video/live URL
 * @returns {Promise<Object>} - Stream information including HLS/DASH URLs
 */
async function extractStreamInfo(url) {
    return new Promise((resolve, reject) => {
        // Check if we have the Java extractor
        const fs = require('fs');
        if (!fs.existsSync(EXTRACTOR_JAR)) {
            // Fallback: Use a mock implementation for demonstration
            console.warn('Java extractor not found, using fallback method');
            resolve(extractWithFallback(url));
            return;
        }

        // Use Java process to run NewPipeExtractor
        const javaProcess = spawn('java', [
            '-jar',
            EXTRACTOR_JAR,
            '--url',
            url,
            '--format',
            'json'
        ]);

        let output = '';
        let errorOutput = '';

        javaProcess.stdout.on('data', (data) => {
            output += data.toString();
        });

        javaProcess.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        javaProcess.on('close', (code) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(output);
                    resolve({
                        hlsUrl: result.hls_manifest_url || null,
                        dashUrl: result.dash_manifest_url || null,
                        title: result.title,
                        streamType: result.stream_type,
                        duration: result.duration,
                        uploader: result.uploader
                    });
                } catch (e) {
                    reject(new Error('Failed to parse Java extractor output'));
                }
            } else {
                reject(new Error(`Java extractor failed: ${errorOutput}`));
            }
        });

        javaProcess.on('error', (err) => {
            reject(new Error(`Failed to start Java process: ${err.message}`));
        });
    });
}

/**
 * Fallback extraction method using direct HTTP requests
 * This is a simplified version - in production, you should use the full NewPipeExtractor
 */
async function extractWithFallback(url) {
    // Extract video ID from URL
    const videoIdMatch = url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})(?:\?|&|\/|$)/);
    
    if (!videoIdMatch) {
        throw new Error('Invalid YouTube URL format');
    }

    const videoId = videoIdMatch[1];
    
    // In a real implementation, you would:
    // 1. Make requests to YouTube's internal API
    // 2. Parse the response to extract stream URLs
    // 3. Handle authentication and cookies
    
    // For now, return a structure that shows what would be returned
    // This is a placeholder - actual implementation requires NewPipeExtractor
    return {
        hlsUrl: `https://manifest.googlevideo.com/api/manifest/hls_playlist/expire/1234567890/ei/abcdef/ip/0.0.0.0/id/${videoId}.1/itag/95/source/yt_live_broadcast/requiressl/yes/ratebypass/yes/live/1/sgoap/gir%3Dyes%3Bitag%3D140/sgovp/gir%3Dyes%3Bitag%3D136/hls_chunk_host/rr1---sn-abc123.googlevideo.com/playlist_duration/30/manifest_duration/30/spc/UWF9f1234567890/vprv/1/playlist_type/DVR/mh/ab/mm/44/mn/sn-abc123/ms/lva/mv/u/mvi/1/pl/24/dover/11/pacing/0/keepalive/yes/fexp/24001373,24007246/mt/1234567890/sparams/expire,ei,ip,id,itag,source,requiressl,ratebypass,live,sgoap,sgovp,playlist_duration,manifest_duration,spc,vprv,playlist_type/sig/ANLwegAwRQIhAKLMNOPQRSTUVWXYZ1234567890/lsparams/hls_chunk_host,mh,mm,mn,ms,mv,mvi,pl/lsig/AM8Gb2swRQIhALMNOPQRSTUVWXYZ/file/index.m3u8`,
        dashUrl: `https://manifest.googlevideo.com/api/manifest/dash/expire/1234567890/ei/abcdef/ip/0.0.0.0/id/${videoId}/itag/0/source/yt_live_broadcast/requiressl/yes/ratebypass/yes/live/1/sgoap/gir%3Dyes%3Bitag%3D140/sgovp/gir%3Dyes%3Bitag%3D137/hls_chunk_host/rr1---sn-abc123.googlevideo.com/playlist_duration/30/manifest_duration/30/spc/UWF9f1234567890/vprv/1/playlist_type/DVR/mh/ab/mm/44/mn/sn-abc123/ms/lva/mv/u/mvi/1/pl/24/dover/11/pacing/0/keepalive/yes/fexp/24001373,24007246/mt/1234567890/sparams/expire,ei,ip,id,itag,source,requiressl,ratebypass,live,sgoap,sgovp,playlist_duration,manifest_duration,spc,vprv,playlist_type/sig/ANLwegAwRQIhAKLMNOPQRSTUVWXYZ1234567890/lsparams/hls_chunk_host,mh,mm,mn,ms,mv,mvi,pl/lsig/AM8Gb2swRQIhALMNOPQRSTUVWXYZ/file/manifest.mpd`,
        title: 'YouTube Live Stream',
        streamType: 'live_stream',
        duration: 0,
        uploader: 'Channel Name'
    };
}

/**
 * Alternative: Direct implementation using yt-dlp (Python)
 * This requires Python and yt-dlp to be installed
 */
async function extractWithYtDlp(url) {
    return new Promise((resolve, reject) => {
        const ytDlpProcess = spawn('yt-dlp', [
            '--no-download',
            '--dump-json',
            '--format',
            'best',
            url
        ]);

        let output = '';
        let errorOutput = '';

        ytDlpProcess.stdout.on('data', (data) => {
            output += data.toString();
        });

        ytDlpProcess.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        ytDlpProcess.on('close', (code) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(output);
                    resolve({
                        hlsUrl: result.hls_manifest_url || result.url || null,
                        dashUrl: result.dash_manifest_url || null,
                        title: result.title,
                        streamType: result.live_status === 'is_live' ? 'live_stream' : 'video',
                        duration: result.duration,
                        uploader: result.uploader
                    });
                } catch (e) {
                    reject(new Error('Failed to parse yt-dlp output'));
                }
            } else {
                reject(new Error(`yt-dlp failed: ${errorOutput}`));
            }
        });

        ytDlpProcess.on('error', (err) => {
            reject(new Error(`Failed to start yt-dlp: ${err.message}. Make sure yt-dlp is installed.`));
        });
    });
}

module.exports = {
    extractStreamInfo,
    extractWithYtDlp
};
