import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Calculator,
  Calendar,
  Check,
  HelpCircle,
  Home,
  KeyRound,
  MapPin,
  MessageCircle,
  Newspaper,
  Phone,
  Play,
  Plus,
  Search,
  Send,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import type {
  BillingCycle,
  BillingItemType,
  BillingOrder,
  JobPost,
  NewsArticle,
  NewsFormat,
  PlanTier,
  PropertyListing,
} from '../types/directory';
import { GENERATED_IMAGES, PLAN_DEFINITIONS } from '../data/seedData';
import {
  AD_PACKAGES,
  CREDIT_PACKS,
  formatInr,
  WHITE_LABEL_PACKAGES,
} from '../utils/billing';
import { buildWhatsAppUrl, extractYouTubeId } from '../utils/domain';
import { SafeImage } from './SafeImage';
import { HomeLoanEmiModal } from './HomeLoanEmiModal';

const REAL_ESTATE_PHOTO_PRESETS = [
  { label: 'Modern Courtyard Villa', url: GENERATED_IMAGES.realEstate },
  { label: 'Commercial Corner Showroom', url: GENERATED_IMAGES.commercialShowroom },
  { label: 'Commercial Business District', url: GENERATED_IMAGES.heroDistrict },
  { label: 'Modular Interior Studio', url: GENERATED_IMAGES.kitchen },
];

const PG_PHOTO_PRESETS = [
  { label: 'Executive Co-Living Room', url: GENERATED_IMAGES.hostel },
  { label: 'Sunlit Girls Residence', url: GENERATED_IMAGES.girlsHostel },
  { label: 'Residential Villa Suite', url: GENERATED_IMAGES.realEstate },
];

/* =====================================================================
 * 1. JOB PORTAL
 * ===================================================================== */
interface JobPortalViewProps {
  jobs: JobPost[];
  ownerId: string;
  canManage: boolean;
  jobPostingUnlocked: boolean;
  onAddJob: (job: JobPost) => void;
  onToggleJobStatus?: (id: string) => void;
  onDeleteJob?: (id: string) => void;
  onApplyJob?: (payload: {
    job: JobPost;
    candidateName: string;
    candidatePhone: string;
    experience: string;
    note: string;
  }) => void;
  onSearchCommit: (keyword: string, resultCount: number) => void;
}

