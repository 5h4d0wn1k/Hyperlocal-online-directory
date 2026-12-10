import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  ActivityLog,
  BusinessListing,
  JobPost,
  PropertyListing,
  QuoteRequest,
  SearchKeywordLog,
  ServiceBooking,
  UserProfile,
} from '../types/directory';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'User'),
        email: String(data.email || user.email || ''),
        phone: typeof data.phone === 'string' ? data.phone : '',
        role: data.role || 'customer',
        planTier: data.planTier || 'standard',
        whatsappBalance: typeof data.whatsappBalance === 'number' ? data.whatsappBalance : 25,
        kycStatus: data.kycStatus || 'unsubmitted',
        activeLicenseKey: typeof data.activeLicenseKey === 'string' ? data.activeLicenseKey : '',
        language: data.language || 'en',
      };
    }

    const isSuperOwnerEmail =
      user.emailVerified && user.email?.toLowerCase() === 'nikhilnagpure203@gmail.com';
    const profilePayload = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'Member').slice(0, 100),
      email: (user.email || '').slice(0, 160),
      phone: '',
      role: isSuperOwnerEmail ? 'super_owner' : 'customer',
      planTier: isSuperOwnerEmail ? 'super_premium' : 'standard',
      whatsappBalance: isSuperOwnerEmail ? 5000 : 25,
      kycStatus: isSuperOwnerEmail ? 'verified' : 'unsubmitted',
      language: 'en',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      uid: user.uid,
      displayName: profilePayload.displayName,
      email: profilePayload.email,
      phone: '',
      role: profilePayload.role as UserProfile['role'],
      planTier: profilePayload.planTier as UserProfile['planTier'],
      whatsappBalance: profilePayload.whatsappBalance,
      kycStatus: profilePayload.kycStatus as UserProfile['kycStatus'],
      language: 'en',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicBusinesses(): Promise<BusinessListing[]> {
  const path = 'businesses';
  try {
    const q = query(collection(db, path), where('status', '==', 'active'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        businessName: String(data.businessName || ''),
        businessType: data.businessType || 'Service',
        category: String(data.category || ''),
        subCategory: String(data.subCategory || ''),
        ownerName: String(data.ownerName || ''),
        address: String(data.address || ''),
        village: typeof data.village === 'string' ? data.village : '',
        city: String(data.city || ''),
        state: String(data.state || ''),
        mobile: String(data.mobile || ''),
        alternateNo: typeof data.alternateNo === 'string' ? data.alternateNo : '',
        whatsappNo: String(data.whatsappNo || ''),
        details: String(data.details || ''),
        services: Array.isArray(data.services) ? data.services.map(String) : [],
        experienceStartYear: Number(data.experienceStartYear || 2020),
        openTime: String(data.openTime || '09:30 AM'),
        closeTime: String(data.closeTime || '08:30 PM'),
        bigPhotoUrl: String(data.bigPhotoUrl || ''),
        photos: Array.isArray(data.photos) ? data.photos.map(String) : [],
        videoUrl: typeof data.videoUrl === 'string' ? data.videoUrl : '',
        verified: Boolean(data.verified),
        tier: data.tier || 'Standard',
        customDomain: typeof data.customDomain === 'string' ? data.customDomain : '',
        websiteEnabled: Boolean(data.websiteEnabled),
        websiteTagline: typeof data.websiteTagline === 'string' ? data.websiteTagline : '',
        websiteTheme: typeof data.websiteTheme === 'string' ? data.websiteTheme : '',
        status: data.status || 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistBusinessToCloud(
  listing: BusinessListing,
  preserveAdminFields = false,
): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = listing.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `biz_${Date.now()}`;
  const path = `businesses/${safeId}`;
  try {
    await setDoc(
      doc(db, 'businesses', safeId),
      {
        ownerId: auth.currentUser.uid,
        businessName: listing.businessName.slice(0, 120),
        businessType: listing.businessType,
        category: listing.category.slice(0, 60),
        subCategory: listing.subCategory.slice(0, 60),
        ownerName: listing.ownerName.slice(0, 100),
        address: listing.address.slice(0, 240),
        village: (listing.village || '').slice(0, 80),
        city: listing.city.slice(0, 80),
        state: listing.state.slice(0, 80),
        mobile: listing.mobile.slice(0, 24),
        alternateNo: (listing.alternateNo || '').slice(0, 24),
        whatsappNo: listing.whatsappNo.slice(0, 24),
        details: listing.details.slice(0, 2000),
        services: listing.services.slice(0, 12),
        experienceStartYear: listing.experienceStartYear,
        openTime: listing.openTime.slice(0, 16),
        closeTime: listing.closeTime.slice(0, 16),
        bigPhotoUrl: listing.bigPhotoUrl.slice(0, 500),
        photos: listing.photos.slice(0, 8),
        videoUrl: (listing.videoUrl || '').slice(0, 500),
        verified: preserveAdminFields ? Boolean(listing.verified) : false,
        tier: preserveAdminFields ? listing.tier : 'Standard',
        customDomain: (listing.customDomain || '').slice(0, 120),
        websiteEnabled: listing.websiteEnabled,
        websiteTagline: (listing.websiteTagline || '').slice(0, 180),
        websiteTheme: (listing.websiteTheme || listing.category).slice(0, 40),
        status: listing.status || 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function persistSearchLogToCloud(entry: SearchKeywordLog): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `slog_${Date.now()}`;
  const path = `search_logs/${safeId}`;
  try {
    await setDoc(doc(db, 'search_logs', safeId), {
      keyword: entry.keyword.slice(0, 120),
      vertical: entry.vertical,
      cityFilter: (entry.cityFilter || 'All').slice(0, 80),
      resultCount: entry.resultCount,
      searchedDate: entry.searchedDate.slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistActivityLogToCloud(entry: ActivityLog): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `act_${Date.now()}`;
  const path = `activity_logs/${safeId}`;
  try {
    await setDoc(doc(db, 'activity_logs', safeId), {
      actorUid: auth.currentUser.uid,
      actorName: entry.actorName.slice(0, 100),
      actorRole: entry.actorRole,
      module: entry.module.slice(0, 48),
      action: entry.action.slice(0, 160),
      details: (entry.details || '').slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistJobToCloud(job: {
  id: string;
  title: string;
  company: string;
  category: string;
  jobType: string;
  salaryRange: string;
  experience: string;
  city: string;
  state: string;
  contactPhone: string;
  whatsappNo?: string;
  description: string;
  status: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = job.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `job_${Date.now()}`;
  const path = `jobs/${safeId}`;
  try {
    await setDoc(doc(db, 'jobs', safeId), {
      ownerId: auth.currentUser.uid,
      title: job.title.slice(0, 120),
      company: job.company.slice(0, 100),
      category: job.category.slice(0, 60),
      jobType: job.jobType,
      salaryRange: job.salaryRange.slice(0, 60),
      experience: job.experience.slice(0, 60),
      city: job.city.slice(0, 80),
      state: job.state.slice(0, 80),
      contactPhone: job.contactPhone.slice(0, 24),
      whatsappNo: (job.whatsappNo || job.contactPhone).slice(0, 24),
      description: job.description.slice(0, 1500),
      status: job.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistPropertyToCloud(prop: {
  id: string;
  vertical: string;
  title: string;
  listingMode: string;
  priceLabel: string;
  areaOrSharing: string;
  address: string;
  city: string;
  state: string;
  ownerName: string;
  contactPhone: string;
  whatsappNo?: string;
  photoUrl: string;
  amenities: string[];
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = prop.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `prop_${Date.now()}`;
  const path = `properties/${safeId}`;
  try {
    await setDoc(doc(db, 'properties', safeId), {
      ownerId: auth.currentUser.uid,
      vertical: prop.vertical,
      title: prop.title.slice(0, 140),
      listingMode: prop.listingMode,
      priceLabel: prop.priceLabel.slice(0, 60),
      areaOrSharing: prop.areaOrSharing.slice(0, 80),
      address: prop.address.slice(0, 200),
      city: prop.city.slice(0, 80),
      state: prop.state.slice(0, 80),
      ownerName: prop.ownerName.slice(0, 100),
      contactPhone: prop.contactPhone.slice(0, 24),
      whatsappNo: (prop.whatsappNo || prop.contactPhone).slice(0, 24),
      photoUrl: prop.photoUrl.slice(0, 500),
      amenities: prop.amenities.slice(0, 10),
      verified: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistReminderToCloud(rem: {
  id: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  serviceType: string;
  nextDueDate: string;
  channel: string;
  message: string;
  status: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = rem.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `rem_${Date.now()}`;
  const path = `reminders/${safeId}`;
  try {
    await setDoc(doc(db, 'reminders', safeId), {
      ownerId: auth.currentUser.uid,
      businessName: rem.businessName.slice(0, 120),
      customerName: rem.customerName.slice(0, 100),
      customerPhone: rem.customerPhone.slice(0, 24),
      serviceType: rem.serviceType.slice(0, 120),
      nextDueDate: rem.nextDueDate.slice(0, 32),
      channel: rem.channel,
      message: rem.message.slice(0, 600),
      status: rem.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBusinessFromCloud(businessId: string): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = businessId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeId) return;
  const path = `businesses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'businesses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateUserProfileInCloud(patch: {
  displayName?: string;
  phone?: string;
  language?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const path = `users/${auth.currentUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', auth.currentUser.uid), {
      ...(patch.displayName ? { displayName: patch.displayName.slice(0, 100) } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone.slice(0, 24) } : {}),
      ...(patch.language ? { language: patch.language } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistNewsToCloud(article: {
  id: string;
  authorName: string;
  format: string;
  headline: string;
  body: string;
  category: string;
  imageUrl?: string;
  youtubeUrl?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = article.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `news_${Date.now()}`;
  const path = `news/${safeId}`;
  try {
    await setDoc(doc(db, 'news', safeId), {
      authorId: auth.currentUser.uid,
      authorName: article.authorName.slice(0, 100),
      format: article.format,
      headline: article.headline.slice(0, 180),
      body: article.body.slice(0, 3000),
      category: article.category.slice(0, 60),
      imageUrl: (article.imageUrl || '').slice(0, 500),
      youtubeUrl: (article.youtubeUrl || '').slice(0, 500),
      publishedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistAdToCloud(ad: {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetUrl?: string;
  placement: string;
  category?: string;
  active: boolean;
  clicks: number;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = ad.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `ad_${Date.now()}`;
  const path = `ads/${safeId}`;
  try {
    await setDoc(doc(db, 'ads', safeId), {
      ownerId: auth.currentUser.uid,
      title: ad.title.slice(0, 120),
      subtitle: ad.subtitle.slice(0, 220),
      ctaLabel: ad.ctaLabel.slice(0, 40),
      targetUrl: (ad.targetUrl || '').slice(0, 500),
      placement: ad.placement,
      category: (ad.category || '').slice(0, 60),
      active: Boolean(ad.active),
      clicks: Number(ad.clicks) || 0,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistWhiteLabelToCloud(tenant: {
  id: string;
  brandName: string;
  domain: string;
  accentHex: string;
  supportPhone: string;
  androidPackageId: string;
  iosBundleId: string;
  webviewUrl?: string;
  active: boolean;
}): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = tenant.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `wl_${Date.now()}`;
  const path = `white_labels/${safeId}`;
  try {
    await setDoc(doc(db, 'white_labels', safeId), {
      brandName: tenant.brandName.slice(0, 80),
      domain: tenant.domain.slice(0, 120),
      accentHex: tenant.accentHex.slice(0, 16),
      supportPhone: tenant.supportPhone.slice(0, 24),
      androidPackageId: tenant.androidPackageId.slice(0, 120),
      iosBundleId: tenant.iosBundleId.slice(0, 120),
      webviewUrl: (tenant.webviewUrl || '').slice(0, 240),
      active: Boolean(tenant.active),
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistPlatformConfigToCloud(cfg: {
  featureLocks: Record<string, unknown>;
  whatsappProvider: string;
  whatsappEndpoint: string;
  smsProvider: string;
  smsSenderId: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const path = 'platform_config/default';
  try {
    await setDoc(doc(db, 'platform_config', 'default'), {
      featureLocks: cfg.featureLocks,
      whatsappProvider: cfg.whatsappProvider.slice(0, 80),
      whatsappEndpoint: cfg.whatsappEndpoint.slice(0, 240),
      smsProvider: cfg.smsProvider.slice(0, 80),
      smsSenderId: cfg.smsSenderId.slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicJobs(): Promise<JobPost[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('status', '==', 'open'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        title: String(data.title || ''),
        company: String(data.company || ''),
        category: String(data.category || ''),
        jobType: data.jobType || 'Full-time',
        salaryRange: String(data.salaryRange || ''),
        experience: String(data.experience || ''),
        city: String(data.city || ''),
        state: String(data.state || ''),
        contactPhone: String(data.contactPhone || ''),
        whatsappNo: typeof data.whatsappNo === 'string' ? data.whatsappNo : undefined,
        description: String(data.description || ''),
        status: data.status === 'closed' ? 'closed' : 'open',
        createdAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicProperties(): Promise<PropertyListing[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, path),
      where('vertical', 'in', ['real_estate', 'pg_hostel']),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        vertical: data.vertical === 'pg_hostel' ? 'pg_hostel' : 'real_estate',
        title: String(data.title || ''),
        listingMode: data.listingMode || 'Rent',
        priceLabel: String(data.priceLabel || ''),
        areaOrSharing: String(data.areaOrSharing || ''),
        address: String(data.address || ''),
        city: String(data.city || ''),
        state: String(data.state || ''),
        ownerName: String(data.ownerName || ''),
        contactPhone: String(data.contactPhone || ''),
        whatsappNo: typeof data.whatsappNo === 'string' ? data.whatsappNo : undefined,
        photoUrl: String(data.photoUrl || ''),
        amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
        verified: Boolean(data.verified),
        createdAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserBookingsFromCloud(uid: string): Promise<ServiceBooking[]> {
  if (!auth.currentUser) return [];
  const path = 'service_bookings';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        bookingCode: String(data.bookingCode || ''),
        ownerId: String(data.ownerId || uid),
        packageId: String(data.packageId || ''),
        packageTitle: String(data.packageTitle || ''),
        category: String(data.category || ''),
        businessId: typeof data.businessId === 'string' ? data.businessId : undefined,
        businessName: String(data.businessName || ''),
        customerName: String(data.customerName || ''),
        customerPhone: String(data.customerPhone || ''),
        address: String(data.address || ''),
        city: String(data.city || ''),
        scheduledDate: String(data.scheduledDate || ''),
        timeSlot: String(data.timeSlot || ''),
        quantity: Number(data.quantity || 1),
        selectedAddOns: Array.isArray(data.selectedAddOns) ? data.selectedAddOns.map(String) : [],
        baseAmountInr: Number(data.baseAmountInr || 0),
        addOnsAmountInr: Number(data.addOnsAmountInr || 0),
        gstInr: Number(data.gstInr || 0),
        totalAmountInr: Number(data.totalAmountInr || 0),
        paymentMode: data.paymentMode === 'upi_online' ? 'upi_online' : 'pay_after_service',
        status: data.status || 'confirmed',
        assignedTechnician:
          typeof data.assignedTechnician === 'string' ? data.assignedTechnician : undefined,
        notes: typeof data.notes === 'string' ? data.notes : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistServiceBookingToCloud(booking: ServiceBooking): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = booking.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `bk_${Date.now()}`;
  const path = `service_bookings/${safeId}`;
  try {
    await setDoc(doc(db, 'service_bookings', safeId), {
      bookingCode: booking.bookingCode.slice(0, 32),
      ownerId: auth.currentUser.uid,
      packageId: booking.packageId.slice(0, 64),
      packageTitle: booking.packageTitle.slice(0, 120),
      category: booking.category.slice(0, 60),
      businessId: (booking.businessId || '').slice(0, 64),
      businessName: booking.businessName.slice(0, 120),
      customerName: booking.customerName.slice(0, 100),
      customerPhone: booking.customerPhone.slice(0, 24),
      address: booking.address.slice(0, 240),
      city: booking.city.slice(0, 80),
      scheduledDate: booking.scheduledDate.slice(0, 32),
      timeSlot: booking.timeSlot.slice(0, 48),
      quantity: Number(booking.quantity || 1),
      selectedAddOns: (booking.selectedAddOns || []).slice(0, 10),
      baseAmountInr: Number(booking.baseAmountInr || 0),
      addOnsAmountInr: Number(booking.addOnsAmountInr || 0),
      gstInr: Number(booking.gstInr || 0),
      totalAmountInr: Number(booking.totalAmountInr || 0),
      paymentMode: booking.paymentMode,
      status: booking.status,
      assignedTechnician: (booking.assignedTechnician || '').slice(0, 100),
      notes: (booking.notes || '').slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserQuotesFromCloud(uid: string): Promise<QuoteRequest[]> {
  if (!auth.currentUser) return [];
  const path = 'quote_requests';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        quoteCode: String(data.quoteCode || ''),
        ownerId: String(data.ownerId || uid),
        category: String(data.category || ''),
        subService: String(data.subService || ''),
        propertyOrScope: String(data.propertyOrScope || ''),
        budgetBand: String(data.budgetBand || ''),
        urgency: data.urgency || 'within_3_days',
        city: String(data.city || ''),
        locality: String(data.locality || ''),
        customerName: String(data.customerName || ''),
        customerPhone: String(data.customerPhone || ''),
        requirements: String(data.requirements || ''),
        matchedBusinessIds: Array.isArray(data.matchedBusinessIds)
          ? data.matchedBusinessIds.map(String)
          : [],
        matchedBusinessNames: Array.isArray(data.matchedBusinessNames)
          ? data.matchedBusinessNames.map(String)
          : [],
        status: data.status || 'matched',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistQuoteRequestToCloud(quote: QuoteRequest): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = quote.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `qt_${Date.now()}`;
  const path = `quote_requests/${safeId}`;
  try {
    await setDoc(doc(db, 'quote_requests', safeId), {
      quoteCode: quote.quoteCode.slice(0, 32),
      ownerId: auth.currentUser.uid,
      category: quote.category.slice(0, 60),
      subService: quote.subService.slice(0, 80),
      propertyOrScope: quote.propertyOrScope.slice(0, 100),
      budgetBand: quote.budgetBand.slice(0, 60),
      urgency: quote.urgency,
      city: quote.city.slice(0, 80),
      locality: (quote.locality || '').slice(0, 100),
      customerName: quote.customerName.slice(0, 100),
      customerPhone: quote.customerPhone.slice(0, 24),
      requirements: quote.requirements.slice(0, 1000),
      matchedBusinessIds: (quote.matchedBusinessIds || []).slice(0, 5),
      matchedBusinessNames: (quote.matchedBusinessNames || []).slice(0, 5),
      status: quote.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
