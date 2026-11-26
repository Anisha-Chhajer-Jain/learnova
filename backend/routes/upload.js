const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

let uploadMiddleware = (req, res, next) => next();
try {
  const multer = require('multer');
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const uniqueName = Date.now() + '-' + file.originalname.replace(/\s+/g, '_');
      cb(null, uniqueName);
    },
  });
  uploadMiddleware = multer({ storage }).single('file');
} catch {
  // Multer not installed; fallback to base64 / json upload
}

// POST /api/uploads
router.post('/', uploadMiddleware, (req, res) => {
  if (req.file) {
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    return res.json({ url: fileUrl });
  }

  const { fileName, fileData } = req.body || {};
  if (fileName && fileData) {
    const base64Data = fileData.replace(/^data:[^;]+;base64,/, '');
    const uniqueName = `${Date.now()}-${fileName.replace(/\s+/g, '_')}`;
    const filePath = path.join(uploadDir, uniqueName);
    fs.writeFile(filePath, base64Data, 'base64', (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to save file' });
      }
      const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${uniqueName}`;
      return res.json({ url: fileUrl });
    });
    return;
  }

  return res.status(400).json({ error: 'No file uploaded' });
});

module.exports = router;
