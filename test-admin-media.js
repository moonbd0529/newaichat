import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test configuration
const BASE_URL = 'http://127.0.0.1:5000';
const TEST_USER_ID = '123456789'; // Test user ID

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

// Test results tracking
let testResults = {
  passed: 0,
  failed: 0,
  total: 0
};

function recordTest(passed, testName) {
  testResults.total++;
  if (passed) {
    testResults.passed++;
    logSuccess(`Test passed: ${testName}`);
  } else {
    testResults.failed++;
    logError(`Test failed: ${testName}`);
  }
}

// Helper function to make HTTP requests
async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    
    const data = await response.text();
    let jsonData = null;
    
    try {
      jsonData = JSON.parse(data);
    } catch (e) {
      // Response is not JSON
    }
    
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      data: jsonData || data,
      headers: response.headers
    };
  } catch (error) {
    return {
      ok: false,
      error: error.message,
      data: null
    };
  }
}

// Helper function to create multipart form data manually
function createMultipartFormData(fieldName, filename, fileBuffer, contentType = 'image/jpeg') {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(16).substr(2);
  
  let body = '';
  body += `--${boundary}\r\n`;
  body += `Content-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\n`;
  body += `Content-Type: ${contentType}\r\n\r\n`;
  
  // Convert the body to a buffer
  const bodyBuffer = Buffer.from(body, 'utf8');
  
  // Create the final buffer
  const finalBuffer = Buffer.concat([
    bodyBuffer,
    fileBuffer,
    Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8')
  ]);
  
  return {
    body: finalBuffer,
    boundary,
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': finalBuffer.length.toString()
    }
  };
}

// Test functions
async function testServerConnection() {
  logInfo('Testing server connection...');
  
  const response = await makeRequest(`${BASE_URL}/api/stats`);
  const passed = response.ok;
  
  recordTest(passed, 'Server Connection');
  
  if (passed) {
    logSuccess(`Server is running at ${BASE_URL}`);
  } else {
    logError(`Server connection failed: ${response.error || response.statusText}`);
  }
  
  return passed;
}

async function testCreateTestUser() {
  logInfo('Creating test user...');
  
  const userData = {
    telegramId: TEST_USER_ID,
    fullName: 'Test User',
    username: 'testuser',
    joinDate: new Date().toISOString()
  };
  
  const response = await makeRequest(`${BASE_URL}/api/users`, {
    method: 'POST',
    body: JSON.stringify(userData)
  });
  
  // User creation might fail if user already exists, which is fine
  const passed = response.ok || response.status === 409; // 409 = Conflict (user already exists)
  
  recordTest(passed, 'Test User Creation');
  
  if (passed) {
    logSuccess('Test user is ready');
  } else {
    logWarning('Test user creation failed, but continuing...');
  }
  
  return passed;
}

