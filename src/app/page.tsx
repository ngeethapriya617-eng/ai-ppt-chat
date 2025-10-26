// src/app/page.tsx
"use client";

import React, { useState } from 'react';
import { generatePresentation } from './utils/generatePresentation.js'; // The correct relative path

// Define the shape of the data we expect from the AI
interface Slide {
    slide_number: number;
    title: string;
    content_type: string;
    main_content: string[];
    notes: string;
}

interface PresentationData {
    title: string;
    slides: Slide[];
}

interface PptFile {
    buffer: Blob;
    filename: string;
}

export default function Home() {
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [presentationData, setPresentationData] = useState<PresentationData | null>(null);
    const [pptFile, setPptFile] = useState<PptFile | null>(null);
    const [streamProgress, setStreamProgress] = useState('...'); 

  
    const extractJson = (text: string): string => {
        try {
            
            const match = text.match(/(\{[\s\S]*\})/s);
            
            if (match && match[0]) {
                return match[0];
            }
            
            const jsonStart = text.indexOf('{');
            const jsonEnd = text.lastIndexOf('}');
            
            if (jsonStart !== -1 && jsonEnd !== -1) {
                return text.substring(jsonStart, jsonEnd + 1);
            }
            
            console.error("Could not find complete JSON structure in text:", text.substring(0, 100) + '...');
            return "{}"; 
        } catch (e) {
            console.error("Error during robust JSON extraction:", e);
            return "{}";
        }
    };

    const handleDownload = () => {
        if (!pptFile) return;

        const url = URL.createObjectURL(pptFile.buffer);
        const a = document.createElement('a');
        a.href = url;
        a.download = pptFile.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        console.log('Downloaded file:', pptFile.filename);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const userPrompt = prompt.trim();
        if (!userPrompt || isLoading) return;

        const isEditing = !!presentationData; 

        const payload: { prompt: string; currentSlides?: Slide[] } = {
            prompt: userPrompt,
        };

        if (isEditing) {
            payload.currentSlides = presentationData!.slides; 
        } else {
            setPptFile(null);
            setPresentationData(null);
        }
        
        setIsLoading(true);
        setStreamProgress('Starting request to AI...'); 
        setPrompt(''); 

        try {
            const response = await fetch('/api/generate-ppt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload), 
            });

            if (!response.ok || !response.body) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}. Details: ${errorText}`);
            }

           
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullResponseText = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                fullResponseText += chunk;
                setStreamProgress(`Received ${fullResponseText.length} characters...`); 
            }
            
            setStreamProgress('Finalizing content and generating PPT...');
            
            const cleanJsonText = extractJson(fullResponseText);
            const data: PresentationData = JSON.parse(cleanJsonText);
            setPresentationData(data); 
            
            const fileData = (await generatePresentation(data)) as PptFile;
            setPptFile(fileData); 
            setStreamProgress('Presentation ready!');

        } catch (error) {
            console.error('Error during generation/editing:', error);
            alert('Failed to process request. Check the console for details.');
            setStreamProgress('Error during processing.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex h-screen bg-gray-50"> 

            {/* 1. LEFT SIDEBAR (Navigation/Placeholder) */}
            <nav className="w-20 flex flex-col items-center py-4 space-y-8 bg-white border-r">
                <div className="w-10 h-10 bg-blue-600 rounded-full text-white flex items-center justify-center font-bold text-xl">
                    N
                </div>
                <div className="flex flex-col space-y-6 text-gray-500">
                    <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a8 8 0 100 16 8 8 0 000-16zM6.5 9.5a.5.5 0 01.5-.5h6a.5.5 0 010 1h-6a.5.5 0 01-.5-.5zM7 13.5a.5.5 0 00.5.5h5a.5.5 0 000-1h-5a.5.5 0 00-.5.5zM6 6.5a.5.5 0 01.5-.5h7a.5.5 0 010 1h-7a.5.5 0 01-.5-.5z"/></svg>
                    <div className="w-6 h-6"></div>
                    <div className="w-6 h-6"></div>
                    <div className="w-6 h-6"></div>
                </div>
            </nav>

            {/* MAIN CONTENT AREA */}
            <div className="flex flex-col flex-grow">

                {/* 2. Header */}
                <header className="p-4 bg-white border-b shadow-sm">
                    <h1 className="text-xl font-semibold text-gray-800">AI Slides</h1>
                </header>

                {/* 3. Main Generation Area (Central Prompt Input) */}
                <main className="flex-grow p-8 flex justify-center overflow-y-auto">
                    <div className="w-full max-w-5xl">
                        
                        {/* The main Prompt Input Box */}
                        <form onSubmit={handleSubmit} className="relative mb-8 p-6 bg-white border border-gray-200 rounded-xl shadow-lg">
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder={isLoading ? streamProgress : (presentationData ? "Enter prompt to edit presentation (e.g., 'Add a slide on challenges')" : "Start with a topic, we'll turn it into slides!")}
                                rows={3} 
                                className="w-full p-2 text-lg border-0 resize-none focus:outline-none focus:ring-0"
                                disabled={isLoading}
                            />
                            
                            <div className="flex justify-between items-center mt-3 pt-3 border-t">
                                <div className="flex space-x-3 text-gray-500">
                                    <button type="button" className="p-2 hover:bg-gray-100 rounded-full" disabled={isLoading}>📎</button>
                                    <button type="button" className="p-2 hover:bg-gray-100 rounded-full" disabled={isLoading}>🔗</button>
                                </div>
                                
                                {/* Submission Button (Paper Airplane/Send Icon) */}
                                <button
                                    type="submit"
                                    className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-gray-400 transition flex items-center justify-center"
                                    disabled={!prompt.trim() || isLoading}
                                >
                                    {/* Conditional rendering for loading spinner or send icon */}
                                    {isLoading ? (
                                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                                    )}
                                </button>
                            </div>
                        </form>

                        {/* --- PPT PREVIEW AND DOWNLOAD AREA --- */}
                        {/* Show a dedicated progress bar/text when loading */}
                        {isLoading && (
                            <div className="mt-8 p-4 text-center text-lg font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg">
                                {streamProgress}
                            </div>
                        )}
                        
                        {presentationData && (
                            <div className="mt-8 bg-white border border-gray-200 rounded-xl shadow-lg p-6">
                                <div className="flex justify-between items-center mb-4 border-b pb-2">
                                    <h3 className="text-xl font-semibold text-gray-800">Presentation Preview: <span className="text-blue-600">{presentationData.title}</span></h3>
                                    
                                    {/* Download Button */}
                                    <button 
                                        onClick={handleDownload}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
                                    >
                                        Download PPTX
                                    </button>
                                </div>
                                
                                {/* Slide Preview */}
                                <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                                    {presentationData.slides.map((slide, index) => (
                                        <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-100 shadow-sm">
                                            <p className="text-sm font-bold text-gray-600 mb-1">Slide {slide.slide_number}:</p>
                                            <h4 className="text-lg font-medium text-gray-800">{slide.title}</h4>
                                            <ul className="list-disc list-inside mt-2 text-gray-700 text-sm">
                                                {slide.main_content.map((item, i) => (
                                                    <li key={i}>{item}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Templates/Options Area (Only show if no data has been generated yet) */}
                        {!isLoading && !presentationData && (
                            <div className="mt-10">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-semibold text-gray-700">Templates</h2>
                                    <div className="flex items-center space-x-4">
                                        <button className="text-blue-600 font-medium hover:underline">View All Templates</button>
                                        <div className="text-gray-600 border border-gray-300 rounded-lg p-1 px-3">Length: 5-8 ▼</div>
                                    </div>
                                </div>
                                
                                <div className="flex space-x-4 overflow-x-auto p-2">
                                    <div className="min-w-[13rem] h-36 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500 shadow-md">Template Card 1</div>
                                    <div className="min-w-[13rem] h-36 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500 shadow-md">Template Card 2</div>
                                    <div className="min-w-[13rem] h-36 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500 shadow-md">Template Card 3</div>
                                    <div className="min-w-[13rem] h-36 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500 shadow-md">Template Card 4</div>
                                </div>
                            </div>
                        )}
                        
                    </div>
                </main>
            </div>
        </div>
    );
}