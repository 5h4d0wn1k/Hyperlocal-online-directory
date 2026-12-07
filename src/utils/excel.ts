import * as XLSX from 'xlsx';
import type { BusinessListing, SearchKeywordLog } from '../types/directory';

export function downloadBusinessTemplateExcel(): void {
  const sampleRows = [
    {
      'Business Name': 'Apex Solar Solutions',
      Type: 'Both',
      Category: 'Solar & Industrial',
      'Sub Category': 'Solar EPC & Panels',
      'Owner Name': 'Rajesh Kulkarni',
      Address: 'Plot 14, MIDC Road',
      Village: 'Hingna',
      City: 'Nagpur',
      State: 'Maharashtra',
      Mobile: '9823011223',
      'Alternate No': '9823011224',
      WhatsApp: '9823011223',
      Details: 'Rooftop solar installation, net-metering, and annual maintenance contracts.',
      Services: 'Rooftop Solar, Inverter Setup, Annual Maintenance',
      'Start Year': 2016,
      'Open Time': '09:30 AM',
      'Close Time': '07:30 PM',
      Domain: 'apexsolar.in',
      'Video URL': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
  ];
  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'DirectoryTemplate');
  XLSX.writeFile(workbook, 'bazaargrid_directory_template.xlsx');
}

export function exportBusinessesToExcel(businesses: BusinessListing[]): void {
  const rows = businesses.map((b) => ({
    ID: b.id,
    'Business Name': b.businessName,
    Type: b.businessType,
    Category: b.category,
    'Sub Category': b.subCategory,
    'Owner Name': b.ownerName,
    Address: b.address,
    Village: b.village || '',
    City: b.city,
    State: b.state,
    Mobile: b.mobile,
    'Alternate No': b.alternateNo || '',
    WhatsApp: b.whatsappNo,
    Services: b.services.join(', '),
    'Start Year': b.experienceStartYear,
    Hours: `${b.openTime} - ${b.closeTime}`,
    Tier: b.tier,
    Verified: b.verified ? 'Yes' : 'No',
    Domain: b.customDomain || '',
    Status: b.status,
  }));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Businesses');
  XLSX.writeFile(workbook, `bazaargrid_businesses_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportSearchLogsToExcel(logs: SearchKeywordLog[]): void {
  const rows = logs.map((l) => ({
    Date: l.searchedDate,
    Keyword: l.keyword,
    Module: l.vertical,
    'City Filter': l.cityFilter || 'All',
    'Results Found': l.resultCount,
    Timestamp: l.createdAt,
  }));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'SearchLogs');
  XLSX.writeFile(workbook, `bazaargrid_search_logs_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function readExcelFileRows(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const worksheet = workbook.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });
}
