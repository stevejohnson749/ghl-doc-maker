'use client';

import { CheckCircle2, CircleDashed, Circle, CheckIcon } from 'lucide-react';

export default function ProgressSteps({ currentStep, status, error }) {
  const steps = [
    { id: 1, label: 'Upload', statusArr: ['uploaded'] },
    { id: 2, label: 'Transcription', statusArr: ['transcribing'] },
    { id: 3, label: 'AI Generation', statusArr: ['ready', 'generating'] },
    { id: 4, label: 'Create Documents', statusArr: ['processed', 'generating-docs'] },
    { id: 5, label: 'Google Drive', statusArr: ['generated', 'uploading-drive'] },
    { id: 6, label: 'Complete', statusArr: ['complete'] },
  ];

  const getStepState = (stepObj) => {
    if (status === 'error' && stepObj.id === currentStep) return 'error';
    if (status === 'complete' && stepObj.id === currentStep) return 'completed';
    if (stepObj.id < currentStep) return 'completed';
    if (stepObj.id === currentStep) return 'current';
    return 'pending';
  };

  return (
    <div className="w-full max-w-4xl mx-auto glass rounded-2xl p-6 sm:p-8 border border-slate-700/50 shadow-xl overflow-hidden mb-8">
      <h3 className="text-xl font-semibold text-white mb-6">Pipeline Status</h3>
      
      <div className="relative">
        <div className="absolute top-5 left-[3%] right-[3%] h-[2px] bg-slate-800 -z-10 rounded"></div>
        <div 
          className="absolute top-5 left-[3%] h-[2px] bg-blue-500 -z-10 rounded transition-all duration-500"
          style={{ width: `${Math.max(0, (currentStep - 1) * 20)}%` }}
        ></div>

        <div className="flex justify-between relative z-10">
          {steps.map((step) => {
            const state = getStepState(step);
            
            return (
              <div key={step.id} className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
                  state === 'completed' ? 'bg-blue-600 border-2 border-blue-400 shadow-blue-900/50' :
                  state === 'current' ? 'bg-slate-800 border-2 border-blue-500 shadow-blue-500/30' :
                  state === 'error' ? 'bg-red-900 border-2 border-red-500 shadow-red-900/50' :
                  'bg-slate-900 border-2 border-slate-700'
                }`}>
                  {state === 'completed' ? <CheckIcon className="w-5 h-5 text-white" /> :
                   state === 'current' ? <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse-glow" /> :
                   state === 'error' ? <XIcon className="w-5 h-5 text-red-500" /> :
                   <div className="w-3 h-3 bg-slate-600 rounded-full" />}
                </div>
                
                <span className={`mt-3 text-xs sm:text-sm font-medium text-center transition-colors ${
                  state === 'completed' ? 'text-blue-400' :
                  state === 'current' ? 'text-white' :
                  state === 'error' ? 'text-red-400' :
                  'text-slate-500'
                }`}>
                  {step.label}
                </span>

                {state === 'current' && status !== 'error' && (
                  <span className="text-[10px] text-blue-300/70 mt-1 uppercase tracking-wider animate-pulse">Processing...</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
          <p className="text-red-400 text-sm font-medium">Pipeline Error:</p>
          <p className="text-slate-300 text-sm mt-1">{error}</p>
        </div>
      )}
    </div>
  );
}

function XIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
