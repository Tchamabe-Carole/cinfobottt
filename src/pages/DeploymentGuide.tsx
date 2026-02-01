
import React from 'react';
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ThemeToggle";

const DeploymentGuide = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <header className="bg-white dark:bg-gray-800 shadow-sm p-4">
        <div className="container mx-auto flex justify-between items-center">
          <Link to="/" className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-2">
            ← Back to CinfoBot
          </Link>
          <ThemeToggle />
        </div>
      </header>
      
      <main className="flex-1 container mx-auto p-4 md:p-6 max-w-4xl">
        <Card className="p-6 mb-6 border-2">
          <h1 className="text-3xl font-bold mb-6">CinfoBot Deployment Guide</h1>
          
          <p className="mb-4">
            This guide will walk you through the process of deploying your CinfoBot application to the web.
          </p>
          
          <Separator className="my-6" />
          
          <h2 className="text-2xl font-semibold mb-4">Deployment Options</h2>
          
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-semibold mb-2">Option 1: Netlify (Recommended)</h3>
              <p className="mb-3">
                Netlify provides an easy, free way to deploy your React application with continuous deployment.
              </p>
              <ol className="list-decimal list-inside space-y-3 pl-4">
                <li>Create a Git repository for your project</li>
                <li>Push your code to GitHub, GitLab, or Bitbucket</li>
                <li>Sign up for a free <a href="https://www.netlify.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Netlify account</a></li>
                <li>Click "New site from Git" and select your repository</li>
                <li>
                  Configure the build settings:
                  <ul className="list-disc list-inside pl-4 mt-2">
                    <li>Build command: <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">npm run build</code></li>
                    <li>Publish directory: <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">dist</code></li>
                  </ul>
                </li>
                <li>Click "Deploy site"</li>
              </ol>
              <Button variant="outline" asChild className="mt-3">
                <a href="https://www.netlify.com/blog/2016/09/29/a-step-by-step-guide-deploying-on-netlify/" target="_blank" rel="noopener noreferrer">
                  View Netlify Guide
                </a>
              </Button>
            </div>
            
            <Separator />
            
            <div>
              <h3 className="text-xl font-semibold mb-2">Option 2: Vercel</h3>
              <p className="mb-3">
                Vercel is another excellent platform for deploying React applications with great performance.
              </p>
              <ol className="list-decimal list-inside space-y-3 pl-4">
                <li>Create a Git repository for your project</li>
                <li>Sign up for a free <a href="https://vercel.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Vercel account</a></li>
                <li>Import your Git repository</li>
                <li>Vercel will automatically detect the React app settings</li>
                <li>Click "Deploy"</li>
              </ol>
              <Button variant="outline" asChild className="mt-3">
                <a href="https://vercel.com/guides/deploying-react-with-vercel" target="_blank" rel="noopener noreferrer">
                  View Vercel Guide
                </a>
              </Button>
            </div>
            
            <Separator />
            
            <div>
              <h3 className="text-xl font-semibold mb-2">Option 3: GitHub Pages</h3>
              <p className="mb-3">
                Deploy directly from your GitHub repository for free.
              </p>
              <ol className="list-decimal list-inside space-y-3 pl-4">
                <li>Add <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">gh-pages</code> package to your project:
                  <pre className="bg-gray-100 dark:bg-gray-800 p-3 mt-2 rounded overflow-x-auto">npm install --save-dev gh-pages</pre>
                </li>
                <li>Add deployment scripts to package.json:
                  <pre className="bg-gray-100 dark:bg-gray-800 p-3 mt-2 rounded overflow-x-auto">
{`"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d dist"
}`}
                  </pre>
                </li>
                <li>Add homepage to package.json:
                  <pre className="bg-gray-100 dark:bg-gray-800 p-3 mt-2 rounded overflow-x-auto">
{`"homepage": "https://yourusername.github.io/cinfobot"`}
                  </pre>
                </li>
                <li>Run the deploy command:
                  <pre className="bg-gray-100 dark:bg-gray-800 p-3 mt-2 rounded overflow-x-auto">npm run deploy</pre>
                </li>
              </ol>
              <Button variant="outline" asChild className="mt-3">
                <a href="https://create-react-app.dev/docs/deployment/#github-pages" target="_blank" rel="noopener noreferrer">
                  View GitHub Pages Guide
                </a>
              </Button>
            </div>
          </div>

          <Separator className="my-6" />
          
          <h2 className="text-2xl font-semibold mb-4">Remote Advertisement Management</h2>
          <p className="mb-3">
            To manage advertisements remotely, you'll need to set up a backend service. Here are the steps:
          </p>
          
          <ol className="list-decimal list-inside space-y-3 pl-4">
            <li>Create a database to store your advertisements (MongoDB, Firebase, or Supabase)</li>
            <li>Set up API endpoints for CRUD operations on advertisements</li>
            <li>Create an admin interface to manage advertisements</li>
            <li>Update the AdvertisementDisplay component to fetch data from your API</li>
            <li>Set up authentication for the admin interface</li>
          </ol>
          
          <div className="mt-4 bg-blue-50 dark:bg-blue-900/30 p-4 rounded-md border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold text-lg mb-2">Quick Setup with Supabase</h3>
            <p>
              For a quick and easy solution, we recommend using Supabase. It provides authentication, database,
              and storage capabilities with a generous free tier.
            </p>
            <Button asChild className="mt-3 bg-blue-600 hover:bg-blue-700">
              <a href="https://supabase.com/docs" target="_blank" rel="noopener noreferrer">
                Get Started with Supabase
              </a>
            </Button>
          </div>
        </Card>
      </main>
      
      <footer className="bg-white dark:bg-gray-800 p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto text-center text-sm text-gray-600 dark:text-gray-400">
          © {new Date().getFullYear()} CinfoBot | All Rights Reserved
        </div>
      </footer>
    </div>
  );
};

export default DeploymentGuide;
