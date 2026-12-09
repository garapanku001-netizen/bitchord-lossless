const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Ganti URL di bawah dengan alamat API/server musik FLAC milikmu
const UPSTREAM_API_URL = process.env.UPSTREAM_API_URL || 'https://contoh-api-musik-kamu.com';

// 1. Manifest Addon (Identitas & Kemampuan Hi-Res)
app.get(['/', '/manifest.json'], (req, res) => {
  res.json({
    id: 'com.custom.hires.lossless',
    name: 'Hi-Res Lossless Source',
    version: '1.0.0',
    description: 'Addon streaming audio FLAC Lossless & Hi-Res untuk BitChord',
    capabilities: ['search', 'isrc', 'stream'],
    audioQualities: ['LOSSLESS', 'HIRES_LOSSLESS'],
    supportedCodecs: ['FLAC', 'ALAC']
  });
});

// 2. Pencarian Lagu berdasarkan Judul/Artis
app.get('/search', async (req, res) => {
  const query = req.query.q || '';
  if (!query) return res.json({ tracks: [] });

  try {
    // Contoh pemanggilan ke API sumber lagu kamu
    // Sesuaikan struktur JSON ini dengan respons API sumber musik yang kamu pakai
    const response = await fetch(`${UPSTREAM_API_URL}/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();

    const tracks = (data.results || []).map((item) => ({
      id: String(item.id),
      title: item.title,
      artist: item.artist,
      album: item.album || '',
      durationMs: item.durationMs || 0,
      isrc: item.isrc || null,
      artworkUrl: item.cover || '',
      quality: 'HIRES_LOSSLESS',
      codec: 'FLAC',
      bitDepth: item.bitDepth || 24,
      sampleRate: item.sampleRate || 96000
    }));

    res.json({ tracks });
  } catch (error) {
    res.status(500).json({ tracks: [], error: 'Gagal mengambil data pencarian' });
  }
});

// 3. Pencocokan Otomatis lewat Kode ISRC (Agar lagu YouTube Music otomatis diganti versi FLAC)
app.get('/isrc/:code', async (req, res) => {
  const { code } = req.params;
  try {
    const response = await fetch(`${UPSTREAM_API_URL}/isrc/${encodeURIComponent(code)}`);
    const item = await response.json();

    if (!item || !item.id) return res.status(404).json({ track: null });

    res.json({
      track: {
        id: String(item.id),
        title: item.title,
        artist: item.artist,
        album: item.album || '',
        durationMs: item.durationMs || 0,
        isrc: code,
        quality: 'HIRES_LOSSLESS',
        codec: 'FLAC',
        bitDepth: item.bitDepth || 24,
        sampleRate: item.sampleRate || 96000
      }
    });
  } catch (error) {
    res.status(404).json({ track: null });
  }
});

// 4. Endpoint Pengambil Link Audio FLAC Direct Stream
app.get('/stream/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const response = await fetch(`${UPSTREAM_API_URL}/stream/${encodeURIComponent(id)}`);
    const streamData = await response.json();

    res.json({
      url: streamData.directFlacUrl, // Harus berupa link langsung ke file .flac / stream audio
      mimeType: 'audio/flac',
      codec: 'FLAC',
      quality: 'HIRES_LOSSLESS',
      bitDepth: streamData.bitDepth || 24,
      sampleRate: streamData.sampleRate || 96000
    });
  } catch (error) {
    res.status(500).json({ error: 'Gagal memuat stream Hi-Res' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Addon berjalan di port ${PORT}`));

module.exports = app;
