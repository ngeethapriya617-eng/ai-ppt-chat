
import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest } from 'next/server'; 
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error("CRITICAL ERROR: GEMINI_API_KEY is not set in environment variables.");
}

const ai = new GoogleGenAI({ apiKey }); 


const pptSchema = {
    type: Type.OBJECT,
    properties: {
        title: {
            type: Type.STRING,
            description: "The main title of the presentation."
        },
        slides: {
            type: Type.ARRAY,
            description: "An array of slides for the presentation.",
            items: {
                type: Type.OBJECT,
                properties: {
                    slide_number: {
                        type: Type.INTEGER,
                        description: "The numerical index of the slide, starting from 1."
                    },
                    title: {
                        type: Type.STRING,
                        description: "A short, impactful title for this specific slide."
                    },
                    content_type: {
                        type: Type.STRING,
                        description: "The layout type: 'title_only', 'bullet_points', 'image_and_text'."
                    },
                    main_content: {
                        type: Type.ARRAY,
                        description: "3 to 5 key bullet points or a single paragraph of text for the slide's main content.",
                        items: {
                            type: Type.STRING
                        }
                    },
                    notes: {
                        type: Type.STRING,
                        description: "A brief speaker note for the presenter."
                    }
                },
                required: ["slide_number", "title", "main_content"]
            }
        }
    },
    required: ["title", "slides"]
};


export async function POST(req: NextRequest) {
    if (!apiKey) {
        return new Response(JSON.stringify({ error: 'API Key not configured.' }), { status: 500 });
    }
    
    try {
        const { prompt, currentSlides } = await req.json();

        if (!prompt) {
            return new Response(JSON.stringify({ error: 'Prompt is required' }), { status: 400 });
        }
        const schemaString = JSON.stringify(pptSchema);

        let systemInstruction: string;
        let userContent: string;
        
        if (currentSlides) {
             systemInstruction = `You are a professional presentation editor. The user has provided the CURRENT Presentation JSON (below) and a new EDITING PROMPT. Your task is to apply the prompt's edit to the current JSON and return the FINAL, COMPLETE presentation JSON. The FINAL output MUST be a valid JSON string that adheres to the provided schema. Do NOT add any extra text or commentary.
             
             CURRENT PRESENTATION JSON:
             ${JSON.stringify(currentSlides)}
             
             EDITING PROMPT: ${prompt}
             
             SCHEMA: ${schemaString}`;
             
             userContent = "Apply the edit and provide the final JSON.";
        } else {
            systemInstruction = `You are a professional presentation generator. Your task is to generate a structured JSON presentation outline based on the user's prompt. The presentation must have between 2 and 10 slides, including a title slide and a conclusion slide. The FINAL output MUST be a valid JSON string that adheres to the provided schema. Do NOT add any extra text or commentary.
            
            SCHEMA: ${schemaString}`;
            userContent = prompt;
        }

        const responseStream = await ai.models.generateContentStream({
            model: 'gemini-2.5-pro', 
            contents: [{ role: 'user', parts: [{ text: userContent }] }],
            config: {
                systemInstruction: systemInstruction,
            },
        });
        
        const encoder = new TextEncoder();
        const readableStream = new ReadableStream({
            async start(controller) {
                for await (const chunk of responseStream) {
                    controller.enqueue(encoder.encode(chunk.text));
                }
                controller.close();
            },
        });

        return new Response(readableStream, {
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'X-Content-Type-Options': 'nosniff',
            },
        });

    } catch (error) {
        console.error('Gemini Streaming API Error:', error);
        return new Response(
            JSON.stringify({ error: `Failed to generate/edit presentation content. The API returned an error.` }),
            { status: 500 }
        );
    }
}