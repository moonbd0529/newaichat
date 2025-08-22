#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🚀 Starting BotLinkConnect Deployment...\n');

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

function logStep(step, message) {
  log(`\n${step} ${message}`, 'cyan');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

// Check if required tools are installed
function checkRequirements() {
  logStep('1️⃣', 'Checking deployment requirements...');
  
  try {
    // Check if git is installed
    execSync('git --version', { stdio: 'pipe' });
    logSuccess('Git is installed');
  } catch (error) {
    logError('Git is not installed. Please install Git first.');
    process.exit(1);
  }
  
  try {
    // Check if netlify CLI is installed
    execSync('netlify --version', { stdio: 'pipe' });
    logSuccess('Netlify CLI is installed');
  } catch (error) {
    logWarning('Netlify CLI not found. Installing...');
    try {
      execSync('npm install -g netlify-cli', { stdio: 'inherit' });
      logSuccess('Netlify CLI installed successfully');
    } catch (installError) {
      logError('Failed to install Netlify CLI. Please install manually: npm install -g netlify-cli');
      process.exit(1);
    }
  }
  
  try {
    // Check if railway CLI is installed
    execSync('railway --version', { stdio: 'pipe' });
    logSuccess('Railway CLI is installed');
  } catch (error) {
    logWarning('Railway CLI not found. Installing...');
    try {
      execSync('npm install -g @railway/cli', { stdio: 'inherit' });
      logSuccess('Railway CLI installed successfully');
    } catch (installError) {
      logError('Failed to install Railway CLI. Please install manually: npm install -g @railway/cli');
      process.exit(1);
    }
  }
}

// Build the project
function buildProject() {
  logStep('2️⃣', 'Building the project...');
  
  try {
    logInfo('Running npm run build...');
    execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
    logSuccess('Project built successfully');
  } catch (error) {
    logError('Build failed. Please fix the build errors first.');
    process.exit(1);
  }
}

// Deploy backend to Railway
async function deployBackend() {
  logStep('3️⃣', 'Deploying backend to Railway...');
  
  try {
    logInfo('Checking Railway login status...');
    execSync('railway status', { stdio: 'pipe' });
    logSuccess('Already logged in to Railway');
  } catch (error) {
    logWarning('Not logged in to Railway. Please login...');
    execSync('railway login', { stdio: 'inherit' });
  }
  
  try {
    logInfo('Deploying to Railway...');
    execSync('railway up', { stdio: 'inherit', cwd: __dirname });
    logSuccess('Backend deployed to Railway successfully');
    
    // Get the Railway URL
    logInfo('Getting Railway deployment URL...');
    const railwayStatus = execSync('railway status', { stdio: 'pipe', cwd: __dirname }).toString();
    const urlMatch = railwayStatus.match(/https:\/\/[^\s]+/);
    
    if (urlMatch) {
      const backendUrl = urlMatch[0];
      logSuccess(`Backend URL: ${backendUrl}`);
      
      // Update configuration files with the backend URL
      updateConfigFiles(backendUrl);
      
      return backendUrl;
    } else {
      logWarning('Could not extract Railway URL. Please check manually.');
      return null;
    }
  } catch (error) {
    logError('Railway deployment failed. Please check the errors above.');
    return null;
  }
}

// Update configuration files with backend URL
function updateConfigFiles(backendUrl) {
  logStep('4️⃣', 'Updating configuration files...');
  
  try {
    // Update netlify.toml
    const netlifyConfigPath = path.join(__dirname, 'netlify.toml');
    let netlifyConfig = fs.readFileSync(netlifyConfigPath, 'utf8');
    
    netlifyConfig = netlifyConfig.replace(
      /https:\/\/your-backend-url\.com/g,
      backendUrl
    );
    
    fs.writeFileSync(netlifyConfigPath, netlifyConfig);
    logSuccess('netlify.toml updated');
    
    // Update _redirects file
    const redirectsPath = path.join(__dirname, 'dist', 'public', '_redirects');
    let redirectsContent = fs.readFileSync(redirectsPath, 'utf8');
    
    redirectsContent = redirectsContent.replace(
      /https:\/\/your-backend-url\.com/g,
      backendUrl
    );
    
    fs.writeFileSync(redirectsPath, redirectsContent);
    logSuccess('_redirects file updated');
    
    // Update environment file
    const envPath = path.join(__dirname, 'env.production');
    let envContent = fs.readFileSync(envPath, 'utf8');
    
    envContent = envContent.replace(
      /https:\/\/your-backend-url\.com/g,
      backendUrl
    );
    
    fs.writeFileSync(envPath, envContent);
    logSuccess('Environment file updated');
    
  } catch (error) {
    logError(`Failed to update configuration files: ${error.message}`);
  }
}

// Deploy frontend to Netlify
async function deployFrontend() {
  logStep('5️⃣', 'Deploying frontend to Netlify...');
  
  try {
    logInfo('Checking Netlify login status...');
    execSync('netlify status', { stdio: 'pipe' });
    logSuccess('Already logged in to Netlify');
  } catch (error) {
    logWarning('Not logged in to Netlify. Please login...');
    execSync('netlify login', { stdio: 'inherit' });
  }
  
  try {
    logInfo('Deploying to Netlify...');
    execSync('netlify deploy --prod --dir=dist/public', { stdio: 'inherit', cwd: __dirname });
    logSuccess('Frontend deployed to Netlify successfully');
    
    // Get the Netlify URL
    const netlifyStatus = execSync('netlify status', { stdio: 'pipe', cwd: __dirname }).toString();
    const urlMatch = netlifyStatus.match(/Site URL:\s+(https:\/\/[^\s]+)/);
    
    if (urlMatch) {
      const frontendUrl = urlMatch[1];
      logSuccess(`Frontend URL: ${frontendUrl}`);
      return frontendUrl;
    } else {
      logWarning('Could not extract Netlify URL. Please check manually.');
      return null;
    }
  } catch (error) {
    logError('Netlify deployment failed. Please check the errors above.');
    return null;
  }
}

// Main deployment function
async function deploy() {
  try {
    checkRequirements();
    buildProject();
    
    const backendUrl = await deployBackend();
    if (!backendUrl) {
      logError('Backend deployment failed. Stopping deployment.');
      process.exit(1);
    }
    
    const frontendUrl = await deployFrontend();
    if (!frontendUrl) {
      logError('Frontend deployment failed.');
      process.exit(1);
    }
    
    log('\n🎉 Deployment completed successfully!', 'green');
    log('\n📱 Your BotLinkConnect app is now live:', 'bright');
    log(`🔗 Frontend: ${frontendUrl}`, 'cyan');
    log(`🔗 Backend: ${backendUrl}`, 'cyan');
    log('\n💡 Next steps:', 'yellow');
    log('1. Test your app at the frontend URL', 'blue');
    log('2. Set up your Telegram bot token in the admin panel', 'blue');
    log('3. Configure custom domain if needed', 'blue');
    
  } catch (error) {
    logError(`Deployment failed: ${error.message}`);
    process.exit(1);
  }
}

// Run deployment if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  deploy();
}

export { deploy }; 