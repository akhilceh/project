
import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { BrowserEvent, EventType } from '../types';
import { ShieldCheck, Download, FileText, Cpu, Globe } from './Icons';

interface ReportViewProps {
  events: BrowserEvent[];
}

const ReportView: React.FC<ReportViewProps> = ({ events }) => {
  const [report, setReport] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
      // Summarize events for the prompt to avoid token limits while keeping essential data
      const summarizedEvents = events.slice(0, 50).map(e => ({
        ts: e.timestamp.toISOString(),
        type: e.type,
        title: e.title,
        domain: e.domain
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `You are a Lead Digital Forensic Investigator. Analyze the following browser activity timeline and generate a formal, professional Forensic Activity Report.
        
        The report should include:
        1. Executive Summary: High-level overview of detected user activity.
        2. Timeline Reconstruction Analysis: Breakdown of key events and patterns.
        3. Security Observations: Any suspicious domains, file downloads, or search patterns.
        4. Conclusion & Recommendations: Final forensic opinion.
        
        Timeline Data (Sample of first 50 events):
        ${JSON.stringify(summarizedEvents, null, 2)}
        
        Use Markdown formatting with professional headers. Maintain a neutral, factual tone.`,
        config: {
            temperature: 0.7,
            thinkingConfig: { thinkingBudget: 2000 }
        }
      });

      setReport(response.text || 'Failed to generate report narrative.');
    } catch (err: any) {
      console.error(err);
      setError('Analysis engine timeout. Please ensure valid investigation data is loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (events.length > 0 && !report) {
      generateReport();
    }
  }, [events]);

  const handleDownloadReport = () => {
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Forensic_Report_${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-emerald-500" />
          <div>
            <h2 className="text-2xl font-bold text-gray-100">Forensic Analysis Report</h2>
            <p className="text-sm text-gray-500 font-mono uppercase tracking-widest">AI-Assisted Investigation Narrative</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={generateReport}
            disabled={loading}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-700 text-xs font-mono text-gray-300 transition-all flex items-center gap-2"
          >
            {loading ? 'RE-ANALYZING...' : 'RE-GENERATE'}
          </button>
          <button 
            onClick={handleDownloadReport}
            disabled={!report || loading}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded text-xs font-bold text-black transition-all flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> EXPORT_MD
          </button>
        </div>
      </div>

      <div className="bg-[#111315] border border-gray-800 rounded-lg p-8 shadow-2xl min-h-[600px] relative overflow-hidden">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-950/50 backdrop-blur-sm z-50">
             <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
             <p className="mt-6 text-emerald-500 font-mono text-xs animate-pulse tracking-widest uppercase">Investigative heuristics in progress...</p>
             <p className="mt-2 text-gray-600 text-[10px] font-mono">Synthesizing timeline patterns via Gemini 3 Pro</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-20">
             <Cpu className="w-12 h-12 text-red-500 opacity-50" />
             <p className="text-red-400 font-mono text-sm uppercase">{error}</p>
             <button onClick={generateReport} className="text-xs text-gray-500 underline hover:text-white">Retry Analysis</button>
          </div>
        ) : report ? (
          <div className="prose prose-invert prose-emerald max-w-none font-sans text-gray-300 leading-relaxed">
             {/* Simple Markdown Rendering simulation */}
             <div className="whitespace-pre-wrap font-mono text-sm">
                {report}
             </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-30 py-20">
             <FileText className="w-16 h-16 mb-4" />
             <p className="font-mono text-xs uppercase tracking-widest">No investigative data for report synthesis</p>
          </div>
        )}
        
        {/* Subtle background element */}
        <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
           <Globe className="w-64 h-64" />
        </div>
      </div>
    </div>
  );
};

export default ReportView;
