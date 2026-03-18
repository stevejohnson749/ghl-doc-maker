'use client';

import { FileText, Download, ExternalLink, RefreshCw, FileImage, FolderDown } from 'lucide-react';
import api from '@/utils/api';

export default function DocumentPreview({ documentData, setStatus, onDocumentUpdated }) {
  const { id, clientName, projectName, status, fileCategory, createdAt, driveLinks, downloads } = documentData;
  console.log('driveLinks', driveLinks);

  const isComplete = status === 'complete';
  const isGenerated = status === 'generated' || status === 'uploading-drive' || status === 'complete';

  const safeCreatedAt = createdAt ? new Date(createdAt) : null;
  const createdAtLabel = safeCreatedAt && !isNaN(safeCreatedAt.getTime())
    ? safeCreatedAt.toLocaleDateString()
    : 'Just now';

  const handleDownload = (format) => {
    // Direct link to the backend download endpoint
    const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/download/${id}?format=${format}`;
    window.open(url, '_blank');
  };

  const handleDriveRetry = async () => {
    try {
      setStatus('uploading-drive');
      await api.post('/upload-to-drive', { documentId: id });
      try {
        const res = await api.get(`/documents/${id}`);
        if (onDocumentUpdated) {
          onDocumentUpdated(res.data.data);
        }
      } catch (detailsError) {
        console.error('Failed to refresh document details after Drive upload:', detailsError);
      }
      setStatus('complete');
    } catch (e) {
      console.error(e);
      setStatus('error');
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="glass rounded-2xl p-6 sm:p-8 border border-slate-700/50 shadow-2xl relative overflow-hidden">

        {/* Glow effect */}
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-blue-600/20 rounded-full blur-[80px]"></div>

        <div className="flex flex-col md:flex-row gap-8 items-start relative z-10">

          <div className="flex-1 space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold uppercase tracking-wider border border-blue-500/20">
                  {status === 'complete' ? 'Completed' : 'Draft Ready'}
                </span>
                <span className="text-slate-500 text-sm">
                  {createdAtLabel}
                </span>
              </div>
              <h2 className="text-3xl font-bold text-white tracking-tight">{projectName}</h2>
              <p className="text-xl text-slate-400 mt-1">Prepared for: <span className="text-slate-200 font-medium">{clientName}</span></p>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-5 border border-slate-800">
              <h4 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider flex items-center gap-2">
                <FolderDown className="w-4 h-4 text-slate-400" />
                Raw Document Output
              </h4>

              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  onClick={() => handleDownload('pdf')}
                  disabled={!isGenerated}
                  className={`flex flex-col items-center justify-center p-6 rounded-lg border transition-all ${isGenerated
                    ? 'border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 hover:border-emerald-500/50 group'
                    : 'border-slate-800 bg-slate-900 opacity-50 cursor-not-allowed'
                    }`}
                >
                  <FileImage className={`w-10 h-10 mb-3 ${isGenerated ? 'text-emerald-400 group-hover:scale-110 transition-transform' : 'text-slate-600'}`} />
                  <span className={`font-medium ${isGenerated ? 'text-slate-200' : 'text-slate-500'}`}>Proposal.pdf</span>
                  {isGenerated && <span className="text-xs text-emerald-400/80 mt-1 flex items-center gap-1"><Download className="w-3 h-3" /> Download</span>}
                </button>

                <button
                  onClick={() => handleDownload('docx')}
                  disabled={!isGenerated}
                  className={`flex flex-col items-center justify-center p-6 rounded-lg border transition-all ${isGenerated
                    ? 'border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10 hover:border-blue-500/50 group'
                    : 'border-slate-800 bg-slate-900 opacity-50 cursor-not-allowed'
                    }`}
                >
                  <FileText className={`w-10 h-10 mb-3 ${isGenerated ? 'text-blue-400 group-hover:scale-110 transition-transform' : 'text-slate-600'}`} />
                  <span className={`font-medium ${isGenerated ? 'text-slate-200' : 'text-slate-500'}`}>Proposal.docx</span>
                  {isGenerated && <span className="text-xs text-blue-400/80 mt-1 flex items-center gap-1"><Download className="w-3 h-3" /> Download</span>}
                </button>
              </div>
            </div>
          </div>

          <div className="w-full md:w-80 flex-shrink-0 bg-slate-900/80 rounded-2xl p-6 border border-slate-700/50 text-center flex flex-col items-center justify-center min-h-[300px]">
            <div className="p-2 w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-slate-700 shadow-inner">
              <svg
                id="Layer_1"
                xmlns="http://www.w3.org/2000/svg"
                xmlnsXlink="http://www.w3.org/1999/xlink"
                x="0px"
                y="0px"
                viewBox="0 0 412 412"
                style={{
                  enableBackground: "new 0 0 512 512",
                }}
                xmlSpace="preserve"
                width={412}
                height={412}
              >
                <path
                  style={{
                    fill: "#167EE6",
                  }}
                  d="M411.999 269.485a13.519 13.519 0 0 1 -1.749 6.758c-2.519 4.485 -55.015 97.718 -57.542 102.203a13.582 13.582 0 0 1 -11.84 6.921H71.131c-2.455 0 -4.81 -0.661 -6.858 -1.857a13.599 13.599 0 0 1 -4.983 -5.064c-2.528 -4.485 -55.024 -97.718 -57.542 -102.203A13.519 13.519 0 0 1 0 269.485z"
                />
                <path
                  style={{
                    fill: "#3D55CC",
                  }}
                  d="M411.999 269.485H206v115.881h134.869c2.455 0 4.81 -0.661 6.858 -1.857s3.777 -2.926 4.983 -5.064c2.528 -4.485 55.024 -97.718 57.542 -102.203a13.519 13.519 0 0 0 1.748 -6.758"
                />
                <path
                  style={{
                    fill: "#12B347",
                  }}
                  d="M139.851 28.446a13.551 13.551 0 0 0 -4.964 4.955C129.036 43.483 7.665 252.698 1.831 262.754a13.519 13.519 0 0 0 -1.83 6.73 13.519 13.519 0 0 0 1.749 6.758c2.519 4.485 55.015 97.718 57.542 102.203a13.567 13.567 0 0 0 4.983 5.064L206.338 140.853 140.391 28.158c-0.18 0.093 -0.362 0.186 -0.539 0.287"
                />
                <path
                  style={{
                    fill: "#FFD500",
                  }}
                  d="M411.999 269.485a13.519 13.519 0 0 0 -1.83 -6.73c-5.852 -10.074 -127.214 -219.289 -133.057 -229.354a13.559 13.559 0 0 0 -11.749 -6.767H146.637c-2.419 0 -4.756 0.643 -6.785 1.812l141.119 241.039z"
                />
                <path
                  style={{
                    fill: "#FFAA00",
                  }}
                  d="M411.999 269.485H280.971L206 141.428V26.634h59.363a13.553 13.553 0 0 1 11.749 6.767c5.843 10.064 127.205 219.28 133.057 229.354a13.519 13.519 0 0 1 1.83 6.73"
                />
              </svg>
            </div>

            <h3 className="text-lg font-bold text-white mb-2">Google Drive</h3>

            {isComplete && driveLinks && (driveLinks.pdf || driveLinks.docx) ? (
              <div className="w-full space-y-3 mt-2">
                <p className="text-sm text-slate-400 mb-4">Saved securely to enterprise cloud.</p>
                {driveLinks.pdf?.webViewLink && (
                  <a
                    href={driveLinks.pdf.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-all shadow-[0_4px_14px_0_rgba(37,99,235,0.39)]"
                  >
                    View PDF <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                {driveLinks.docx?.webViewLink && (
                  <a
                    href={driveLinks.docx.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl border border-slate-600 hover:border-slate-500 transition-all"
                  >
                    View DOCX <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            ) : status === 'uploading-drive' ? (
              <div className="flex flex-col items-center mt-4">
                <div className="h-8 w-8 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-3"></div>
                <p className="text-sm text-blue-400 font-medium animate-pulse">Syncing to cloud...</p>
              </div>
            ) : status === 'generated' ? (
              <div className="mt-4">
                <p className="text-sm text-slate-400 mb-4">Upload failed or skipped.</p>
                <button
                  onClick={handleDriveRetry}
                  className="flex items-center justify-center gap-2 py-2 px-6 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl border border-slate-600 transition-all"
                >
                  <RefreshCw className="w-4 h-4" /> Retry Upload
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-500 mt-2 italic">Awaiting document generation...</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 text-center flex justify-center">
        <button
          onClick={() => window.location.reload()}
          className="text-slate-400 hover:text-white text-sm font-medium flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-800/50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Start New Document
        </button>
      </div>
    </div>
  );
}
