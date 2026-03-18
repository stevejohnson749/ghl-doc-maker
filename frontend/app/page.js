'use client';

import { useState } from 'react';
import FileUploader from '@/components/FileUploader';
import ProgressSteps from '@/components/ProgressSteps';
import DocumentPreview from '@/components/DocumentPreview';
import api from '@/utils/api';

export default function Home() {
  const [currentStep, setCurrentStep] = useState(1);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [documentData, setDocumentData] = useState(null);

  const fetchDocument = async (documentId) => {
    const res = await api.get(`/documents/${documentId}`);

    setDocumentData(res.data.data);
  };

  const startPipeline = async (formData) => {
    try {
      setError('');
      setStatus('uploaded');
      setCurrentStep(1);

      // 1. Upload
      const uploadData = new FormData();
      uploadData.append('clientName', formData.clientName);
      uploadData.append('projectName', formData.projectName);
      if (formData.documentType) uploadData.append('documentType', formData.documentType);
      if (formData.textInput) uploadData.append('text', formData.textInput);
      if (formData.file) uploadData.append('file', formData.file);

      const uploadRes = await api.post('/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const docId = uploadRes.data.data.documentId;
      await fetchDocument(docId);

      // Update state for UI before moving to next step
      setCurrentStep(2);
      setStatus('transcribing');

      // 2. Process (Transcription & AI)
      const processRes = await api.post('/process', { documentId: docId });
      await fetchDocument(docId);

      setCurrentStep(4);
      setStatus('generating-docs');

      // 3. Generate Docs (DOCX + PDF)
      const generateRes = await api.post('/generate-doc', { documentId: docId });
      await fetchDocument(docId);

      setCurrentStep(5);
      setStatus('uploading-drive');

      // 4. Upload to Google Drive
      try {
        await api.post('/upload-to-drive', { documentId: docId });
        await fetchDocument(docId);
        setCurrentStep(6);
        setStatus('complete');
      } catch (driveErr) {
        // Drive upload failed, but docs are generated
        console.error('Drive upload error:', driveErr);
        // Note: The backend returns 500 but keeps status as 'generated'
        setCurrentStep(5);
        setStatus('error');
        setError('Failed to upload to Google Drive. You can retry from the document preview.');
      }

    } catch (err) {
      console.error('Pipeline error:', err);
      setStatus('error');
      setError(err.response?.data?.error || err.message || 'An unexpected error occurred during the pipeline.');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-140px)] py-12 space-y-8 animate-in fade-in zoom-in duration-700">

      {/* Title / Hero */}
      {!documentData && status === 'idle' && (
        <div className="text-center max-w-2xl mb-8">
          <h1 className="text-5xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-blue-500 mb-6 drop-shadow-sm tracking-tight text-balance">
            Enterprise Content to <br /> Proposals in Seconds
          </h1>
          <p className="text-lg md:text-xl text-slate-400 font-light leading-relaxed">
            Upload raw sales calls, raw text, or PDFs. Our AI analyzes the content against the knowledge base and generates beautifully formatted proposals.
          </p>
        </div>
      )}

      {/* Main Content Area */}
      <div className="w-full">
        {status !== 'idle' && (
          <ProgressSteps
            currentStep={currentStep}
            status={status}
            error={error}
          />
        )}

        {status === 'idle' ? (
          <FileUploader onStartProcess={startPipeline} isProcessing={status !== 'idle'} />
        ) : documentData?.status === 'generated' || documentData?.status === 'complete' || documentData?.status === 'uploading-drive' || (status === 'error' && currentStep > 3 && documentData?.status === 'generated') ? (
          <DocumentPreview
            documentData={documentData}
            setStatus={(newStatus) => {
              setStatus(newStatus);
              if (newStatus === 'complete') setCurrentStep(6);
            }}
            onDocumentUpdated={setDocumentData}
          />
        ) : null}
      </div>

    </div>
  );
}
