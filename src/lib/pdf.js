function escapePdfText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, '-');
}

export function buildBoardingPassPdf({ booking, trip }) {
  const pnr = booking.pnr;
  const journeyRef = booking.journeyRef || trip?.journeyRef || 'SKY-DEMO';
  const origin = trip?.originCode || booking.flight?.originCode || 'DEL';
  const dest = trip?.destCode || booking.flight?.destCode || 'BOM';
  const airline = trip?.airline || booking.flight?.airline || 'SKYBOOK';
  const flightNo = trip?.flightNo || booking.flight?.flightNumber || 'SB-101';
  const travelDate = trip?.travelDate || '2026-12-14';
  const seats = booking.seats || trip?.seats || '[]';
  const terminal = trip?.terminal || booking.flight?.terminal || 'T3';
  const gate = trip?.gate || booking.flight?.gate || 'A14';
  const passengerName = booking.user?.name || 'Passenger';

  const lines = [
    'SKYBOOK WEB-M3 - OFFICIAL E-TICKET & BOARDING PASS',
    '------------------------------------------------------------',
    `PNR: ${pnr}          Journey Ref: ${journeyRef}`,
    `Passenger: ${passengerName}`,
    `Carrier & Flight: ${airline} (${flightNo})`,
    `Route: ${origin} -> ${dest}     Date: ${travelDate}`,
    `Terminal: ${terminal}           Gate: ${gate}`,
    `Seats: ${seats}`,
    `Status: ${booking.status}       Amount Paid: INR ${booking.totalAmount}`,
    '------------------------------------------------------------',
    'Please arrive at least 2 hours before departure for security & check-in.'
  ];

  const textOps = lines
    .map((line, idx) => {
      const y = 740 - idx * 24;
      const fontSize = idx === 0 ? 14 : 11;
      return `BT /F1 ${fontSize} Tf 50 ${y} Td (${escapePdfText(line)}) Tj ET`;
    })
    .join('\n');

  const streamContent = `${textOps}\n`;
  const streamLength = Buffer.byteLength(streamContent, 'utf8');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}