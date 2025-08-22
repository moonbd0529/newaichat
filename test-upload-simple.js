import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testSimpleUpload() {
  try {
    console.log('Testing simple file upload...');
    
    // Create a test image file
    const testImagePath = path.join(__dirname, 'test-image.jpg');
    
    // Check if test image exists, if not create a dummy one
    if (!fs.existsSync(testImagePath)) {
      console.log('Creating dummy JPEG file...');
      const dummyJpeg = Buffer.from([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
        0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
        0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
        0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
        0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
        0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
        0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
        0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x01,
        0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
        0xFF, 0xC4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x08, 0xFF, 0xC4,
        0x00, 0x14, 0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xDA, 0x00, 0x0C,
        0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3F, 0x00, 0x8F, 0x00,
        0xFF, 0xD9
      ]);
      fs.writeFileSync(testImagePath, dummyJpeg);
    }
    
    console.log('Test image path:', testImagePath);
    console.log('File exists:', fs.existsSync(testImagePath));
    console.log('File size:', fs.statSync(testImagePath).size);
    
    // Read the file as a buffer
    const fileBuffer = fs.readFileSync(testImagePath);
    
    // Create a boundary for multipart form data
    const boundary = '----WebKitFormBoundary' + Math.random().toString(16).substr(2);
    
    // Create the multipart form data manually
    let body = '';
    body += `--${boundary}\r\n`;
    body += `Content-Disposition: form-data; name="file"; filename="test-image.jpg"\r\n`;
    body += `Content-Type: image/jpeg\r\n\r\n`;
    
    // Convert the body to a buffer
    const bodyBuffer = Buffer.from(body, 'utf8');
    
    // Create the final buffer
    const finalBuffer = Buffer.concat([
      bodyBuffer,
      fileBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8')
    ]);
    
    console.log('Sending multipart form data manually...');
    
    const response = await fetch('http://127.0.0.1:5000/api/test-upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': finalBuffer.length.toString()
      },
      body: finalBuffer
    });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Upload failed:', errorText);
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log('Upload successful:', result);
    
    return result;
  } catch (error) {
    console.error('Upload error:', error.message);
    throw error;
  }
}

// Run the test
testSimpleUpload().catch(console.error); 