
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';

type AspectRatio = '16:9' | '9:16';

// Helper function to convert file to base64
const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });

// SVG Icon Components
const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
  </svg>
);

const LandscapeIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 4.875A2.25 2.25 0 0 1 6 2.625h12A2.25 2.25 0 0 1 20.25 4.875v14.25A2.25 2.25 0 0 1 18 21.375H6A2.25 2.25 0 0 1 3.75 19.125V4.875Z" />
    </svg>
);

const PortraitIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.875 3.75A2.25 2.25 0 0 1 7.125 1.5h9.75A2.25 2.25 0 0 1 19.125 3.75v16.5A2.25 2.25 0 0 1 16.875 22.5h-9.75A2.25 2.25 0 0 1 4.875 20.25V3.75Z" />
    </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09ZM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456Z" />
    </svg>
);

const LoadingSpinner: React.FC = () => (
  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
);

const LoadingOverlay: React.FC<{ message: string }> = ({ message }) => (
  <div className="fixed inset-0 bg-gray-900 bg-opacity-80 backdrop-blur-sm flex flex-col justify-center items-center z-50">
    <LoadingSpinner />
    <p className="text-white text-lg mt-4 text-center px-4">{message}</p>
  </div>
);

const ApiKeySelectionScreen: React.FC<{ onSelectKey: () => void }> = ({ onSelectKey }) => (
  <div className="flex flex-col justify-center items-center min-h-screen p-6 text-center">
    <h1 className="text-4xl font-bold mb-4 text-white">Welcome to the Veo Video Generator</h1>
    <p className="text-lg text-gray-400 mb-8 max-w-2xl">
      To generate videos, you need to select a Google AI Studio API key. This key will be used to make requests to the Veo model.
    </p>
    <button
      onClick={onSelectKey}
      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg text-lg transition-transform transform hover:scale-105"
    >
      Select API Key
    </button>
    <p className="text-sm text-gray-500 mt-6">
      For information on billing, please visit{' '}
      <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
        ai.google.dev/gemini-api/docs/billing
      </a>.
    </p>
  </div>
);


