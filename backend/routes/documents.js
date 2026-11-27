const express = require('express');
const router = express.Router();
const Document = require('../models/Document');

// GET /api/documents - List documents
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId;
    const filter = userId ? { userId } : {};
    const documents = await Document.find(filter).sort({ createdAt: -1 });
    return res.json({ documents });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// POST /api/documents - Save document
router.post('/', async (req, res) => {
  try {
    const { title, originalName, fileUrl, fileSize, fileType, subject, extractedText, summary, userId } = req.body;
    if (!title || !fileUrl) {
      return res.status(400).json({ error: 'Title and fileUrl are required' });
    }
    const doc = new Document({
      title: title.trim(),
      originalName: originalName || title,
      fileUrl,
      fileSize: fileSize || '1.5 MB',
      fileType: fileType || 'pdf',
      subject: subject || 'General',
      extractedText: extractedText || '',
      summary: summary || '',
      userId: userId || 'workspace',
    });
    await doc.save();
    return res.status(201).json({ document: doc });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to create document' });
  }
});

// DELETE /api/documents/:id
router.delete('/:id', async (req, res) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    return res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to delete document' });
  }
});

module.exports = router;
