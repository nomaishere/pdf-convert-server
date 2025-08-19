const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const { exec } = require('child_process')

const pdf2html = require('pdf2html');


const app = express();
const PORT = 5000;

// Enable CORS
app.use(cors());

// Configure multer for PDF uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (path.extname(file.originalname).toLowerCase() === '.pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'));
        }
    }
});

// Status
app.get('/api/status', (req, res) => {
    res.json({ message: 'Server is activating now' });
});

// PDF to HTML conversion endpoint
app.post('/api/convert', upload.single('pdf'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    const filePath = req.file.path;
    console.log("[API/CONVERT] filePath is : " + filePath)

    try {
        // Convert PDF to HTML
        exec(`pdf2htmlEX --zoom 1.3 --dest-dir uploads ${filePath} `, (error, stdout, stderr) => {
            console.log(stdout);
            console.log(stderr);
            if (error !== null) {
                console.log(`exec error: ${error}`);
            }

            const convertedHtmlPath = filePath.replace(/.pdf$/, '.html')
            console.log("[API/CONVERT]: " + convertedHtmlPath)

            res.sendFile(path.join(__dirname, convertedHtmlPath), (err) => {
                console.log("[API/CONVERT]: Success to send converted HTML. Cleanup temp files.")
                fs.unlinkSync(filePath);
                fs.unlinkSync(convertedHtmlPath);
            })
        });


    } catch (error) {
        // Clean up the uploaded file on error
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        console.error('PDF conversion error:', error);
        res.status(500).json({
            error: 'Failed to convert PDF to HTML',
            details: error.message
        });
    }
});

// PDF to Plain Text conversion endpoint
app.post('/api/convert-to-text', upload.single('pdf'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    const filePath = req.file.path;
    console.log("[API/CONVERT] filePath is : " + filePath)

    try {
        const text = await pdf2html.text(filePath);
        fs.unlinkSync(filePath);

        res.json({ text: text })

    } catch (error) {
        // Clean up the uploaded file on error
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        console.error('PDF conversion error:', error);
        res.status(500).json({
            error: 'Failed to convert PDF to Text',
            details: error.message
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});