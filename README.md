AI Presentation Generator & Editor

Project Overview
This application is an AI-powered chat interface built using Next.js and React that utilizes the Gemini API to generate and dynamically edit structured content. This content is then used to create and download professional PowerPoint presentations (.pptx) via the pptxgenjs library, fulfilling all assignment requirements.

Core Features
• Chat Application UI: Clean, responsive interface built with Next.js and Tailwind CSS, modeled after the MagicSlides AI-Slide dashboard.
• AI Content Generation: Uses the Gemini model to generate structured JSON data (title, slides, bullet points) from a user prompt.
• Dynamic PPT Generation: Converts the structured JSON into a valid, downloadable .pptx file using pptxgenjs. The presentation is previewed on the screen before download.
• Slide Editing: The user can enter subsequent prompts (e.g., "Change the title of slide 3") to dynamically edit the existing presentation content. The changes are immediately reflected in the on-screen preview and the downloadable file.
• Streaming Progress (Optional Feature): Implemented streaming to show real-time progress as the AI generates the presentation content.

Tech Stack
• Frontend Framework: Next.js (App Router) / React
• Styling: Tailwind CSS
• AI Integration: Google Gen AI SDK
• PPT Library: pptxgenjs
• AI Model Used: gemini-2.5-pro (stable version)

Setup Instructions

Prerequisites
• Node.js (LTS version)
• A Gemini API Key (obtained from Google AI Studio)

Steps

Clone the Repository:
git clone [YOUR-REPOSITORY-URL]
cd ai-ppt-chat

Install Dependencies:
npm install

Set Environment Variable:
Create a file named .env.local in the root directory of the project and add your API key:
GEMINI_API_KEY="YOUR_API_KEY_HERE"

Run the Application:
npm run dev
The application will be available at http://localhost:3000

Usage Instructions

Generate a Presentation: Enter a prompt (e.g., "Create a 5-slide presentation on quantum computing."). Click the send button.

View Preview: The structured outline will appear on the screen as the AI streams the content.

Edit the Presentation: While the preview is visible, enter a new prompt into the same input box (e.g., "Add a new slide about applications in medicine.") and submit. The AI will edit the existing content, and the preview will update dynamically.

Download: Click the "Download PPTX" button to save the current version of the presentation.

Technical Notes
• Model Version: The assignment specified the gemini-2.5-pro-preview-05-06 model. As of June 17, 2025, this model was replaced by the stable gemini-2.5-pro version, which is used in this project.
• Module Resolution: An issue with Next.js module resolution required the utility file to be named generatePresentation.js and the import to use the specific path './utils/generatePresentation.js' in the client component.