
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { AppStep, GeneratedImage, User, EditOptions } from './types';
import { INITIAL_STYLES, EDIT_PRESETS, MAX_FREE_PROCESSES, MAX_EDITS_PER_PROCESS, PRICING_TIERS } from './constants';
import { generateImageWithGemini } from './services/geminiService';
import { UploadIcon, SparklesIcon, ArrowPathIcon, CheckCircleIcon, EyeIcon, ArrowUturnLeftIcon, CheckIcon, DownloadIcon, GoogleIcon } from './components/icons';
import { Loader } from './components/Loader';
import { Modal } from './components/Modal';
import { EmailModal } from './components/EmailModal';
import { PricingPage } from './components/PricingPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErrorNotification } from './components/ErrorNotification';
import { getUserFriendlyError } from './utils/errorMessages';

const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [mimeString, base64] = result.split(',');
      const mimeType = mimeString.match(/:(.*?);/)?.[1];
      if (base64 && mimeType) {
        resolve({ base64, mimeType });
      } else {
        reject(new Error("Failed to parse file data."));
      }
    };
    reader.onerror = error => reject(error);
  });
};

const downloadImage = (src: string, filename: string) => {
    const link = document.createElement('a');
    link.href = src;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

// Sub-components
const Header: React.FC<{ user: User; onLoginClick: () => void; onPricingClick: () => void; onLogoClick: () => void; }> = ({ user, onLoginClick, onPricingClick, onLogoClick }) => (
    <header className="fixed top-0 left-0 right-0 p-4 flex justify-between items-center w-full max-w-7xl mx-auto z-40 bg-base-100/80 backdrop-blur-sm">
        <button
          onClick={onLogoClick}
          className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-80 transition-opacity touch-button focus-visible-ring"
          title="Back to home"
        >
          Headshot Whisperer
        </button>
        <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={onPricingClick}
              className="text-sm font-medium text-gray-400 hover:text-white transition-colors px-3 py-2 rounded touch-button focus-visible-ring"
              title="View pricing plans"
              aria-label="View pricing plans"
            >
              Pricing
            </button>
            <button
              onClick={onLoginClick}
              className="text-sm font-medium bg-brand-primary text-white px-3 sm:px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors touch-button focus-visible-ring"
              title={user.isLoggedIn ? 'View account settings' : 'Login or sign up'}
              aria-label={user.isLoggedIn ? 'My Account' : 'Login'}
            >
              {user.isLoggedIn ? 'Account' : 'Login'}
            </button>
        </div>
    </header>
);

const ImageUploader: React.FC<{ onImageUpload: (file: File) => void; isLoading: boolean; }> = ({ onImageUpload, isLoading }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isLoading) setIsDragging(true);
    };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0 && !isLoading) {
            onImageUpload(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };

    return (
    <div className="text-center p-4 sm:p-8 pt-20 sm:pt-24 pb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-brand-secondary">Headshot Whisperer</h1>
        <p className="text-lg text-gray-400 mb-8 max-w-2xl mx-auto px-4">Upload a photo and get professional headshots in minutes. Perfect for LinkedIn, marketing, and more.</p>
        <div className="max-w-xl mx-auto">
            <label htmlFor="file-upload" className="cursor-pointer group block">
                <div onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop}
                     className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 transition-colors bg-base-200/50 ${isDragging ? 'border-brand-primary bg-base-300/30' : 'border-base-300 group-hover:border-brand-primary'}`}
                     role="presentation"
                     aria-label="Drag and drop area for image upload">
                    <UploadIcon className="w-12 h-12 mx-auto text-gray-500 group-hover:text-brand-primary transition-colors" aria-hidden="true" />
                    <p className="mt-4 text-base-content font-semibold">Click to upload or drag & drop</p>
                    <p className="text-sm text-gray-500 mt-1">PNG, JPG, or WEBP (max 10MB)</p>
                </div>
                <input
                  id="file-upload"
                  name="file-upload"
                  type="file"
                  className="sr-only"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => e.target.files && onImageUpload(e.target.files[0])}
                  disabled={isLoading}
                  aria-label="Upload image file"
                />
            </label>
        </div>
        <p className="text-xs text-gray-500 mt-6 max-w-md mx-auto px-4">High-resolution headshots look best. We process your image locally and don't store it.</p>
    </div>
    );
};

const StyleSelector: React.FC<{ onGenerate: (styleId: string) => void; generatingStyles: Record<string, boolean>; previewImages: Record<string, string>; }> =
({ onGenerate, generatingStyles, previewImages }) => (
    <div className="w-full text-center pt-16">
        <h2 className="text-3xl font-bold mb-2">Step 1: Choose Your Style</h2>
        <p className="text-gray-400 mb-8">Click a style to generate four high-quality variations.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {INITIAL_STYLES.map(style => {
                const isGenerating = generatingStyles[style.id];
                const previewImageSrc = previewImages[style.id];
                return (
                    <div key={style.id} className="bg-base-200 rounded-xl border border-base-300 flex flex-col overflow-hidden">
                        <div className="relative aspect-square w-full bg-base-300">
                             <img src={previewImageSrc} alt={`${style.name} preview`} className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                             <div className="absolute bottom-0 left-0 p-4">
                                <h3 className="text-lg font-bold text-white">{style.name}</h3>
                                <p className="text-sm text-gray-300">{style.description}</p>
                             </div>
                        </div>
                        <div className="p-4">
                            <button onClick={() => onGenerate(style.id)} disabled={isGenerating} className="w-full px-4 py-2 bg-brand-primary text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-gray-500 transition-colors flex items-center justify-center">
                                {isGenerating ? <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin mr-2"></div> : <SparklesIcon className="w-5 h-5 mr-2" />}
                                {isGenerating ? 'Generating...' : 'Generate 4 Variations'}
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    </div>
);

const RefinementViewer: React.FC<{ images: GeneratedImage[]; styleName: string; onSelect: (image: GeneratedImage) => void; onBack: () => void; onDownload: (src: string) => void; }> =
({ images, styleName, onSelect, onBack, onDownload }) => (
    <div className="w-full pt-16">
        <div className="text-center">
             <button onClick={onBack} className="flex items-center text-sm text-gray-400 hover:text-white transition-colors mb-4 mx-auto">
                <ArrowUturnLeftIcon className="w-4 h-4 mr-2" /> Back to Styles
            </button>
            <h2 className="text-3xl font-bold mb-2">Step 2: Refine Your Choice for '{styleName}'</h2>
            <p className="text-gray-400 mb-8">Download your favorites or select one to apply custom edits.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {images.map(image => (
                <div key={image.id} className="bg-base-200 rounded-xl border border-base-300 overflow-hidden flex flex-col">
                    <img src={image.src} alt={image.style} className="w-full h-auto object-cover aspect-square" />
                    <div className="p-4 mt-auto grid grid-cols-2 gap-3">
                        <button onClick={() => onDownload(image.src)} className="w-full flex items-center justify-center px-3 py-2 bg-base-300 text-white font-semibold rounded-lg hover:bg-base-100 transition-colors">
                            <DownloadIcon className="w-5 h-5 mr-2" /> Download
                        </button>
                        <button onClick={() => onSelect(image)} className="w-full flex items-center justify-center px-3 py-2 bg-brand-primary text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                            <CheckIcon className="w-5 h-5 mr-2" /> Select
                        </button>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const Editor: React.FC<{ image: GeneratedImage; onEdit: (options: EditOptions) => void; onFinalize: () => void; onBack: () => void; remainingGenerations: number; onLimitReached: () => void; onDownload: (src: string) => void; }> =
({ image, onEdit, onFinalize, onBack, remainingGenerations, onLimitReached, onDownload }) => {
    const [editOptions, setEditOptions] = useState<EditOptions>({ outfit: '', background: '', enhancements: '', customPrompt: '' });
    const canGenerate = remainingGenerations > 0;

    const handleGenerateClick = () => {
        if (canGenerate) {
            onEdit(editOptions);
        } else {
            onLimitReached();
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start pt-16">
            <div className="w-full">
                <button onClick={onBack} className="flex items-center text-sm text-gray-400 hover:text-white transition-colors mb-4">
                    <ArrowUturnLeftIcon className="w-4 h-4 mr-2" /> Back to Variations
                </button>
                <h2 className="text-3xl font-bold mb-2 text-center lg:text-left">Step 3: Finalize Your Headshot</h2>
                <img src={image.src} alt="Final headshot" className="rounded-xl w-full aspect-square object-cover" />
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <button onClick={() => onDownload(image.src)} className="w-full flex items-center justify-center px-4 py-3 bg-base-300 text-white font-bold rounded-lg hover:bg-base-100 transition-colors">
                        <DownloadIcon className="w-5 h-5 mr-2" />
                        Download
                    </button>
                    <button onClick={onFinalize} className="w-full flex items-center justify-center px-4 py-3 bg-brand-secondary text-white font-bold rounded-lg hover:bg-green-600 transition-colors">
                        <CheckCircleIcon className="w-5 h-5 mr-2"/>
                        Finalize & Complete
                    </button>
                </div>
            </div>
            <div className="bg-base-200 p-6 rounded-xl">
                 <div className="space-y-4">
                    {Object.entries(EDIT_PRESETS).map(([key, options]) => (
                        <div key={key}>
                            <label htmlFor={key} className="block text-sm font-medium text-gray-300 capitalize mb-1">{key}</label>
                            <select id={key} name={key} className="block w-full bg-base-300 border-gray-600 rounded-md shadow-sm focus:ring-brand-primary focus:border-brand-primary sm:text-sm text-white py-2 px-3"
                                value={editOptions[key as keyof typeof EDIT_PRESETS]}
                                onChange={(e) => setEditOptions(prev => ({ ...prev, [key]: e.target.value }))}>
                                <option value="">Select {key}...</option>
                                {Object.keys(options).map(option => <option key={option} value={option}>{option}</option>)}
                            </select>
                        </div>
                    ))}
                    <div>
                        <label htmlFor="custom-prompt" className="block text-sm font-medium text-gray-300 mb-1">Custom Edits</label>
                        <textarea id="custom-prompt" name="custom-prompt" rows={3} className="block w-full bg-base-300 border-gray-600 rounded-md shadow-sm focus:ring-brand-primary focus:border-brand-primary sm:text-sm text-white p-2"
                            placeholder="e.g., 'Change hair color to black', 'Add a subtle smile'"
                            value={editOptions.customPrompt}
                            onChange={(e) => setEditOptions(prev => ({...prev, customPrompt: e.target.value }))}
                        />
                    </div>
                    <div className="pt-2">
                        <button onClick={handleGenerateClick} className="w-full flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-brand-primary hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors">
                            <SparklesIcon className="w-5 h-5 mr-2" />
                            {canGenerate ? 'Generate New Version' : 'Edit Limit Reached'}
                        </button>
                        <p className="text-center text-sm text-gray-500 mt-2">
                            {remainingGenerations} {remainingGenerations === 1 ? 'edit' : 'edits'} remaining for this headshot.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const FinalizeScreen: React.FC<{ user: User; image: GeneratedImage; onStartNew: () => void; onSignUp: () => void; onDownload: (src: string) => void; onBackToVariations: () => void; }> =
({ user, image, onStartNew, onSignUp, onDownload, onBackToVariations }) => (
    <div className="w-full text-center pt-16 flex flex-col items-center">
        <h2 className="text-3xl font-bold mb-2">Your Headshot is Ready!</h2>
        <p className="text-gray-400 mb-8 max-w-lg">Congratulations! Download your final image below. What would you like to do next?</p>
        <img src={image.src} alt="Finalized headshot" className="rounded-xl w-full max-w-md aspect-square object-cover mb-6" />
        <div className="flex flex-wrap justify-center gap-4 mb-8">
            <button onClick={onBackToVariations} className="flex items-center justify-center px-6 py-3 bg-base-200 text-white font-bold rounded-lg hover:bg-base-300 transition-colors">
                <ArrowUturnLeftIcon className="w-5 h-5 mr-2" />
                Back to Variations
            </button>
            <button onClick={() => onDownload(image.src)} className="flex items-center justify-center px-6 py-3 bg-base-200 text-white font-bold rounded-lg hover:bg-base-300 transition-colors">
                <DownloadIcon className="w-5 h-5 mr-2" />
                Download
            </button>
            <button onClick={onStartNew} className="flex items-center justify-center px-6 py-3 bg-brand-primary text-white font-bold rounded-lg hover:bg-indigo-700 transition-colors">
                <ArrowPathIcon className="w-5 h-5 mr-2" />
                Start New Headshot
            </button>
        </div>
        {!user.isLoggedIn && (
            <div className="bg-base-200 p-8 rounded-2xl w-full max-w-2xl">
                <h3 className="text-2xl font-bold mb-2">Enjoying Headshot Whisperer?</h3>
                <p className="text-gray-400 mb-6">Create a free account to save your creations and get {MAX_FREE_PROCESSES - 1} more free headshot processes.</p>
                <button onClick={onSignUp} className="bg-brand-secondary text-white font-bold py-3 px-6 rounded-lg hover:bg-green-600 transition-colors">
                    Sign Up For Free
                </button>
            </div>
        )}
    </div>
);

const PricingScreen: React.FC<{ onSelectTier: () => void; onClose: () => void; onJoinWaitlist: () => void; }> = ({ onSelectTier, onClose, onJoinWaitlist }) => (
    <div className="w-full text-center pt-16 flex flex-col items-center">
         <button onClick={onClose} className="flex items-center text-sm text-gray-400 hover:text-white transition-colors mb-4 mx-auto">
                <ArrowUturnLeftIcon className="w-4 h-4 mr-2" /> Back to App
            </button>
        <h2 className="text-4xl font-extrabold mb-2">Find a plan that's right for you</h2>
        <p className="text-gray-400 mb-12 max-w-2xl">Get started for free or unlock unlimited power with our Pro and Business plans.</p>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full max-w-6xl">
            {PRICING_TIERS.map(tier => (
                <div key={tier.name} className={`bg-base-200 p-8 rounded-2xl border-2 ${tier.name === 'Pro' ? 'border-brand-primary' : 'border-base-300'} flex flex-col`}>
                    <h3 className="text-2xl font-bold">{tier.name}</h3>
                    <div className="my-4">
                        <span className="text-5xl font-extrabold">{tier.price}</span>
                        {tier.price_period && <span className="text-gray-400">{tier.price_period}</span>}
                    </div>
                    <ul className="space-y-3 text-left my-6">
                        {tier.features.map(feature => (
                            <li key={feature} className="flex items-center">
                                <CheckIcon className="w-5 h-5 mr-3 text-brand-secondary" />
                                <span className="text-gray-300">{feature}</span>
                            </li>
                        ))}
                    </ul>
                    <button onClick={tier.name === 'Pro' ? onJoinWaitlist : onSelectTier} disabled={tier.isCurrent} className={`mt-auto w-full py-3 rounded-lg font-bold transition-colors ${tier.name === 'Pro' ? 'bg-brand-primary text-white hover:bg-indigo-700' : 'bg-base-300 hover:bg-opacity-80'} disabled:bg-gray-600 disabled:cursor-not-allowed`}>
                        {tier.cta}
                    </button>
                </div>
            ))}
        </div>
    </div>
);


export default function App() {
    const [step, setStep] = useState<AppStep>(AppStep.UPLOAD);
    const [originalImage, setOriginalImage] = useState<{ base64: string; mimeType: string; id: string } | null>(null);
    const [previewImages, setPreviewImages] = useState<Record<string, string>>({});
    const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
    const [activeStyle, setActiveStyle] = useState<{ id: string, name: string } | null>(null);
    const [imageForEditing, setImageForEditing] = useState<GeneratedImage | null>(null);
    const [finalizedImage, setFinalizedImage] = useState<GeneratedImage | null>(null);
    
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [generatingStyles, setGeneratingStyles] = useState<Record<string, boolean>>({});
    const [error, setError] = useState<string | null>(null);
    
    const [user, setUser] = useState<User>(() => {
        try {
            const savedUser = localStorage.getItem('aiHeadshotUser');
            return savedUser ? JSON.parse(savedUser) : { isLoggedIn: false, completedProcesses: 0, currentPhotoEditCount: 0 };
        } catch {
            return { isLoggedIn: false, completedProcesses: 0, currentPhotoEditCount: 0 };
        }
    });

    useEffect(() => {
        localStorage.setItem('aiHeadshotUser', JSON.stringify(user));
    }, [user]);

    const [showAuthModal, setShowAuthModal] = useState(false);
    const [showGoogleSignUpModal, setShowGoogleSignUpModal] = useState(false);
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [showPricingModal, setShowPricingModal] = useState(false);
    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [previousStep, setPreviousStep] = useState<AppStep>(AppStep.UPLOAD);

    // Track if email modal has been shown in this session
    useEffect(() => {
        const emailModalShown = sessionStorage.getItem('emailModalShownThisSession');
        if (!emailModalShown) {
            // Initialize as false - will be set to true when first generation completes
            sessionStorage.setItem('emailModalShownThisSession', 'false');
        }
    }, []);

    const remainingEdits = useMemo(() => MAX_EDITS_PER_PROCESS - user.currentPhotoEditCount, [user.currentPhotoEditCount]);

    const handleGeneratePreviews = useCallback(async (image: {base64: string; mimeType: string}) => {
        setLoadingMessage('Generating style previews...');
        try {
            const previewPromises = INITIAL_STYLES.map(style =>
                generateImageWithGemini(image.base64, image.mimeType, `A quick preview of a ${style.prompt}`)
                    .then(src => ({ styleId: style.id, src: `data:${image.mimeType};base64,${src}` }))
            );

            const results = await Promise.all(previewPromises);
            const previews = results.reduce((acc, result) => {
                acc[result.styleId] = result.src;
                return acc;
            }, {} as Record<string, string>);

            setPreviewImages(previews);
            setStep(AppStep.STYLE_SELECTION);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to generate previews.');
            setStep(AppStep.UPLOAD); // Go back if previews fail
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleImageUpload = useCallback(async (file: File) => {
        if (user.completedProcesses >= 1 && !user.isLoggedIn) {
            setPendingFile(file);
            setShowAuthModal(true);
            return;
        }
        if (user.completedProcesses >= MAX_FREE_PROCESSES) {
            setShowUpgradeModal(true);
            return;
        }

        setIsLoading(true);
        setLoadingMessage('Preparing your photo...');
        setPendingFile(null);

        try {
            const { base64, mimeType } = await fileToBase64(file);
            const photoId = new Date().toISOString();
            const img = { base64, mimeType, id: photoId };
            setOriginalImage(img);
            setUser(prev => ({ ...prev, currentPhotoEditCount: 0 }));
            handleGeneratePreviews(img);
        } catch (err) {
            setError('Failed to process image. Please try another file.');
            setIsLoading(false);
        }
    }, [user.completedProcesses, user.isLoggedIn, handleGeneratePreviews]);

    const handleGenerateStyleVariations = useCallback(async (styleId: string) => {
        if (!originalImage) return;

        setGeneratingStyles(prev => ({...prev, [styleId]: true}));
        const style = INITIAL_STYLES.find(s => s.id === styleId);
        if (!style) return;

        try {
            const promises = Array(4).fill(0).map(() =>
                generateImageWithGemini(originalImage.base64, originalImage.mimeType, `Generate a high-quality, professional headshot based on the uploaded photo. Style: ${style.prompt}`)
            );
            const results = await Promise.all(promises);
            const variations: GeneratedImage[] = results.map((src, index) => ({
                id: `${originalImage.id}-${style.id}-${index}`,
                src: `data:${originalImage.mimeType};base64,${src}`,
                prompt: style.prompt,
                style: style.name,
            }));
            setGeneratedImages(variations);
            setActiveStyle({id: style.id, name: style.name});
            setStep(AppStep.REFINEMENT);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setGeneratingStyles(prev => ({...prev, [styleId]: false}));
        }
    }, [originalImage]);

    const handleSelectForEditing = (image: GeneratedImage) => {
        setImageForEditing(image);
        setStep(AppStep.EDITING);
    };

    const handleEditImage = useCallback(async (options: EditOptions) => {
        if (!originalImage || !imageForEditing || remainingEdits <= 0) return;

        setIsLoading(true);
        setLoadingMessage('Applying your custom edits...');
        
        const originalBase64 = imageForEditing.src.split(',')[1];

        const editInstructions: string[] = [];
        if (options.outfit) editInstructions.push(EDIT_PRESETS.outfit[options.outfit]);
        if (options.background) editInstructions.push(EDIT_PRESETS.background[options.background]);
        if (options.enhancements) editInstructions.push(EDIT_PRESETS.enhancements[options.enhancements]);
        if (options.customPrompt) editInstructions.push(options.customPrompt);

        let finalPrompt = `This is a headshot in the style of "${imageForEditing.style}: ${imageForEditing.prompt}". Edit the image with the following changes: ${editInstructions.join('. ')}.`;
        if (editInstructions.length === 0) {
            finalPrompt = `Regenerate this headshot in the style of "${imageForEditing.style}: ${imageForEditing.prompt}" with a slight variation.`
        }
        
        try {
            const resultBase64 = await generateImageWithGemini(originalBase64, originalImage.mimeType, finalPrompt);
            const newImage: GeneratedImage = {
                ...imageForEditing,
                id: `edited-${new Date().getTime()}`,
                src: `data:${originalImage.mimeType};base64,${resultBase64}`
            };
            setImageForEditing(newImage);
            setUser(prev => ({ ...prev, currentPhotoEditCount: prev.currentPhotoEditCount + 1 }));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    }, [originalImage, imageForEditing, remainingEdits]);

    const handleFinalize = () => {
        if (imageForEditing) {
            setFinalizedImage(imageForEditing);
            setUser(prev => ({...prev, completedProcesses: prev.completedProcesses + 1}));
            setStep(AppStep.FINALIZE);

            // Show email modal after first successful generation (only once per session)
            const currentProcesses = user.completedProcesses + 1; // +1 because state hasn't updated yet
            const emailModalShown = sessionStorage.getItem('emailModalShownThisSession');
            if (currentProcesses === 1 && emailModalShown === 'false') {
                setTimeout(() => {
                    setShowEmailModal(true);
                    sessionStorage.setItem('emailModalShownThisSession', 'true');
                    console.log('[Analytics] Email modal shown', { trigger: 'post-first-generation' });
                }, 1000);
            }
        }
    };
    
    const handleStartNew = () => {
        setStep(AppStep.UPLOAD);
        setOriginalImage(null);
        setPreviewImages({});
        setGeneratedImages([]);
        setActiveStyle(null);
        setImageForEditing(null);
        setFinalizedImage(null);
        setError(null);
    };

    const handleSignUp = () => {
        setShowAuthModal(false);
        setShowGoogleSignUpModal(true);
    }
    
    const handleGoogleSignUp = () => {
        setUser(prev => ({ ...prev, isLoggedIn: true, completedProcesses: 0 }));
        setShowGoogleSignUpModal(false);
        if (pendingFile) {
            handleImageUpload(pendingFile);
        }
    };

    const handleOpenPricing = () => {
        setPreviousStep(step);
        setStep(AppStep.PRICING);
    };

    const handleClosePricing = () => {
        setStep(previousStep);
    };

    const renderStep = () => {
        switch (step) {
            case AppStep.UPLOAD:
                return <ImageUploader onImageUpload={handleImageUpload} isLoading={isLoading} />;
            case AppStep.STYLE_SELECTION:
                return originalImage && <StyleSelector onGenerate={handleGenerateStyleVariations} generatingStyles={generatingStyles} previewImages={previewImages} />;
            case AppStep.REFINEMENT:
                return <RefinementViewer images={generatedImages} styleName={activeStyle?.name || ''} onSelect={handleSelectForEditing} onBack={() => setStep(AppStep.STYLE_SELECTION)} onDownload={(src) => downloadImage(src, `${activeStyle?.name}-headshot.png`)} />;
            case AppStep.EDITING:
                return imageForEditing && <Editor image={imageForEditing} onEdit={handleEditImage} onFinalize={handleFinalize} remainingGenerations={remainingEdits} onBack={() => setStep(AppStep.REFINEMENT)} onLimitReached={() => setShowGoogleSignUpModal(true)} onDownload={(src) => downloadImage(src, `edited-headshot-${Date.now()}.png`)} />;
            case AppStep.FINALIZE:
                 return finalizedImage && <FinalizeScreen user={user} image={finalizedImage} onStartNew={handleStartNew} onSignUp={handleSignUp} onDownload={(src) => downloadImage(src, 'final-headshot.png')} onBackToVariations={() => setStep(AppStep.REFINEMENT)} />
            case AppStep.PRICING:
                return <PricingScreen onClose={handleClosePricing} onSelectTier={() => {}} onJoinWaitlist={() => setShowEmailModal(true)}/>;
            default:
                return <ImageUploader onImageUpload={handleImageUpload} isLoading={isLoading} />;
        }
    };

    return (
        <ErrorBoundary>
            <div className="min-h-screen bg-base-100 flex flex-col items-center p-4 sm:p-6 lg:p-8 pt-20 relative">
                <Header user={user} onLoginClick={handleSignUp} onPricingClick={handleOpenPricing} onLogoClick={handleStartNew} />
                {isLoading && <Loader message={loadingMessage} />}

                <Modal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} title="Sign Up to Continue">
                <div className="text-gray-300">
                    <p className="mb-6">You've completed your first headshot process! Create a free account to continue.</p>
                    <button onClick={handleSignUp} className="w-full bg-brand-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 transition-colors">Sign Up For Free</button>
                    <p className="text-xs text-gray-500 text-center mt-4">Get {MAX_FREE_PROCESSES - 1} more free processes by signing up.</p>
                </div>
            </Modal>
            
            <Modal isOpen={showGoogleSignUpModal} onClose={() => setShowGoogleSignUpModal(false)} title="Create Your Free Account">
                 <div className="text-gray-300">
                    <p className="mb-6 text-center">Sign up to unlock more free processes, save your creations, and access pro features.</p>
                    <button onClick={handleGoogleSignUp} className="w-full bg-white text-gray-800 font-bold py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center">
                        <GoogleIcon className="w-6 h-6 mr-3" />
                        Sign Up with Google
                    </button>
                    <p className="text-xs text-gray-500 text-center mt-4">By signing up, you agree to our Terms of Service.</p>
                </div>
            </Modal>

            <Modal isOpen={showUpgradeModal} onClose={() => setShowUpgradeModal(false)} title="Upgrade to Pro">
                <div className="text-gray-300">
                    <p className="mb-6">You've used all your free processes. Upgrade to Pro for unlimited photos and generations.</p>
                    <button onClick={() => { setShowUpgradeModal(false); handleOpenPricing(); }} className="w-full bg-brand-secondary text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors">View Plans</button>
                    <p className="text-xs text-gray-500 text-center mt-4">Unlock all features and generate without limits.</p>
                </div>
            </Modal>

            <EmailModal
                isOpen={showEmailModal}
                onClose={() => setShowEmailModal(false)}
                source="post-generation"
            />

            {error && (
                <ErrorNotification
                    message={getUserFriendlyError(error)}
                    onDismiss={() => setError(null)}
                />
            )}

                <main className="w-full max-w-7xl mx-auto">
                    {renderStep()}
                </main>
            </div>
        </ErrorBoundary>
    );
}
