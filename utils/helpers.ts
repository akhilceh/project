
import { BrowserEvent } from '../types';

function downloadFile(filename: string, content: string, mimeType: string) {
  const element = document.createElement('a');
  const file = new Blob([content], { type: mimeType });
  element.href = URL.createObjectURL(file);
  element.download = filename;
  document.body.appendChild(element); // Required for this to work in FireFox
  element.click();
  document.body.removeChild(element);
}

export const exportToCsv = (events: BrowserEvent[]) => {
  const header = 'Timestamp,Type,Domain,Title,Details,Metadata\n';
  const rows = events.map(e => {
    const timestamp = `"${e.timestamp.toISOString()}"`;
    const type = `"${e.type}"`;
    const domain = `"${e.domain}"`;
    const title = `"${e.title.replace(/"/g, '""')}"`;
    const details = `"${e.details.replace(/"/g, '""')}"`;
    const metadata = `"${JSON.stringify(e.metadata).replace(/"/g, '""')}"`;
    return [timestamp, type, domain, title, details, metadata].join(',');
  }).join('\n');

  downloadFile('browser_forensics_timeline.csv', header + rows, 'text/csv;charset=utf-8;');
};

export const exportToJson = (events: BrowserEvent[]) => {
  const jsonContent = JSON.stringify(events, null, 2);
  downloadFile('browser_forensics_timeline.json', jsonContent, 'application/json');
};


export const exportToPdf = (events: BrowserEvent[]) => {
    // True PDF generation is complex and requires a library.
    // This is a simplified simulation that generates a formatted text file
    // which could be printed to PDF.
    let content = `Browser Forensics Report\nGenerated: ${new Date().toISOString()}\n\n`;
    content += "========================================\n\n";

    events.forEach(event => {
        content += `Timestamp: ${event.timestamp.toLocaleString()}\n`;
        content += `Type:      ${event.type}\n`;
        content += `Domain:    ${event.domain}\n`;
        content += `Title:     ${event.title}\n`;
        content += `Details:   ${event.details}\n`;
        content += `Metadata:  ${JSON.stringify(event.metadata)}\n`;
        content += "----------------------------------------\n\n";
    });

    content += "\n--- END OF REPORT ---\n";
    content += "Evidence Integrity Note: This report was generated from a read-only analysis of browser artifacts. The original data sources were not modified.\n";
    
    // In a real app, you might use a library like jsPDF or open a new window with printable HTML.
    // For this simulation, we'll just download a text file.
    downloadFile('browser_forensics_report.txt', content, 'text/plain;charset=utf-8;');
    alert("PDF export is simulated. A detailed text report has been downloaded, which you can print to PDF.");
};
