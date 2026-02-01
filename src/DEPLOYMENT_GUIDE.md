
# CinfoBot Deployment Guide

This document provides instructions for deploying your CinfoBot application to the web.

## Prerequisites

Before deploying, ensure you have:
1. A completed CinfoBot application with all features implemented
2. Node.js and npm installed on your computer
3. An account on the platform where you plan to deploy (options discussed below)

## Deployment Options

### Option 1: Netlify (Recommended for ease of use)

Netlify provides an easy, free way to deploy your React application.

1. **Create a build**:
   ```bash
   npm run build
   ```
   This creates an optimized production build in the `dist` folder.

2. **Deploy to Netlify**:
   - Create an account at [Netlify](https://www.netlify.com/)
   - Go to the Netlify dashboard and click "New site from Git"
   - Connect to your Git repository (GitHub, GitLab, or Bitbucket)
   - Select your CinfoBot repository
   - Configure build settings:
     - Build command: `npm run build`
     - Publish directory: `dist`
   - Click "Deploy site"

3. **Configure custom domain** (optional):
   - Go to "Domain settings" in your Netlify site dashboard
   - Click "Add custom domain"
   - Follow the instructions to configure your domain

### Option 2: Vercel

Vercel is another excellent platform for deploying React applications.

1. **Install Vercel CLI** (optional):
   ```bash
   npm i -g vercel
   ```

2. **Deploy using CLI** (or use the Vercel website):
   ```bash
   vercel
   ```
   Follow the prompts to complete deployment.

3. **Or deploy via Vercel dashboard**:
   - Create an account at [Vercel](https://vercel.com/)
   - Import your Git repository
   - Configure build settings as needed
   - Deploy

### Option 3: GitHub Pages

For free hosting directly from your GitHub repository:

1. **Install gh-pages package**:
   ```bash
   npm install gh-pages --save-dev
   ```

2. **Add deployment scripts** to package.json:
   ```json
   "scripts": {
     "predeploy": "npm run build",
     "deploy": "gh-pages -d dist"
   }
   ```

3. **Add homepage** to package.json:
   ```json
   "homepage": "https://yourusername.github.io/cinfobot"
   ```

4. **Deploy**:
   ```bash
   npm run deploy
   ```

## Configuring for Production

Before deploying, ensure:

1. **Environment variables** are properly set:
   - Create a `.env.production` file for production environment variables
   - Make sure not to expose any sensitive API keys or credentials

2. **Update API endpoints** to point to your production backend:
   - If you have a separate backend system, update all API URLs 

3. **Test thoroughly** before final deployment:
   - Check that all features work as expected in a production build
   - Verify language switching, voice features, and advertisements

## Deploying Backend Services

If your CinfoBot uses backend services (Python, Node.js, etc.):

1. **For Python backend**:
   - Consider deploying to PythonAnywhere, Heroku, or a VPS
   - Set up proper CORS to allow your frontend to communicate with the backend
   - Document the API endpoints for future reference

2. **For database** (if applicable):
   - Set up a production database (MongoDB, PostgreSQL, etc.)
   - Configure your backend to connect to the production database
   - Implement proper authentication and security measures

## Remote Advertisement Management

To add advertisements remotely:

1. **Create an admin interface** for managing advertisements
2. **Set up a database** to store advertisement information:
   - Advertisement title
   - Content
   - Image URL
   - Duration
   - Active status

3. **Create API endpoints** for:
   - Fetching active advertisements
   - Adding new advertisements
   - Updating existing advertisements
   - Deleting advertisements

4. **Implement authentication** to secure your admin interface

5. **Update the AdvertisementDisplay component** to pull data from your API instead of using hardcoded data

## Monitoring and Maintenance

After deployment:

1. **Set up monitoring** to ensure your application stays online
2. **Implement logging** to track usage and errors
3. **Create a backup strategy** for your data
4. **Plan regular updates** to keep dependencies current and fix bugs

## Troubleshooting Common Deployment Issues

- **CORS errors**: Ensure your backend allows requests from your frontend domain
- **404 errors on page refresh**: Configure your server to handle client-side routing
- **Missing assets**: Check file paths and ensure all assets are properly bundled
- **Performance issues**: Implement code splitting and optimize large assets

## Need Further Assistance?

If you encounter issues during deployment, consider:

- Checking the documentation for your hosting platform
- Consulting community forums for specific error messages
- Hiring a professional for complex deployment requirements

Good luck with your CinfoBot deployment!
