# 🚀 BotLinkConnect Deployment Guide

## **Single Command Deployment**

আপনার BotLinkConnect প্রজেক্টটি deploy করার জন্য শুধু একটি command ব্যবহার করুন:

```bash
npm run deploy
```

## **What This Script Does:**

### **1️⃣ Requirements Check**
- Git installation
- Netlify CLI installation
- Railway CLI installation

### **2️⃣ Project Build**
- `npm run build` execution
- Production build creation

### **3️⃣ Backend Deployment (Railway)**
- Railway login check
- Backend deployment
- URL extraction and configuration update

### **4️⃣ Configuration Update**
- `netlify.toml` update
- `_redirects` file update
- Environment variables update

### **5️⃣ Frontend Deployment (Netlify)**
- Netlify login check
- Frontend deployment
- URL extraction

## **Prerequisites:**

### **GitHub Account:**
- [GitHub](https://github.com) এ account তৈরি করুন
- আপনার প্রজেক্ট push করুন

### **Railway Account:**
- [Railway](https://railway.app) এ যান
- GitHub দিয়ে login করুন

### **Netlify Account:**
- [Netlify](https://netlify.com) এ যান
- GitHub দিয়ে login করুন

## **Manual Deployment Steps (if script fails):**

### **Backend (Railway):**
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Deploy
railway up
```

### **Frontend (Netlify):**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Deploy
netlify deploy --prod --dir=dist/public
```

## **Post-Deployment:**

1. **Backend URL copy করুন** Railway dashboard থেকে
2. **Frontend URL copy করুন** Netlify dashboard থেকে
3. **Configuration files update করুন** backend URL দিয়ে
4. **App test করুন** frontend URL এ

## **Troubleshooting:**

### **Build Errors:**
```bash
npm run build
```

### **Deployment Errors:**
- Check CLI installations
- Verify login status
- Check GitHub repository access

### **Configuration Issues:**
- Update backend URLs manually
- Check environment variables
- Verify redirect rules

## **Support:**

যদি কোন সমস্যা হয়:
1. Error messages check করুন
2. CLI versions verify করুন
3. Login status check করুন
4. GitHub repository permissions verify করুন

---

**🎉 Happy Deploying!** 🚀 