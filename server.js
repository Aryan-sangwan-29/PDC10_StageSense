const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const uploadFolder = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadFolder)) fs.mkdirSync(uploadFolder, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadFolder),
  filename: (req, file, cb) => {
    const safeName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '-');
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Please upload an image file.'));
  }
});

app.post('/api/upload', upload.single('venuePhoto'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose a photo.' });
  res.json({ photo: '/uploads/' + req.file.filename });
});

app.post('/api/layouts', async (req, res) => {
  try {
    const { name, eventType, guests, hallWidth, hallLength, items, photo } = req.body;
    if (!name || !eventType || !guests || !hallWidth || !hallLength || !Array.isArray(items)) {
      return res.status(400).json({ error: 'Please fill all required details.' });
    }
    const layout = await prisma.layout.create({
      data: {
        name,
        eventType,
        guests: Number(guests),
        hallWidth: Number(hallWidth),
        hallLength: Number(hallLength),
        items: JSON.stringify(items),
        photo: photo || null
      }
    });
    res.json({ id: layout.id, message: 'Layout saved.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not save layout.' });
  }
});

app.get('/api/layouts', async (req, res) => {
  try {
    const layouts = await prisma.layout.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(layouts.map(layout => ({
      ...layout,
      items: JSON.parse(layout.items)
    })));
  } catch (error) {
    res.status(500).json({ error: 'Could not load saved layouts.' });
  }
});

app.get('/api/layouts/:id', async (req, res) => {
  try {
    const layout = await prisma.layout.findUnique({ where: { id: Number(req.params.id) } });
    if (!layout) return res.status(404).json({ error: 'Layout not found.' });
    res.json({ ...layout, items: JSON.parse(layout.items) });
  } catch (error) {
    res.status(500).json({ error: 'Could not open layout.' });
  }
});

app.delete('/api/layouts/:id', async (req, res) => {
  try {
    await prisma.layout.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'Layout deleted.' });
  } catch (error) {
    res.status(404).json({ error: 'Layout not found.' });
  }
});

app.listen(PORT, () => {
  console.log(`StageSense is running at http://localhost:${PORT}`);
});