async function testFileUpload() {
  logInfo('Testing file upload...');
  
  // Create a test image file
  const testImagePath = path.join(__dirname, 'test-image.jpg');
  
  // Check if test image exists, if not create a dummy one
  if (!fs.existsSync(testImagePath)) {
    logWarning('Test image not found, creating dummy file...');
    // Create a minimal JPEG file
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
  
  // Read the file as a buffer
  const fileBuffer = fs.readFileSync(testImagePath);
  
  // Create multipart form data manually
  const { body, headers } = createMultipartFormData('file', 'test-image.jpg', fileBuffer);
  
  try {
    const response = await fetch(`${BASE_URL}/api/upload`, {
      method: 'POST',
      headers,
      body
    });
    
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    const passed = result.success && result.url;
    
    recordTest(passed, 'File Upload');
    
    if (passed) {
      logSuccess(`File uploaded successfully: ${result.url}`);
      return result.url;
    } else {
      logError('File upload failed');
      return null;
    }
  } catch (error) {
    logError(`File upload error: ${error.message}`);
    recordTest(false, 'File Upload');
    return null;
  }
}

async function testSendGroupedMediaMessage(uploadedFileUrl) {
  logInfo('Testing grouped media message sending...');
  
  const messageData = {
    telegramId: TEST_USER_ID,
    content: 'Test caption for grouped media',
    messageType: 'grouped_media',
    mediaFiles: [
      {
        url: uploadedFileUrl,
        type: 'photo',
        name: 'test-image.jpg'
      }
    ],
    isFromAdmin: true
  };
  
  const response = await makeRequest(`${BASE_URL}/api/messages`, {
    method: 'POST',
    body: JSON.stringify(messageData)
  });
  
  const passed = response.ok;
  
  recordTest(passed, 'Grouped Media Message Sending');
  
  if (passed) {
    logSuccess('Grouped media message sent successfully');
    logInfo(`Message ID: ${response.data.id}`);
    return response.data;
  } else {
    logError(`Failed to send grouped media message: ${response.status} ${response.statusText}`);
    if (response.data) {
      logError(`Error details: ${JSON.stringify(response.data, null, 2)}`);
    }
    return null;
  }
}

async function testSendSingleMediaMessage(uploadedFileUrl) {
  logInfo('Testing single media message sending...');
  
  const messageData = {
    telegramId: TEST_USER_ID,
    content: 'Test caption for single media',
    messageType: 'photo',
    mediaUrl: uploadedFileUrl,
    isFromAdmin: true
  };
  
  const response = await makeRequest(`${BASE_URL}/api/messages`, {
    method: 'POST',
    body: JSON.stringify(messageData)
  });
  
  const passed = response.ok;
  
  recordTest(passed, 'Single Media Message Sending');
  
  if (passed) {
    logSuccess('Single media message sent successfully');
    logInfo(`Message ID: ${response.data.id}`);
    return response.data;
  } else {
    logError(`Failed to send single media message: ${response.status} ${response.statusText}`);
    if (response.data) {
      logError(`Error details: ${JSON.stringify(response.data, null, 2)}`);
    }
    return null;
  }
}

async function testRetrieveMessages() {
  logInfo('Testing message retrieval...');
  
  const response = await makeRequest(`${BASE_URL}/api/messages/${TEST_USER_ID}`);
  
  const passed = response.ok && Array.isArray(response.data);
  
  recordTest(passed, 'Message Retrieval');
  
  if (passed) {
    logSuccess(`Retrieved ${response.data.length} messages`);
    
    // Log the messages for inspection
    response.data.forEach((msg, index) => {
      logInfo(`Message ${index + 1}:`);
      logInfo(`  ID: ${msg.id}`);
      logInfo(`  Content: ${msg.content || 'No content'}`);
      logInfo(`  Type: ${msg.messageType}`);
      logInfo(`  Media URL: ${msg.mediaUrl || 'No media'}`);
      logInfo(`  Media Files: ${msg.mediaFiles ? JSON.stringify(msg.mediaFiles) : 'No grouped media'}`);
      logInfo(`  From Admin: ${msg.isFromAdmin}`);
      logInfo(`  Timestamp: ${msg.timestamp}`);
      logInfo('  ---');
    });
  } else {
    logError(`Failed to retrieve messages: ${response.status} ${response.statusText}`);
  }
  
  return passed;
}

async function testSendTextMessage() {
  logInfo('Testing text message sending...');
  
  const messageData = {
    telegramId: TEST_USER_ID,
    content: 'This is a test text message from admin',
    messageType: 'text',
    isFromAdmin: true
  };
  
  const response = await makeRequest(`${BASE_URL}/api/messages`, {
    method: 'POST',
    body: JSON.stringify(messageData)
  });
  
  const passed = response.ok;
  
  recordTest(passed, 'Text Message Sending');
  
  if (passed) {
    logSuccess('Text message sent successfully');
    logInfo(`Message ID: ${response.data.id}`);
    return response.data;
  } else {
    logError(`Failed to send text message: ${response.status} ${response.statusText}`);
    return null;
  }
}

// Main test runner
async function runAllTests() {
  log('🚀 Starting Admin Media Sending Tests...', 'bright');
  log('=====================================', 'bright');
  
  try {
    // Test 1: Server connection
    const serverConnected = await testServerConnection();
    if (!serverConnected) {
      logError('Cannot continue tests without server connection');
      return;
    }
    
    // Test 2: Create test user
    await testCreateTestUser();
    
    // Test 3: File upload
    const uploadedFileUrl = await testFileUpload();
    if (!uploadedFileUrl) {
      logError('Cannot continue tests without successful file upload');
      return;
    }
    
    // Test 4: Send grouped media message
    await testSendGroupedMediaMessage(uploadedFileUrl);
    
    // Test 5: Send single media message
    await testSendSingleMediaMessage(uploadedFileUrl);
    
    // Test 6: Send text message
    await testSendTextMessage();
    
    // Test 7: Retrieve all messages
    await testRetrieveMessages();
    
  } catch (error) {
    logError(`Test execution error: ${error.message}`);
  }
  
  // Print test results
  log('\n📊 Test Results:', 'bright');
  log('================', 'bright');
  log(`Total Tests: ${testResults.total}`, 'cyan');
  log(`Passed: ${testResults.passed}`, 'green');
  log(`Failed: ${testResults.failed}`, 'red');
  
  if (testResults.failed === 0) {
    log('\n🎉 All tests passed! Admin media sending is working correctly.', 'green');
  } else {
    log('\n⚠️  Some tests failed. Please check the errors above.', 'yellow');
  }
  
  // Cleanup test file
  const testImagePath = path.join(__dirname, 'test-image.jpg');
  if (fs.existsSync(testImagePath)) {
    try {
      fs.unlinkSync(testImagePath);
      logInfo('Test image file cleaned up');
    } catch (error) {
      logWarning('Failed to cleanup test image file');
    }
  }
}

// Run tests
runAllTests().catch(error => {
  logError(`Test runner error: ${error.message}`);
  process.exit(1);
}); 