export default function App() {
  const [apiKeySelected, setApiKeySelected] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Make the person in the picture walk down a fashion runway.');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Initializing video generation...');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadingMessages = [
    "Warming up the digital runway...",
    "Choreographing the model's walk...",
    "Setting up the virtual cameras...",
    "Rendering high-fashion frames...",
    "This can take a few minutes, please wait...",
    "Finalizing the video production...",
    "Almost ready for the big reveal!"
  ];
  const loadingIntervalRef = useRef<number | null>(null);

  const checkApiKey = useCallback(async () => {
    try {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      setApiKeySelected(hasKey);
    } catch (e) {
      console.error("Could not check for API key", e);
      setApiKeySelected(false);
    }
  }, []);
  
  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  useEffect(() => {
    if (isLoading) {
      setLoadingMessage(loadingMessages[0]);
      loadingIntervalRef.current = window.setInterval(() => {
        setLoadingMessage(prev => {
          const currentIndex = loadingMessages.indexOf(prev);
          const nextIndex = (currentIndex + 1) % loadingMessages.length;
          return loadingMessages[nextIndex];
        });
      }, 5000);
    } else {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
        loadingIntervalRef.current = null;
      }
    }
    return () => {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  const handleSelectApiKey = async () => {
    try {
      await (window as any).aistudio.openSelectKey();
      // Assume success and update state, as hasSelectedApiKey might have a delay
      setApiKeySelected(true); 
    } catch (e) {
      console.error("Could not open API key selection", e);
      setError("Failed to open the API key selection dialog.");
    }
  };
  
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if(generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
      setGeneratedVideoUrl(null);
      setImageFile(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreviewUrl(previewUrl);
    }
  };

  const handleGenerateVideo = async () => {
    if (!imageFile) {
      setError('Please upload an image first.');
      return;
    }

    setIsLoading(true);
    setError(null);
    if(generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
    setGeneratedVideoUrl(null);
    
    try {
      const base64Image = await fileToBase64(imageFile);
      const ai = new GoogleGenAI({ apiKey: (process.env as any).API_KEY });

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        image: {
          imageBytes: base64Image,
          mimeType: imageFile.type,
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio,
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) {
        throw new Error('Video generation failed to produce a valid URI.');
      }

      const videoResponse = await fetch(`${downloadLink}&key=${(process.env as any).API_KEY}`);
      if (!videoResponse.ok) {
        throw new Error(`Failed to download the generated video: ${videoResponse.statusText}`);
      }

      const videoBlob = await videoResponse.blob();
      const videoUrl = URL.createObjectURL(videoBlob);
      setGeneratedVideoUrl(videoUrl);
      setImagePreviewUrl(null);

    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('Requested entity was not found')) {
        setError('Your API Key is invalid. Please select a valid key.');
        setApiKeySelected(false);
      } else {
        setError(err.message || 'An unknown error occurred during video generation.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!apiKeySelected) {
    return <div className="bg-gray-900 min-h-screen"><ApiKeySelectionScreen onSelectKey={handleSelectApiKey} /></div>;
  }

  return (
    <div className="bg-gray-900 text-gray-200 min-h-screen font-sans">
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <header className="bg-gray-900/70 backdrop-blur-md border-b border-gray-700 p-4 sticky top-0 z-10">
        <div className="container mx-auto flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <SparklesIcon className="w-6 h-6 text-blue-400" />
                Veo Fashion Model Generator
            </h1>
        </div>
      </header>
      <main className="container mx-auto p-4 md:p-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Controls Panel */}
          <div className="bg-gray-800 rounded-xl p-6 space-y-6 shadow-lg">
            <div>
              <label className="block text-lg font-semibold mb-2" htmlFor="image-upload">1. Upload Your Image</label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md">
                <div className="space-y-1 text-center">
                  <UploadIcon className="mx-auto h-12 w-12 text-gray-500" />
                  <div className="flex text-sm text-gray-400">
                    <label htmlFor="file-upload" className="relative cursor-pointer bg-gray-700 rounded-md font-medium text-blue-400 hover:text-blue-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-800 focus-within:ring-blue-500 px-2">
                      <span>Upload a file</span>
                      <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageChange} />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="prompt" className="block text-lg font-semibold mb-2">2. Describe the Action</label>
              <textarea
                id="prompt"
                rows={3}
                className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-white focus:ring-blue-500 focus:border-blue-500 transition"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>
            
            <div>
                <h3 className="text-lg font-semibold mb-2">3. Select Aspect Ratio</h3>
                <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => setAspectRatio('16:9')} className={`flex flex-col items-center justify-center p-4 border-2 rounded-lg transition ${aspectRatio === '16:9' ? 'border-blue-500 bg-blue-900/50' : 'border-gray-600 hover:border-gray-500'}`}>
                        <LandscapeIcon className="w-10 h-10 mb-2"/>
                        <span className="font-medium">Landscape (16:9)</span>
                    </button>
                    <button onClick={() => setAspectRatio('9:16')} className={`flex flex-col items-center justify-center p-4 border-2 rounded-lg transition ${aspectRatio === '9:16' ? 'border-blue-500 bg-blue-900/50' : 'border-gray-600 hover:border-gray-500'}`}>
                        <PortraitIcon className="w-10 h-10 mb-2"/>
                        <span className="font-medium">Portrait (9:16)</span>
                    </button>
                </div>
            </div>

            <button
              onClick={handleGenerateVideo}
              disabled={isLoading || !imageFile}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 text-lg transition-all transform hover:scale-105"
            >
              <SparklesIcon className="w-6 h-6"/>
              Generate Video
            </button>

             {error && <div className="bg-red-900/50 border border-red-500 text-red-300 px-4 py-3 rounded-md" role="alert">{error}</div>}
          </div>

          {/* Display Panel */}
          <div className="bg-gray-800 rounded-xl p-4 flex items-center justify-center aspect-w-16 aspect-h-9 shadow-lg">
             <div className="w-full h-full flex items-center justify-center bg-gray-900 rounded-md">
                {generatedVideoUrl && (
                  <video src={generatedVideoUrl} controls autoPlay loop className="max-w-full max-h-full rounded-md" />
                )}
                {!generatedVideoUrl && imagePreviewUrl && (
                  <img src={imagePreviewUrl} alt="Preview" className="max-w-full max-h-full object-contain rounded-md" />
                )}
                {!generatedVideoUrl && !imagePreviewUrl && (
                  <div className="text-center text-gray-500">
                    <p>Your generated video will appear here.</p>
                  </div>
                )}
             </div>
          </div>
        </div>
      </main>
    </div>
  );
}
