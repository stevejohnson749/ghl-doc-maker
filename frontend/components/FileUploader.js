'use client';

import { useState, useRef } from 'react';
import { UploadCloud, FileType, FileAudio, FileVideo, FileText, Send, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export default function FileUploader({ onStartProcess, isProcessing }) {
  const [clientName, setClientName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [documentType, setDocumentType] = useState('pre-sales');
  const [textInput, setTextInput] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const handleFileSelection = (selectedFile) => {
    setError('');
    // Valid types matching backend ALLOWED_TYPES
    const validTypes = [
      'text/plain', 'application/pdf', 'text/markdown', 'text/csv',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/x-m4a', 'audio/flac',
      'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo'
    ];
    
    if (!validTypes.includes(selectedFile.type)) {
      setError('Unsupported file type. Please upload PDF, TXT, Audio, or Video.');
      return;
    }
    
    if (selectedFile.size > 500 * 1024 * 1024) {
      setError('File size must be less than 500MB.');
      return;
    }
    
    setFile(selectedFile);
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    if (!clientName.trim() || !projectName.trim()) {
      setError('Client Name and Project Name are required.');
      return;
    }
    
    if (!file && !textInput.trim()) {
      setError('Please provide either text input or a file upload.');
      return;
    }
    
    onStartProcess({ clientName, projectName, documentType, textInput, file });
  };

  const getFileIcon = (type) => {
    if (type.startsWith('audio/')) return <FileAudio className="h-8 w-8 text-purple-400" />;
    if (type.startsWith('video/')) return <FileVideo className="h-8 w-8 text-pink-400" />;
    if (type === 'application/pdf') return <FileType className="h-8 w-8 text-red-500" />;
    return <FileText className="h-8 w-8 text-blue-400" />;
  };

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 sm:p-8 w-full max-w-4xl mx-auto border border-slate-700/50 shadow-2xl relative overflow-hidden">
      {isProcessing && (
        <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl">
          <div className="text-center">
            <div className="h-12 w-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="font-semibold text-lg text-white">Starting Pipeline...</p>
          </div>
        </div>
      )}
      
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-300">New Document</h2>
        <p className="text-slate-400 mt-2 text-sm">Upload raw client requirements via text, audio, or video.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-3">
          <X className="h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Client Name <span className="text-red-400">*</span></label>
          <input 
            type="text" 
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            placeholder="Acme Corp"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            disabled={isProcessing}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Project / Proposal Name <span className="text-red-400">*</span></label>
          <input 
            type="text" 
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            placeholder="Q3 Data Platform Migration"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            disabled={isProcessing}
          />
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">Document Type <span className="text-red-400">*</span></label>
        <select
          className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
          value={documentType}
          onChange={(e) => setDocumentType(e.target.value)}
          disabled={isProcessing}
        >
          <option value="pre-sales">Pre Sales Document</option>
          <option value="technical-approach">Technical approach document</option>
        </select>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">Raw Text Input (Optional if file uploaded)</label>
        <textarea 
          className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all min-h-[120px] resize-y"
          placeholder="Paste meeting notes, raw emails, or any unstructured project context here..."
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          disabled={isProcessing}
        />
      </div>

      <div className="mb-8 relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-slate-800"></div>
        </div>
        <div className="relative flex justify-center">
          <span className="bg-slate-950 px-3 text-sm text-slate-500 rounded-full border border-slate-800">AND / OR</span>
        </div>
      </div>

      <div className="mb-8">
        <label className="block text-sm font-medium text-slate-300 mb-2">Upload Reference File (PDF, Audio, Video)</label>
        
        {!file ? (
          <div 
            className={cn(
              "border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200",
              dragActive ? "border-blue-500 bg-blue-500/5" : "border-slate-700 hover:border-slate-500 hover:bg-slate-800/20"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input 
              ref={fileInputRef}
              type="file" 
              className="hidden" 
              onChange={handleChange}
              accept=".pdf,.txt,.md,.csv,audio/*,video/*"
              disabled={isProcessing}
            />
            
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="h-16 w-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-2">
                <UploadCloud className="h-8 w-8 text-blue-400" />
              </div>
              <p className="text-slate-300 font-medium">Drag & drop your file here</p>
              <p className="text-slate-500 text-sm max-w-xs mx-auto">Supports PDF, MP3, WAV, MP4 less than 500MB</p>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-lg transition-colors"
                disabled={isProcessing}
              >
                Browse Files
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-4 flex items-center gap-4">
            <div className="shrink-0 p-3 bg-slate-900 rounded-lg">
              {getFileIcon(file.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-slate-200 font-medium truncate">{file.name}</p>
              <p className="text-slate-500 text-xs mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
            <button 
              type="button"
              onClick={removeFile}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors shrink-0"
              disabled={isProcessing}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isProcessing || (!file && !textInput.trim()) || !clientName.trim() || !projectName.trim()}
          className="group relative flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white font-bold rounded-xl transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform flex items-center justify-center"></div>
          <span className="relative z-10">Generate AI Proposal</span>
          <Send className="relative z-10 w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </form>
  );
}
