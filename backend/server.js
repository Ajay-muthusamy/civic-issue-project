require('dotenv').config();
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 3000;
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });


const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

app.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const filePath = req.file.path;

  try {
    let classification = 'unknown';
    const lowerName = req.file.originalname.toLowerCase();

    if (lowerName.includes('road')) classification = 'road';
    else if (lowerName.includes('light')) classification = 'light';

    const contacts = {
      road: process.env.ROAD_EMAIL,
      light: process.env.LIGHT_EMAIL,
      unknown: process.env.GENERAL_EMAIL
    };

    const toEmail = contacts[classification];

 
    const location = req.body.location || 'Location not provided';

   
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: toEmail,
      subject: `🚨 New Issue Reported — ${classification.toUpperCase()}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333;">
          <h2 style="color:#d9534f;">🚧 Issue Reported</h2>
          <p><strong>Category:</strong> ${classification}</p>
          <p><strong>Reported Location:</strong> ${location}</p>
          <p>Please find the attached image of the reported issue.</p>
          <hr>
          <p style="font-size:12px; color:#888;">This is an automated report sent from the Issue Reporting System.</p>
        </div>
      `,
      attachments: [{ filename: req.file.originalname, path: filePath }]
    };

    await transporter.sendMail(mailOptions);
    fs.unlinkSync(filePath);

    res.json({ success: true, classification, sentTo: toEmail, location });
  } catch (err) {
    console.error(err);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