export function JobPortalView({
  jobs,
  ownerId,
  canManage,
  jobPostingUnlocked,
  onAddJob,
  onToggleJobStatus,
  onDeleteJob,
  onApplyJob,
  onSearchCommit,
}: JobPortalViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [applyingJob, setApplyingJob] = useState<JobPost | null>(null);
  const [candName, setCandName] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candExp, setCandExp] = useState('2 Years');
  const [candNote, setCandNote] = useState('');

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobType, setJobType] = useState<JobPost['jobType']>('Full-Time');
  const [salaryRange, setSalaryRange] = useState('');
  const [experience, setExperience] = useState('1–3 Years');
  const [city, setCity] = useState('Nagpur');
  const [stateName, setStateName] = useState('Maharashtra');
  const [contactPhone, setContactPhone] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!applyingJob) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setApplyingJob(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyingJob]);

  const jobCities = useMemo(
    () => ['All', ...Array.from(new Set(jobs.map((j) => j.city))).sort()],
    [jobs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (typeFilter !== 'All' && j.jobType !== typeFilter) return false;
      if (cityFilter !== 'All' && j.city !== cityFilter) return false;
      if (!q) return true;
      return `${j.title} ${j.company} ${j.city} ${j.description}`.toLowerCase().includes(q);
    });
  }, [jobs, query, typeFilter, cityFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || company.trim().length < 2 || contactPhone.trim().length < 7) {
      setFormError('Please fill job title, company name, and a valid contact phone.');
      return;
    }
    onAddJob({
      id: `job_${Date.now()}`,
      ownerId,
      title: title.trim(),
      company: company.trim(),
      category: 'General',
      jobType,
      salaryRange: salaryRange.trim() || 'Competitive',
      experience: experience.trim(),
      city: city.trim(),
      state: stateName.trim(),
      contactPhone: contactPhone.trim(),
      whatsappNo: contactPhone.trim(),
      description: description.trim() || `${jobType} opening at ${company.trim()}.`,
      status: 'open',
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setCompany('');
    setSalaryRange('');
    setContactPhone('');
    setDescription('');
    setFormError('');
    setShowForm(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700">Local Hiring & Careers</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">Job Portal</h1>
          <p className="text-sm text-slate-600 mt-1">
            Apply directly to verified local employers via phone call or WhatsApp.
          </p>
        </div>
        <button
          type="button"
          disabled={!jobPostingUnlocked}
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-300 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {jobPostingUnlocked ? 'Post a Job' : 'Job Posting Locked'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Publish Job Vacancy</h2>
          {formError && <p className="text-xs text-red-700">{formError}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Job Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Company Name *"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value as JobPost['jobType'])}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
            </select>
            <input
              type="text"
              placeholder="Salary Range (e.g. ₹20k – ₹30k/mo)"
              value={salaryRange}
              onChange={(e) => setSalaryRange(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="City *"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="tel"
              required
              placeholder="Contact Phone / WhatsApp *"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Role summary and responsibilities..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Publish Job
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) onSearchCommit(query.trim(), filtered.length);
            }}
            className="relative flex-1 max-w-md"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search jobs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roles, companies, or cities..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
          </form>
          <select
            aria-label="Filter jobs by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            {jobCities.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Cities' : c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['All', 'Full-Time', 'Part-Time', 'Contract', 'Remote'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2.5">
          <p className="text-base font-semibold text-slate-900">No job vacancies matched your filters.</p>
          <p className="text-xs text-slate-500">Try clearing your search or city filter to see all active openings.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('All');
              setCityFilter('All');
            }}
            className="mt-2 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((job) => (
          <article
            key={job.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4 hover:border-slate-300 hover:shadow-md transition-all duration-200"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  {job.jobType}
                </span>
                <span className="tabular-nums">{job.salaryRange}</span>
              </div>
              <h2 className="mt-2 font-display text-lg font-bold text-slate-900">{job.title}</h2>
              <p className="text-sm font-medium text-slate-700">{job.company}</p>
              <p className="mt-2 text-xs text-slate-500">
                {job.city}, {job.state} · Experience: {job.experience}
              </p>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{job.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              {job.status === 'open' ? (
                <button
                  type="button"
                  onClick={() => setApplyingJob(job)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Apply Now
                </button>
              ) : (
                <span className="text-xs font-semibold text-amber-700">Position Closed</span>
              )}
              <a
                href={`tel:${job.contactPhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" />
                Call HR
              </a>
              <a
                href={buildWhatsAppUrl(
                  job.whatsappNo || job.contactPhone,
                  `Hello ${job.company}, I am applying for the ${job.title} position listed on BazaarGrid.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              {(canManage || job.ownerId === ownerId) && (
                <div className="ml-auto flex items-center gap-2 text-xs">
                  {onToggleJobStatus && (
                    <button
                      type="button"
                      onClick={() => onToggleJobStatus(job.id)}
                      className="text-slate-600 hover:text-slate-900 hover:underline whitespace-nowrap"
                    >
                      {job.status === 'open' ? 'Close' : 'Reopen'}
                    </button>
                  )}
                  {onDeleteJob && (
                    <button
                      type="button"
                      onClick={() => onDeleteJob(job.id)}
                      aria-label={`Delete job ${job.title}`}
                      className="text-red-700 hover:text-red-900 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      )}

      {/* Candidate Apply Modal */}
      {applyingJob && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-apply-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setApplyingJob(null);
          }}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden animate-scale-in">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 id="job-apply-title" className="text-base font-bold text-slate-900">
                  Apply for {applyingJob.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {applyingJob.company} · {applyingJob.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                aria-label="Close job application modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (candName.trim().length < 2 || candPhone.replace(/\D/g, '').length < 7) return;
                onApplyJob?.({
                  job: applyingJob,
                  candidateName: candName.trim(),
                  candidatePhone: candPhone.trim(),
                  experience: candExp.trim(),
                  note: candNote.trim() || `Applied for ${applyingJob.title}`,
                });
                setCandName('');
                setCandPhone('');
                setCandNote('');
                setApplyingJob(null);
              }}
              className="p-5 space-y-3.5"
            >
              <input
                type="text"
                required
                aria-label="Candidate Full Name"
                placeholder="Your Full Name *"
                value={candName}
                onChange={(e) => setCandName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="tel"
                required
                aria-label="Candidate Phone Number"
                placeholder="Phone / WhatsApp Number *"
                value={candPhone}
                onChange={(e) => setCandPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                aria-label="Years of Experience"
                placeholder="Experience (e.g. 3 Years)"
                value={candExp}
                onChange={(e) => setCandExp(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={3}
                aria-label="Candidate note"
                placeholder="Brief summary of skills & availability..."
                value={candNote}
                onChange={(e) => setCandNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setApplyingJob(null)}
                  className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
 * 2. REAL ESTATE & PG / HOSTEL PORTAL
 * ===================================================================== */
interface PropertyPortalViewProps {
  vertical: 'real_estate' | 'pg_hostel';
  properties: PropertyListing[];
  ownerId: string;
  canManage: boolean;
  postingUnlocked: boolean;
  onAddProperty: (prop: PropertyListing) => void;
  onToggleVerifyProperty?: (id: string) => void;
  onDeleteProperty?: (id: string) => void;
  onEnquireProperty?: (payload: {
    property: PropertyListing;
    visitorName: string;
    visitorPhone: string;
    visitDate: string;
    note: string;
  }) => void;
  onSearchCommit: (keyword: string, resultCount: number) => void;
}

export function PropertyPortalView({
  vertical,
  properties,
  ownerId,
  canManage,
  postingUnlocked,
  onAddProperty,
  onToggleVerifyProperty,
  onDeleteProperty,
  onEnquireProperty,
  onSearchCommit,
}: PropertyPortalViewProps) {
  const isPg = vertical === 'pg_hostel';
  const modes = isPg ? ['All', 'Boys PG', 'Girls PG', 'Co-Living'] : ['All', 'Buy', 'Rent', 'Commercial', 'Plot'];
  const photoPresets = isPg ? PG_PHOTO_PRESETS : REAL_ESTATE_PHOTO_PRESETS;

  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [amenityFilter, setAmenityFilter] = useState('All');
  const [emiProperty, setEmiProperty] = useState<PropertyListing | null>(null);
  const [showGeneralEmi, setShowGeneralEmi] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [enquiringProp, setEnquiringProp] = useState<PropertyListing | null>(null);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-14');
  const [visitNote, setVisitNote] = useState('');

  const [title, setTitle] = useState('');
  const [listingMode, setListingMode] = useState<PropertyListing['listingMode']>(
    isPg ? 'Co-Living' : 'Buy',
  );
  const [priceLabel, setPriceLabel] = useState('');
  const [areaOrSharing, setAreaOrSharing] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Pune');
  const [ownerName, setOwnerName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState(
    isPg ? GENERATED_IMAGES.hostel : GENERATED_IMAGES.realEstate,
  );
  const [amenitiesText, setAmenitiesText] = useState(
    isPg ? 'Wi-Fi, Meals, CCTV, Laundry' : 'Parking, Security, Lift',
  );

  useEffect(() => {
    setModeFilter('All');
    setCityFilter('All');
    setVerifiedOnly(false);
    setAmenityFilter('All');
    setListingMode(isPg ? 'Co-Living' : 'Buy');
    setSelectedPhotoUrl(isPg ? GENERATED_IMAGES.hostel : GENERATED_IMAGES.realEstate);
    setAmenitiesText(isPg ? 'Wi-Fi, Meals, CCTV, Laundry' : 'Parking, Security, Lift');
  }, [vertical, isPg]);

  useEffect(() => {
    if (!enquiringProp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnquiringProp(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enquiringProp]);

  const verticalCities = useMemo(() => {
    const unique = Array.from(
      new Set(properties.filter((p) => p.vertical === vertical).map((p) => p.city)),
    ).sort();
    return ['All', ...unique];
  }, [properties, vertical]);

  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (p.vertical !== vertical) return false;
      if (modeFilter !== 'All' && p.listingMode !== modeFilter) return false;
      if (cityFilter !== 'All' && p.city !== cityFilter) return false;
      if (verifiedOnly && !p.verified) return false;
      if (amenityFilter !== 'All') {
        const joinedAmenities = p.amenities.join(' ').toLowerCase();
        if (!joinedAmenities.includes(amenityFilter.toLowerCase())) return false;
      }
      if (!q) return true;
      return `${p.title} ${p.address} ${p.city} ${p.amenities.join(' ')}`.toLowerCase().includes(q);
    });
  }, [properties, vertical, modeFilter, cityFilter, verifiedOnly, amenityFilter, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !priceLabel.trim() || contactPhone.trim().length < 7) return;
    onAddProperty({
      id: `${vertical}_${Date.now()}`,
      ownerId,
      vertical,
      title: title.trim(),
      listingMode,
      priceLabel: priceLabel.trim(),
      areaOrSharing: areaOrSharing.trim() || (isPg ? 'Double Sharing' : '1,200 sq.ft'),
      address: address.trim() || city.trim(),
      city: city.trim(),
      state: 'Maharashtra',
      ownerName: ownerName.trim() || 'Property Owner',
      contactPhone: contactPhone.trim(),
      whatsappNo: contactPhone.trim(),
      photoUrl: selectedPhotoUrl || (isPg ? GENERATED_IMAGES.hostel : GENERATED_IMAGES.realEstate),
      amenities: amenitiesText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean)
        .slice(0, 10),
      verified: false,
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setPriceLabel('');
    setAreaOrSharing('');
    setAddress('');
    setContactPhone('');
    setShowForm(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700">
            {isPg ? 'Student & Working Professional Stays' : 'Residential, Commercial & Plots'}
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            {isPg ? 'PG / Hostel Directory' : 'Real Estate Portal'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isPg
              ? 'Compare Boys PG, Girls PG, and Co-Living residences with transparent monthly rent and amenities.'
              : 'Verified flats, commercial showrooms, rental spaces, and residential plots with direct owner contact.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {!isPg && (
            <button
              type="button"
              onClick={() => {
                setEmiProperty(null);
                setShowGeneralEmi(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Calculator className="w-4 h-4 text-blue-700" />
              Home Loan EMI Calculator
            </button>
          )}
          <button
            type="button"
            disabled={!postingUnlocked}
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-300 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {isPg ? 'List PG / Hostel' : 'Post Property'}
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">
            {isPg ? 'Add PG / Hostel Listing' : 'Add Real Estate Listing'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder={isPg ? 'PG / Hostel Name *' : 'Property Headline *'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={listingMode}
              onChange={(e) => setListingMode(e.target.value as PropertyListing['listingMode'])}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {modes
                .filter((m) => m !== 'All')
                .map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
            </select>
            <input
              type="text"
              required
              placeholder={isPg ? 'Monthly Rent (e.g. ₹8,500/mo) *' : 'Price (e.g. ₹72 Lakh) *'}
              value={priceLabel}
              onChange={(e) => setPriceLabel(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder={isPg ? 'Sharing Type (Single / Twin)' : 'Area (e.g. 1,450 sq.ft)'}
              value={areaOrSharing}
              onChange={(e) => setAreaOrSharing(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Locality / Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="City *"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Owner / Warden Name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="tel"
              required
              placeholder="Contact Phone / WhatsApp *"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Amenities (comma-separated)"
              value={amenitiesText}
              onChange={(e) => setAmenitiesText(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700">Select Cover Photo</p>
            <div className="flex flex-wrap items-center gap-2">
              {photoPresets.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setSelectedPhotoUrl(preset.url)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    selectedPhotoUrl === preset.url
                      ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Publish Listing
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) onSearchCommit(query.trim(), scoped.length);
            }}
            className="relative flex-1 max-w-md"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label={isPg ? 'Search PG and hostels' : 'Search real estate'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isPg ? 'Search locality, city, or amenities...' : 'Search 3BHK, showroom, city...'}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
          </form>
          <select
            aria-label="Filter listings by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            {verticalCities.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Cities' : c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                modeFilter === m
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Trust & Amenity Micro-Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-b border-slate-200 pb-4">
        <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
          />
          {isPg ? 'Verified & Zero-Brokerage Only' : 'RERA / Owner Verified Only'}
        </label>

        {isPg && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 mr-1">Amenity:</span>
            {['All', 'Wi-Fi', 'Meals', 'AC', 'CCTV', 'Laundry'].map((amenity) => (
              <button
                key={amenity}
                type="button"
                onClick={() => setAmenityFilter(amenity)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  amenityFilter === amenity
                    ? 'bg-blue-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {amenity}
              </button>
            ))}
          </div>
        )}
      </div>

      {scoped.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2.5">
          <p className="text-base font-semibold text-slate-900">
            No {isPg ? 'PG or hostel' : 'real estate'} listings matched your filters.
          </p>
          <p className="text-xs text-slate-500">Reset filters or publish a new listing right away.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setModeFilter('All');
              setCityFilter('All');
              setVerifiedOnly(false);
              setAmenityFilter('All');
            }}
            className="mt-2 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {scoped.map((prop) => (
          <article
            key={prop.id}
            className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-md transition-all duration-200"
          >
            <div className="aspect-[16/10] bg-slate-100 relative overflow-hidden">
              <SafeImage
                src={prop.photoUrl}
                alt={prop.title}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    {isPg ? <Home className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                    {prop.listingMode}
                    {prop.verified && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold ml-1.5">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {prop.priceLabel}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900">{prop.title}</h2>
                <p className="text-xs text-slate-600">{prop.areaOrSharing}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {prop.address}, {prop.city}, {prop.state}
                </p>
                <p className="text-xs text-slate-500 pt-1">
                  Amenities: <span className="text-slate-700">{prop.amenities.join(' · ')}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500">Contact: {prop.ownerName}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {!isPg && prop.listingMode !== 'Rent' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmiProperty(prop);
                        setShowGeneralEmi(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                    >
                      <Calculator className="w-3.5 h-3.5 text-blue-700" />
                      Calculate EMI
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEnquiringProp(prop)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Book Visit
                  </button>
                  <a
                    href={`tel:${prop.contactPhone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      prop.whatsappNo || prop.contactPhone,
                      `Hello ${prop.ownerName}, I am interested in "${prop.title}" listed on BazaarGrid.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  {canManage && onToggleVerifyProperty && (
                    <button
                      type="button"
                      onClick={() => onToggleVerifyProperty(prop.id)}
                      className="text-xs text-emerald-700 font-medium hover:underline"
                    >
                      {prop.verified ? 'Unverify' : 'Verify'}
                    </button>
                  )}
                  {(canManage || prop.ownerId === ownerId) && onDeleteProperty && (
                    <button
                      type="button"
                      onClick={() => onDeleteProperty(prop.id)}
                      aria-label={`Delete listing ${prop.title}`}
                      className="text-red-700 hover:text-red-900 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      )}

      {/* Schedule Visit Modal */}
      {enquiringProp && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="prop-visit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEnquiringProp(null);
          }}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden animate-scale-in">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 id="prop-visit-title" className="text-base font-bold text-slate-900">
                  Schedule Site Visit
                </h2>
                <p className="text-xs text-slate-500">
                  {enquiringProp.title} · {enquiringProp.priceLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnquiringProp(null)}
                aria-label="Close site visit modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (visitorName.trim().length < 2 || visitorPhone.replace(/\D/g, '').length < 7) return;
                onEnquireProperty?.({
                  property: enquiringProp,
                  visitorName: visitorName.trim(),
                  visitorPhone: visitorPhone.trim(),
                  visitDate,
                  note: visitNote.trim() || `Site visit requested for ${visitDate}`,
                });
                setVisitorName('');
                setVisitorPhone('');
                setVisitNote('');
                setEnquiringProp(null);
              }}
              className="p-5 space-y-3.5"
            >
              <input
                type="text"
                required
                aria-label="Visitor Full Name"
                placeholder="Your Full Name *"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="tel"
                required
                aria-label="Visitor Phone Number"
                placeholder="Phone / WhatsApp *"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div>
                <label className="block text-xs text-slate-600 mb-1">Preferred Visit Date</label>
                <input
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Any questions (sharing preference, parking, deposit)..."
                value={visitNote}
                onChange={(e) => setVisitNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEnquiringProp(null)}
                  className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Confirm Visit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showGeneralEmi && (
        <HomeLoanEmiModal
          property={emiProperty}
          onClose={() => {
            setShowGeneralEmi(false);
            setEmiProperty(null);
          }}
          onBookVisit={(prop) => setEnquiringProp(prop)}
        />
      )}
    </div>
  );
}

/* =====================================================================
 * 3. NEWS PORTAL (Only Text | Text + Image | Text + YouTube Video)
 * ===================================================================== */
interface NewsPortalViewProps {
  articles: NewsArticle[];
  canPublish: boolean;
  authorId: string;
  authorName: string;
  onAddNews: (article: NewsArticle) => void;
  onDeleteNews?: (id: string) => void;
}

export function NewsPortalView({
  articles,
  canPublish,
  authorId,
  authorName,
  onAddNews,
  onDeleteNews,
}: NewsPortalViewProps) {
  const [formatFilter, setFormatFilter] = useState<'all' | NewsFormat>('all');
  const [newsSearch, setNewsSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [playingIds, setPlayingIds] = useState<Record<string, boolean>>({});

  const [format, setFormat] = useState<NewsFormat>('text_only');
  const [headline, setHeadline] = useState('');
  const [category, setCategory] = useState('Local Economy');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState(GENERATED_IMAGES.newsDigital);
  const [youtubeUrl, setYoutubeUrl] = useState('');

  const visible = useMemo(() => {
    const q = newsSearch.trim().toLowerCase();
    return articles.filter((a) => {
      if (formatFilter !== 'all' && a.format !== formatFilter) return false;
      if (!q) return true;
      return `${a.headline} ${a.body} ${a.category} ${a.authorName}`.toLowerCase().includes(q);
    });
  }, [articles, formatFilter, newsSearch]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (headline.trim().length < 3 || body.trim().length < 5) return;
    onAddNews({
      id: `news_${Date.now()}`,
      authorId,
      authorName,
      format,
      headline: headline.trim(),
      body: body.trim(),
      category: category.trim(),
      imageUrl: format === 'text_image' ? imageUrl : undefined,
      youtubeUrl: format === 'text_youtube' ? youtubeUrl.trim() : undefined,
      publishedAt: new Date().toISOString(),
    });
    setHeadline('');
    setBody('');
    setYoutubeUrl('');
    setShowForm(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700">Regional Updates & Broadcasts</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">News Desk</h1>
          <p className="text-sm text-slate-600 mt-1">
            Supports Text-Only Bulletins, Illustrated Photo Articles, and YouTube Video Reports.
          </p>
        </div>

        {canPublish && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Publish News
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handlePublish}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Publish News Story</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              aria-label="News Format"
              value={format}
              onChange={(e) => setFormat(e.target.value as NewsFormat)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="text_only">Only Text</option>
              <option value="text_image">Text with Image</option>
              <option value="text_youtube">Text with YouTube Video Link</option>
            </select>
            <input
              type="text"
              required
              placeholder="Headline *"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Category (e.g. Business Bulletin)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            {format === 'text_image' && (
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={GENERATED_IMAGES.newsDigital}>Digital Business Studio Photo</option>
                <option value={GENERATED_IMAGES.heroDistrict}>Commercial Avenue Photo</option>
                <option value={GENERATED_IMAGES.solar}>Solar Center Photo</option>
                <option value={GENERATED_IMAGES.clinic}>Clinic Interior Photo</option>
                <option value={GENERATED_IMAGES.kitchen}>Modular Kitchen Studio Photo</option>
                <option value={GENERATED_IMAGES.electronics}>IT & CCTV Showroom Photo</option>
                <option value={GENERATED_IMAGES.commercialShowroom}>Corner Showroom Photo</option>
                <option value={GENERATED_IMAGES.realEstate}>Residential Enclave Photo</option>
              </select>
            )}
            {format === 'text_youtube' && (
              <input
                type="url"
                required
                placeholder="YouTube Video Link (https://www.youtube.com/watch?v=...)"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            )}
          </div>

          <textarea
            rows={3}
            required
            placeholder="Full news copy..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Publish Article
            </button>
          </div>
        </form>
      )}

      {/* Search & Format Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search news articles"
            value={newsSearch}
            onChange={(e) => setNewsSearch(e.target.value)}
            placeholder="Search headlines, categories, or updates..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All News'],
              ['text_only', 'Only Text'],
              ['text_image', 'Text + Image'],
              ['text_youtube', 'Text + YouTube'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFormatFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                formatFilter === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2.5">
          <p className="text-base font-semibold text-slate-900">No news stories matched your filter.</p>
          <button
            type="button"
            onClick={() => {
              setNewsSearch('');
              setFormatFilter('all');
            }}
            className="mt-2 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Show All News
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {visible.map((article) => {
          const ytId = extractYouTubeId(article.youtubeUrl);
          const isPlaying = Boolean(playingIds[article.id]);
          return (
            <article
              key={article.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-md transition-all duration-200"
            >
              {article.format === 'text_image' && article.imageUrl && (
                <div className="aspect-[16/10] bg-slate-100">
                  <SafeImage
                    src={article.imageUrl}
                    alt={article.headline}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {article.format === 'text_youtube' && ytId && (
                <div className="aspect-video bg-slate-900 relative">
                  {isPlaying ? (
                    <iframe
                      title={article.headline}
                      src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  ) : (
                    <>
                      <SafeImage
                        src={GENERATED_IMAGES.newsDigital}
                        alt={article.headline}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/55 flex flex-col items-center justify-center p-4 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingIds((prev) => ({ ...prev, [article.id]: true }))
                          }
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-white rounded-full shadow hover:bg-slate-100 transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 fill-slate-900" />
                          Play YouTube Video
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {article.format === 'text_youtube' ? (
                      <Youtube className="w-3.5 h-3.5 text-red-600" />
                    ) : (
                      <Newspaper className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>
                      {article.format === 'text_only'
                        ? 'Only Text'
                        : article.format === 'text_image'
                          ? 'Text + Image'
                          : 'Text + YouTube'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{article.category}</span>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900 leading-snug">
                    {article.headline}
                  </h2>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{article.body}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{article.authorName}</span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">{article.publishedAt.slice(0, 10)}</span>
                    {canPublish && onDeleteNews && (
                      <button
                        type="button"
                        onClick={() => onDeleteNews(article.id)}
                        aria-label={`Delete article ${article.headline}`}
                        className="text-red-700 hover:text-red-900 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </div>
  );
}

/* =====================================================================
 * 4. PLANS, WHATSAPP CREDITS, SPONSORED ADS & FRANCHISE STORE
 * ===================================================================== */
interface PlansViewProps {
  currentPlan: PlanTier;
  whatsappBalance: number;
  recentOrders: BillingOrder[];
  onStartCheckout: (selection: {
    itemType: BillingItemType;
    itemId: string;
    billingCycle: BillingCycle;
  }) => void;
  onViewInvoice: (order: BillingOrder) => void;
  onRedeemKey: (
    code: string,
  ) => Promise<{ ok: boolean; message: string }> | { ok: boolean; message: string };
}

export function PlansView({
  currentPlan,
  whatsappBalance,
  recentOrders,
  onStartCheckout,
  onViewInvoice,
  onRedeemKey,
}: PlansViewProps) {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [keyInput, setKeyInput] = useState('');
  const [redeemFeedback, setRedeemFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    const res = await onRedeemKey(keyInput.trim().toUpperCase());
    setRedeemFeedback(res);
    if (res.ok) setKeyInput('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Self-Serve Subscriptions, Credit Packs & Sponsored Placements
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Plans: Standard, Royal, Premium & Super Premium
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pay via zero-fee UPI QR, Bank Transfer, or Instant Checkout with GST tax invoices. Use
            code <span className="font-mono font-semibold text-slate-900">LAUNCH20</span> for 20%
            off.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              billing === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('yearly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              billing === 'yearly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Yearly (Save 16%)
          </button>
        </div>
      </div>

      {/* 1. Plan Subscription Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLAN_DEFINITIONS.map((plan) => {
          const isCurrent = currentPlan === plan.tier;
          const price = billing === 'monthly' ? plan.monthlyPriceInr : plan.yearlyPriceInr;
          return (
            <div
              key={plan.tier}
              className={`bg-white rounded-xl p-6 flex flex-col justify-between border transition-shadow hover:shadow-md ${
                plan.tier === 'Super Premium'
                  ? 'border-blue-700 ring-1 ring-blue-700/10'
                  : 'border-slate-200'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{plan.audience}</p>
                <h2 className="mt-1 font-display text-xl font-bold text-slate-900">{plan.tier}</h2>
                <p className="mt-4 text-3xl font-bold text-slate-900 tabular-nums">
                  {price === 0 ? 'Free' : formatInr(price)}
                  {price > 0 && (
                    <span className="text-xs font-normal text-slate-500">
                      /{billing === 'monthly' ? 'mo' : 'yr'}
                    </span>
                  )}
                </p>

                <ul className="mt-6 space-y-2.5 text-xs text-slate-700 border-t border-slate-100 pt-5">
                  <li className="flex items-center gap-2 tabular-nums">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    Up to {plan.maxListings} business listings
                  </li>
                  <li className="flex items-center gap-2 tabular-nums">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    {plan.whatsappCredits.toLocaleString('en-IN')} WhatsApp API credits
                  </li>
                  <li className="flex items-center gap-2 tabular-nums">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    Up to {plan.maxPhotos} photos + Big Cover Photo
                  </li>
                  <li className="flex items-center gap-2">
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        plan.includesOnePageSite ? 'text-emerald-700' : 'text-slate-300'
                      }`}
                    />
                    <span className={plan.includesOnePageSite ? '' : 'text-slate-400 line-through'}>
                      Category One-Page Website
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        plan.includesCustomDomain ? 'text-emerald-700' : 'text-slate-300'
                      }`}
                    />
                    <span className={plan.includesCustomDomain ? '' : 'text-slate-400 line-through'}>
                      Custom Domain Mapping
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        plan.includesVideoUrl ? 'text-emerald-700' : 'text-slate-300'
                      }`}
                    />
                    <span className={plan.includesVideoUrl ? '' : 'text-slate-400 line-through'}>
                      YouTube Video URL Embed
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartCheckout({
                    itemType: 'plan',
                    itemId: plan.key,
                    billingCycle: billing,
                  })
                }
                disabled={isCurrent}
                className={`mt-6 w-full py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors ${
                  isCurrent
                    ? 'bg-slate-100 text-slate-500 cursor-default'
                    : plan.tier === 'Super Premium'
                      ? 'bg-blue-700 text-white hover:bg-blue-800'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent
                  ? 'Current Active Plan'
                  : price === 0
                    ? 'Switch to Standard'
                    : `Buy ${plan.tier} (${formatInr(price)})`}
              </button>
            </div>
          );
        })}
      </div>

      {/* 2. WhatsApp & SMS Reminder Credit Top-Up Packs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              WhatsApp & SMS API Credit Packs
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              High-margin pay-as-you-go reminder bundles for AMC renewals, clinics, and service
              follow-ups.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-700">
            Current Balance:{' '}
            <strong className="font-mono text-emerald-700 tabular-nums">
              {whatsappBalance.toLocaleString('en-IN')} credits
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CREDIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className={`bg-white rounded-xl p-5 border flex flex-col justify-between ${
                pack.popular ? 'border-emerald-600 ring-1 ring-emerald-600/10' : 'border-slate-200'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-900">{pack.name}</p>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {formatInr(pack.priceInr)}
                </p>
                <p className="mt-1.5 text-xs text-slate-600">{pack.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartCheckout({
                    itemType: 'whatsapp_credits',
                    itemId: pack.id,
                    billingCycle: 'one_time',
                  })
                }
                className="mt-5 w-full py-2 px-3 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Buy {pack.credits.toLocaleString('en-IN')} Credits
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Sponsored Ad Placements & White-Label City Franchise */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {AD_PACKAGES.map((pkg) => (
          <div
            key={pkg.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-medium text-blue-700">
                Sponsored Placement · {pkg.durationDays} Days
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{pkg.name}</h3>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {formatInr(pkg.priceInr)}
              </p>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">{pkg.description}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                onStartCheckout({
                  itemType: 'sponsored_ad',
                  itemId: pkg.id,
                  billingCycle: 'one_time',
                })
              }
              className="mt-5 w-full py-2.5 px-4 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
            >
              Book Ad Slot
            </button>
          </div>
        ))}

        {WHITE_LABEL_PACKAGES.map((pkg) => (
          <div
            key={pkg.id}
            className="bg-slate-950 text-white rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-medium text-emerald-400">
                High-Ticket Partner License · Annual
              </p>
              <h3 className="mt-1 font-display text-lg font-bold">{pkg.name}</h3>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                {formatInr(pkg.priceInr)}
                <span className="text-xs font-normal text-slate-400">/yr</span>
              </p>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{pkg.description}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                onStartCheckout({
                  itemType: 'white_label',
                  itemId: pkg.id,
                  billingCycle: 'yearly',
                })
              }
              className="mt-5 w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-white rounded-lg hover:bg-slate-100"
            >
              Purchase White-Label License
            </button>
          </div>
        ))}
      </section>

      {/* 4. License Key Redemption Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-700" />
            Have an Activation License Key?
          </h2>
          <p className="text-xs text-slate-600">
            Enter a Super Owner generated key (for example{' '}
            <code className="font-mono text-slate-800">BG-RYL-4M7T-2W9K-6J8V</code>) to instantly
            upgrade your plan and add WhatsApp credits.
          </p>
        </div>

        <form onSubmit={handleRedeem} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <input
            type="text"
            aria-label="License key code"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="BG-SPR-XXXX-XXXX-XXXX"
            className="px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg sm:w-64 uppercase"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            Redeem Key
          </button>
        </form>
      </div>
      {redeemFeedback && (
        <p
          className={`text-sm font-medium ${
            redeemFeedback.ok ? 'text-emerald-700' : 'text-red-700'
          }`}
        >
          {redeemFeedback.message}
        </p>
      )}

      {/* 5. Recent GST Invoices */}
      {recentOrders.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Recent Billing Orders & GST Invoices
          </h2>
          <div className="divide-y divide-slate-100">
            {recentOrders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-slate-900">
                    {order.invoiceNumber}
                  </span>
                  <span className="text-slate-600 ml-2">
                    {order.itemName} · {formatInr(order.totalInr)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-semibold ${
                      order.status === 'paid'
                        ? 'text-emerald-700'
                        : order.status === 'pending_verification'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {order.status === 'paid'
                      ? 'Paid'
                      : order.status === 'pending_verification'
                        ? 'Pending UPI'
                        : 'Rejected'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewInvoice(order)}
                    className="text-blue-700 font-semibold hover:underline"
                  >
                    View Invoice
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* =====================================================================
 * 5. HELP & SUPPORT CENTER
 * ===================================================================== */
interface HelpCenterViewProps {
  supportPhone: string;
  onSubmitTicket: (subject: string, message: string) => void;
}

const FAQS = [
  {
    q: 'How do I attach a custom domain to my category one-page website?',
    a: 'Open Workspace -> Website Builder, select your business, enter your domain (e.g. myclinic.in), and point an A or CNAME record to our host. Custom domain mapping is available on Premium and Super Premium plans.',
  },
  {
    q: 'How does the Service Next Reminder & WhatsApp Message Balance work?',
    a: 'Each scheduled service reminder sent through the WhatsApp API or SMS API deducts 1 credit from your WhatsApp Message Balance. Admins and Owners can top up credits or assign them via activation keys.',
  },
  {
    q: 'How do I get the Verified / Trusted stamp on my business listing?',
    a: 'Submit your GST Certificate, PAN, Aadhaar, or Trade License under Workspace -> KYC Approvals. Once a Sub Admin or Admin approves the document, your listing automatically displays the Verified & Trusted stamp.',
  },
  {
    q: 'Can I upload hundreds of directory listings from Excel?',
    a: 'Yes. Go to Workspace -> Excel Upload / Download, download the formatted .xlsx template, populate your rows, and upload the workbook to preview and bulk import validated listings.',
  },
];

export function HelpCenterView({ supportPhone, onSubmitTicket }: HelpCenterViewProps) {
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [sent, setSent] = useState(false);

  const filteredFaqs = FAQS.filter(
    (f) =>
      !search.trim() ||
      `${f.q} ${f.a}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) return;
    onSubmitTicket(subject.trim(), details.trim());
    setSubject('');
    setDetails('');
    setSent(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-blue-700">Documentation & Support Desk</p>
        <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">Help Center</h1>
        <p className="text-sm text-slate-600 mt-1">
          Guides for One-Page Websites, WhatsApp API setup, KYC verification, Excel bulk upload, and
          White-Label WebView / Android / iOS builds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search help articles..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />
          </div>

          <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl">
            {filteredFaqs.map((faq) => (
              <div key={faq.q} className="p-5">
                <h2 className="text-sm font-semibold text-slate-900 flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                  {faq.q}
                </h2>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed pl-6">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold text-slate-900">Contact Support</h2>
          <p className="text-xs text-slate-600">
            Helpline: <span className="font-mono text-slate-900">{supportPhone}</span>
          </p>
          {sent ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 space-y-2">
              <p className="font-semibold">Support request logged.</p>
              <p>Our admin team has recorded your ticket in the Activity Log and will follow up shortly.</p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="underline font-medium"
              >
                Submit another request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Subject (e.g. Custom Domain DNS)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={4}
                required
                placeholder="Describe your question or issue..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Support Ticket
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
