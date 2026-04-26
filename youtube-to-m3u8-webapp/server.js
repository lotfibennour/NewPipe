const express = require('express');
const cors = require('cors');
const path = require('path');
const { extractStreamInfo } = require('./extractor');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint to convert YouTube URL to M3U8
app.get('/api/convert', async (req, res) => {
    const { url } = req.query;

    if (!url) {
        return res.status(400).json({
            success: false,
            error: 'URL parameter is required'
        });
    }

    // Validate YouTube URL
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
    if (!youtubeRegex.test(url)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid YouTube URL'
        });
    }

    try {
        console.log(`Processing URL: ${url}`);
        
        // Extract stream information using NewPipeExtractor
        const result = await extractStreamInfo(url);

        if (!result.hlsUrl && !result.dashUrl) {
            return res.status(404).json({
                success: false,
                error: 'No HLS or DASH stream found for this video'
            });
        }

        res.json({
            success: true,
            hlsUrl: result.hlsUrl || null,
            dashUrl: result.dashUrl || null,
            title: result.title,
            streamType: result.streamType,
            duration: result.duration,
            uploader: result.uploader
        });

    } catch (error) {
        console.error('Error extracting stream info:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to extract stream information'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`YouTube to M3U8 Converter server running on http://localhost:${PORT}`);
    console.log(`API endpoint: http://localhost:${PORT}/api/convert?url=<YOUTUBE_URL>`);
});
