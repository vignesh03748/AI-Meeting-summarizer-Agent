import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Meeting } from './types';

export function generateMeetingMinutesPDF(meeting: Meeting) {
  // Create a standard letter page PDF document in portrait mode
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  // Colors Palette
  const PRIMARY_COLOR = [15, 23, 42]; // slate-900 (deep navy)
  const ACCENT_COLOR = [99, 102, 241]; // indigo-500
  const TEXT_MUTED = [100, 116, 139]; // slate-500
  const GRID_BORDER = [226, 232, 240]; // slate-200

  // 1. Header Frame Logo Placeholder
  doc.setFillColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.rect(14, 12, 188, 3, 'F'); // Top aesthetic ribbon

  // App Logo Title
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
  doc.text('SCRIBEAI MEETING INTELLIGENCE AGENT', 14, 22);

  // Document Title
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.text('Meeting Minutes Summary', 14, 32);

  // Metadata Grid Block (Horizontal line spacer)
  doc.setDrawColor(GRID_BORDER[0], GRID_BORDER[1], GRID_BORDER[2]);
  doc.setLineWidth(0.5);
  doc.line(14, 36, 202, 36);

  // Metadata Columns
  doc.setFontSize(10);
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);

  doc.setFont('Helvetica', 'bold');
  doc.text('Meeting Title:', 14, 43);
  doc.setFont('Helvetica', 'normal');
  doc.text(meeting.title, 42, 43);

  doc.setFont('Helvetica', 'bold');
  doc.text('Date Conducted:', 14, 49);
  doc.setFont('Helvetica', 'normal');
  doc.text(meeting.date, 45, 49);

  doc.setFont('Helvetica', 'bold');
  doc.text('Duration:', 14, 55);
  doc.setFont('Helvetica', 'normal');
  const mins = Math.floor(meeting.duration / 60);
  doc.text(mins < 60 ? `${mins} minutes` : `${(meeting.duration / 3600).toFixed(1)} hours`, 34, 55);

  doc.setFont('Helvetica', 'bold');
  doc.text('Participants:', 14, 61);
  doc.setFont('Helvetica', 'normal');
  const participantsStr = meeting.participants.join(', ');
  const splitParticipants = doc.splitTextToSize(participantsStr, 150);
  doc.text(splitParticipants, 39, 61);

  // Advanced Y axis tracking
  let currentY = 64 + (splitParticipants.length * 4.5);

  // 2. Executive Summary Segment
  doc.line(14, currentY, 202, currentY);
  currentY += 6;

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.text('Executive Summary', 14, currentY);
  currentY += 5;

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85); // slate-700
  const splitSummary = doc.splitTextToSize(meeting.executiveSummary, 185);
  doc.text(splitSummary, 14, currentY);
  currentY += (splitSummary.length * 4.5) + 6;

  // 3. Discussion Points & Decisions Section
  doc.line(14, currentY, 202, currentY);
  currentY += 6;

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.text('Key Discussion Points', 14, currentY);
  currentY += 5;

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  meeting.keyDiscussionPoints.forEach((point) => {
    const splitPoint = doc.splitTextToSize(`•  ${point}`, 180);
    doc.text(splitPoint, 14, currentY);
    currentY += (splitPoint.length * 4.5) + 1.5;
  });

  // Decisions list
  if (meeting.decisionsTaken.length > 0) {
    currentY += 4;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
    doc.text('Decisions Agreed:', 14, currentY);
    currentY += 5;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9.5);
    meeting.decisionsTaken.forEach((decision) => {
      const splitDecision = doc.splitTextToSize(`✔  ${decision}`, 180);
      doc.text(splitDecision, 14, currentY);
      currentY += (splitDecision.length * 4.5) + 1.5;
    });
  }

  // Check page overflow for Table
  if (currentY > 170) {
    doc.addPage();
    currentY = 20;
  } else {
    currentY += 6;
  }

  // 4. Action Items Structured Table
  doc.line(14, currentY, 202, currentY);
  currentY += 6;

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
  doc.text('Assigned Action Items Tracker', 14, currentY);
  currentY += 5;

  const tableHeaders = [['Assignee', 'Core Task Description', 'Deadline', 'Priority', 'Status']];
  const tableRows = meeting.actionItems.map((item) => [
    item.person,
    item.task,
    item.deadline,
    item.priority,
    item.status,
  ]);

  autoTable(doc, {
    startY: currentY,
    head: tableHeaders,
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: PRIMARY_COLOR as [number, number, number],
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [51, 65, 85],
    },
    columnStyles: {
      0: { cellWidth: 35 },
      1: { cellWidth: 80 },
      2: { cellWidth: 25 },
      3: { cellWidth: 20 },
      4: { cellWidth: 25 },
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      currentY = data.cursor ? data.cursor.y + 10 : 250;
    },
  });

  // Overflows and suggestions
  if (currentY > 230) {
    doc.addPage();
    currentY = 20;
  } else {
    currentY += 5;
  }

  if (meeting.nextMeetingSuggestions || meeting.overallMeetingOutcome) {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(PRIMARY_COLOR[0], PRIMARY_COLOR[1], PRIMARY_COLOR[2]);
    doc.text('Next Action Plan & Outcomes', 14, currentY);
    currentY += 5;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);

    if (meeting.overallMeetingOutcome) {
      const splitOutcome = doc.splitTextToSize(`Outcome: ${meeting.overallMeetingOutcome}`, 180);
      doc.text(splitOutcome, 14, currentY);
      currentY += (splitOutcome.length * 4.5) + 1.5;
    }

    if (meeting.nextMeetingSuggestions) {
      const splitSuggestions = doc.splitTextToSize(`Suggestions: ${meeting.nextMeetingSuggestions}`, 180);
      doc.text(splitSuggestions, 14, currentY);
    }
  }

  // 5. Aesthetic Footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);

    // Draw bottom divider line
    doc.setDrawColor(GRID_BORDER[0], GRID_BORDER[1], GRID_BORDER[2]);
    doc.line(14, 262, 202, 262);

    // Footer text details
    doc.text('ScribeAI meeting minutes summary documents are generated securely using client keys.', 14, 268);
    doc.text(`Page ${i} of ${pageCount}`, 190, 268, { align: 'right' });
  }

  // Trigger browser download save
  const formattedTitle = meeting.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`scribeai_minutes_${formattedTitle}.pdf`);
}
