import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export interface PharmacyItem {
  id: string;
  name: string;
  dist: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  distance: number;
  isOpen: boolean;
  verifiedStatus: string;
}

interface DutyShiftContext {
  isNightOrAfterHours: boolean;
  effectiveDateStr: string;
  statusBadge: string;
}

// قاموس تحويل أسماء الولايات من العربية إلى التركية الرسمية لضمان دقة 100% مع NosyAPI و CollectAPI
const ARABIC_TO_TURKISH_CITY: Record<string, string> = {
  'اسطنبول': 'İstanbul',
  'إسطنبول': 'İstanbul',
  'بورصة': 'Bursa',
  'بورصا': 'Bursa',
  'انقرة': 'Ankara',
  'أنقرة': 'Ankara',
  'ازمير': 'İzmir',
  'إزمير': 'İzmir',
  'انطاليا': 'Antalya',
  'أنطاليا': 'Antalya',
  'غازي عنتاب': 'Gaziantep',
  'عنتاب': 'Gaziantep',
  'هاتاي': 'Hatay',
  'انطاكيا': 'Hatay',
  'مرسين': 'Mersin',
  'اضنة': 'Adana',
  'أضنة': 'Adana',
  'قونيا': 'Konya',
  'قونية': 'Konya',
  'كوجالي': 'Kocaeli',
  'إزميت': 'Kocaeli',
  'سكاريا': 'Sakarya',
  'صقاريا': 'Sakarya',
  'سامسون': 'Samsun',
  'طرابزون': 'Trabzon',
  'اورفا': 'Şanlıurfa',
  'شانلي اورفا': 'Şanlıurfa',
  'قيصري': 'Kayseri',
  'اسكي شهير': 'Eskişehir',
  'ديار بكر': 'Diyarbakır',
  'موغلا': 'Muğla',
  'يلوا': 'Yalova',
  'يالوفا': 'Yalova',
  'تكيرداغ': 'Tekirdağ',
  'مانيسا': 'Manisa',
  'باليكسير': 'Balıkesir',
  'ايدن': 'Aydın',
  'دنيزلي': 'Denizli',
  'مرعش': 'Kahramanmaraş',
  'كهرمان مرعش': 'Kahramanmaraş',
  'ماردين': 'Mardin',
  'فان': 'Van',
  'ارضروم': 'Erzurum',
  'ملاطيا': 'Malatya',
};

const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  bursa: { lat: 40.1885, lng: 29.061 },
  istanbul: { lat: 41.0082, lng: 28.9784 },
  ankara: { lat: 39.9334, lng: 32.8597 },
  izmir: { lat: 38.4237, lng: 27.1428 },
  antalya: { lat: 36.8969, lng: 30.7133 },
  gaziantep: { lat: 37.0662, lng: 37.3833 },
  hatay: { lat: 36.2023, lng: 36.1613 },
  mersin: { lat: 36.8121, lng: 34.6415 },
  adana: { lat: 37.0, lng: 35.3213 },
  konya: { lat: 37.8746, lng: 32.4932 },
  kocaeli: { lat: 40.8533, lng: 29.8815 },
  sakarya: { lat: 40.7569, lng: 30.3783 },
  samsun: { lat: 41.2867, lng: 36.33 },
  trabzon: { lat: 41.0027, lng: 39.7168 },
  sanliurfa: { lat: 37.1674, lng: 38.7955 },
  kayseri: { lat: 38.7312, lng: 35.4787 },
  eskisehir: { lat: 39.7767, lng: 30.5206 },
  diyarbakir: { lat: 37.9144, lng: 40.2306 },
  mugla: { lat: 37.2153, lng: 28.3636 },
  yalova: { lat: 40.65, lng: 29.2667 },
  tekirdag: { lat: 40.9833, lng: 27.5167 },
  manisa: { lat: 38.6191, lng: 27.4289 },
  balikesir: { lat: 39.6484, lng: 27.8826 },
  aydin: { lat: 37.856, lng: 27.8416 },
  denizli: { lat: 37.7765, lng: 29.0864 },
  kahramanmaras: { lat: 37.5858, lng: 36.9371 },
  mardin: { lat: 37.3212, lng: 40.7245 },
  van: { lat: 38.4891, lng: 43.4089 },
  erzurum: { lat: 39.9, lng: 41.27 },
  malatya: { lat: 38.3552, lng: 38.3095 },
};

const DISTRICT_COORDINATES: Record<string, { lat: number; lng: number }> = {
  osmangazi: { lat: 40.1956, lng: 29.0601 },
  nilufer: { lat: 40.2194, lng: 28.9585 },
  yildirim: { lat: 40.1839, lng: 29.1095 },
  inegol: { lat: 40.0781, lng: 29.5133 },
  gemlik: { lat: 40.4316, lng: 29.1565 },
  mudanya: { lat: 40.3755, lng: 28.8822 },
  gursu: { lat: 40.2153, lng: 29.1904 },
  kestel: { lat: 40.1981, lng: 29.2125 },
  karacabey: { lat: 40.2133, lng: 28.3611 },
  mustafakemalpasa: { lat: 40.0381, lng: 28.4117 },
  orhangazi: { lat: 40.4892, lng: 29.3089 },
  iznik: { lat: 40.4292, lng: 29.7211 },
  yenisehir: { lat: 40.2644, lng: 29.6531 },
  fatih: { lat: 41.0186, lng: 28.9497 },
  esenyurt: { lat: 41.0343, lng: 28.6801 },
  basaksehir: { lat: 41.0976, lng: 28.8062 },
  kadikoy: { lat: 40.9904, lng: 29.0292 },
  uskudar: { lat: 41.0265, lng: 29.0153 },
  besiktas: { lat: 41.043, lng: 29.0073 },
  sisli: { lat: 41.0605, lng: 28.9872 },
  cankaya: { lat: 39.9179, lng: 32.8627 },
  kecioren: { lat: 39.983, lng: 32.866 },
  konak: { lat: 38.4189, lng: 27.1287 },
  bornova: { lat: 38.4622, lng: 27.2162 },
  muratpasa: { lat: 36.8841, lng: 30.7056 },
  alanya: { lat: 36.5438, lng: 31.9998 },
};

function resolveTurkishCityName(rawCity: string): string {
  const cleaned = rawCity.trim();
  if (!cleaned) return 'Bursa';
  if (ARABIC_TO_TURKISH_CITY[cleaned]) {
    return ARABIC_TO_TURKISH_CITY[cleaned];
  }
  return cleaned;
}

function normalizeTurkishText(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .trim();
}

function toTurkishSlug(input: string): string {
  return normalizeTurkishText(input)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getTurkeyDutyContext(): DutyShiftContext {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '';

  const year = Number(getPart('year'));
  const month = Number(getPart('month'));
  const day = Number(getPart('day'));
  const hour = Number(getPart('hour'));
  const minute = Number(getPart('minute'));
  const weekday = getPart('weekday');

  const totalMinutes = hour * 60 + minute;
  const isBeforeMorningCutoff = totalMinutes < 8 * 60 + 30;
  const isEveningDuty = totalMinutes >= 19 * 60;
  const isSunday = weekday === 'Sun';

  const effectiveDate = new Date(Date.UTC(year, month - 1, day));
  if (isBeforeMorningCutoff) {
    effectiveDate.setUTCDate(effectiveDate.getUTCDate() - 1);
  }
  const effectiveDateStr = effectiveDate.toISOString().slice(0, 10);

  if (isEveningDuty || isBeforeMorningCutoff) {
    return {
      isNightOrAfterHours: true,
      effectiveDateStr,
      statusBadge: 'مناوبة ليلية • مفتوحة الآن (19:00 - 08:30)',
    };
  }

  if (isSunday) {
    return {
      isNightOrAfterHours: true,
      effectiveDateStr,
      statusBadge: 'مناوبة الأحد 24 ساعة • مفتوحة الآن',
    };
  }

  return {
    isNightOrAfterHours: false,
    effectiveDateStr,
    statusBadge: 'مناوبة اليوم المعتمدة • مفتوحة 24 ساعة',
  };
}

function calculateDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function getAreaCenter(city: string, district: string): { lat: number; lng: number } {
  const distSlug = toTurkishSlug(district);
  if (distSlug && distSlug !== 'alkl' && DISTRICT_COORDINATES[distSlug]) {
    return DISTRICT_COORDINATES[distSlug];
  }
  const citySlug = toTurkishSlug(city);
  return CITY_COORDINATES[citySlug] || { lat: 40.1885, lng: 29.061 };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '));
}

/**
 * 1) NosyAPI — المصدر الأساسي الفوري
 */
async function fetchFromNosyApi(params: {
  city?: string;
  district?: string;
  lat?: number;
  lng?: number;
  dutyContext: DutyShiftContext;
}): Promise<PharmacyItem[] | null> {
  const apiKey = (process.env.NOSYAPI_KEY || '').trim();
  if (!apiKey) return null;

  try {
    let url = '';
    if (typeof params.lat === 'number' && typeof params.lng === 'number') {
      url = `https://www.nosyapi.com/apiv2/service/pharmacies-on-duty/locations?latitude=${params.lat}&longitude=${params.lng}`;
    } else if (params.city) {
      const citySlug = toTurkishSlug(params.city);
      if (!citySlug) return null;
      const distSlug =
        params.district && params.district !== 'الكل' ? toTurkishSlug(params.district) : '';
      url = `https://www.nosyapi.com/apiv2/service/pharmacies-on-duty?city=${encodeURIComponent(
        citySlug
      )}${distSlug ? `&district=${encodeURIComponent(distSlug)}` : ''}`;
    } else {
      return null;
    }

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(7500),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    if (list.length === 0) return null;

    const fallbackCenter =
      typeof params.lat === 'number' && typeof params.lng === 'number'
        ? { lat: params.lat, lng: params.lng }
        : getAreaCenter(params.city || 'Bursa', params.district || '');

    return list.map((item: Record<string, unknown>, idx: number) => {
      const lat = Number(item.latitude || item.lat) || fallbackCenter.lat + idx * 0.0012;
      const lng = Number(item.longitude || item.lng) || fallbackCenter.lng + idx * 0.0012;
      const distKm =
        typeof item.distanceKm === 'number'
          ? Math.round(item.distanceKm * 10) / 10
          : typeof params.lat === 'number' && typeof params.lng === 'number'
            ? calculateDistanceKm(params.lat, params.lng, lat, lng)
            : 999;

      return {
        id: `nosy-${idx}-${String(item.pharmacyName || item.name || idx)}`,
        name: String(item.pharmacyName || item.name || 'صيدلية مناوبة'),
        dist: String(item.district || params.district || ''),
        address: String(item.address || ''),
        phone: String(item.phone || item.phone2 || '').replace(/[^\d+]/g, ''),
        lat,
        lng,
        distance: distKm,
        isOpen: true,
        verifiedStatus: params.dutyContext.statusBadge,
      };
    });
  } catch {
    return null;
  }
}

/**
 * 2) CollectAPI — المصدر الاحتياطي الثاني
 */
async function fetchFromCollectApi(params: {
  city: string;
  district: string;
  dutyContext: DutyShiftContext;
}): Promise<PharmacyItem[] | null> {
  const apiKey = (process.env.COLLECTAPI_KEY || '').trim();
  if (!apiKey) return null;

  try {
    const il = encodeURIComponent(params.city);
    const ilce =
      params.district && params.district !== 'الكل' ? encodeURIComponent(params.district) : '';
    const url = `https://api.collectapi.com/health/dutyPharmacy?il=${il}${
      ilce ? `&ilce=${ilce}` : ''
    }`;

    const res = await fetch(url, {
      headers: {
        authorization: `apikey ${apiKey}`,
        'content-type': 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(7500),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.result) ? json.result : [];
    if (list.length === 0) return null;

    const areaCenter = getAreaCenter(params.city, params.district);

    return list.map((item: Record<string, unknown>, idx: number) => {
      const locParts = String(item.loc || '').split(',');
      const lat = Number(locParts[0]) || areaCenter.lat + idx * 0.0012;
      const lng = Number(locParts[1]) || areaCenter.lng + idx * 0.0012;

      return {
        id: `collect-${idx}-${String(item.name || idx)}`,
        name: String(item.name || 'صيدلية مناوبة'),
        dist: String(item.dist || params.district || ''),
        address: String(item.address || ''),
        phone: String(item.phone || '').replace(/[^\d+]/g, ''),
        lat,
        lng,
        distance: 999,
        isOpen: true,
        verifiedStatus: params.dutyContext.statusBadge,
      };
    });
  } catch {
    return null;
  }
}

/**
 * 3) المصدر المباشر المجاني المدمج (طبقة طوارئ ثالثة)
 */
async function fetchFromLiveTurkishDutyBoard(params: {
  city: string;
  district: string;
  dutyContext: DutyShiftContext;
  userLat?: number;
  userLng?: number;
}): Promise<PharmacyItem[] | null> {
  const citySlug = toTurkishSlug(params.city);
  if (!citySlug) return null;
  const url = `https://www.eczaneler.gen.tr/nobetci-${encodeURIComponent(citySlug)}`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.8',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8500),
    });

    if (!res.ok) return null;
    const html = await res.text();

    const activeTabMatch = html.match(
      /id="nav-bugun"[\s\S]*?(?=id="nav-yarin"|<\/div>\s*<\/div>\s*<\/div>\s*<div class="col-md-4")/i
    );
    const sectionHtml = activeTabMatch ? activeTabMatch[0] : html;

    const rows = sectionHtml.split(/<tr[^>]*>/i).slice(1);
    const areaCenter = getAreaCenter(params.city, params.district);
    const normalizedTargetDistrict =
      params.district && params.district !== 'الكل'
        ? normalizeTurkishText(params.district)
        : '';

    const parsed: PharmacyItem[] = [];

    rows.forEach((row, idx) => {
      const nameMatch =
        row.match(/class="isim"[^>]*>([\s\S]*?)<\/span>/i) ||
        row.match(/<strong[^>]*>([\s\S]*?Eczanesi[\s\S]*?)<\/strong>/i);
      if (!nameMatch) return;

      const rawName = stripTags(nameMatch[1]);
      if (!rawName || rawName.length < 3) return;

      const distMatch =
        row.match(/bg-info[^>]*>([\s\S]*?)<\/span>/i) ||
        row.match(/class="ilce"[^>]*>([\s\S]*?)<\/span>/i);
      const distName = distMatch ? stripTags(distMatch[1]) : '';

      if (
        normalizedTargetDistrict &&
        distName &&
        !normalizeTurkishText(distName).includes(normalizedTargetDistrict)
      ) {
        return;
      }

      const phoneMatch =
        row.match(/href="tel:([^"]+)"/i) ||
        row.match(/(0\s*\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2})/);
      const phone = phoneMatch ? phoneMatch[1].replace(/[^\d+]/g, '') : '';

      const coordsMatch = row.match(/([34]\d\.\d{4,})\s*,\s*([234]\d\.\d{4,})/);
      const distCenter = distName ? getAreaCenter(params.city, distName) : areaCenter;

      const angle = (idx * 137.5 * Math.PI) / 180;
      const radius = 0.0025 + (idx % 5) * 0.0012;
      const lat = coordsMatch
        ? Number(coordsMatch[1])
        : Math.round((distCenter.lat + Math.cos(angle) * radius) * 100000) / 100000;
      const lng = coordsMatch
        ? Number(coordsMatch[2])
        : Math.round((distCenter.lng + Math.sin(angle) * radius) * 100000) / 100000;

      const cleanRowText = stripTags(
        row
          .replace(/<a[^>]*>[\s\S]*?<\/a>/gi, ' ')
          .replace(/<span[^>]*class="isim"[^>]*>[\s\S]*?<\/span>/gi, ' ')
      )
        .replace(rawName, '')
        .replace(distName, '')
        .replace(/Haritada Göster|Yol Tarifi|Ara/gi, '')
        .trim();

      const distance =
        typeof params.userLat === 'number' && typeof params.userLng === 'number'
          ? calculateDistanceKm(params.userLat, params.userLng, lat, lng)
          : 999;

      parsed.push({
        id: `live-${citySlug}-${idx}-${toTurkishSlug(rawName)}`,
        name: rawName,
        dist: distName || (params.district !== 'الكل' ? params.district : params.city),
        address: cleanRowText || `${distName || params.city} - صيدلية مناوبة معتمدة`,
        phone,
        lat,
        lng,
        distance,
        isOpen: true,
        verifiedStatus: params.dutyContext.statusBadge,
      });
    });

    if (parsed.length === 0) return null;

    if (typeof params.userLat === 'number' && typeof params.userLng === 'number') {
      parsed.sort((a, b) => a.distance - b.distance);
    }

    return parsed;
  } catch {
    return null;
  }
}

async function reverseGeocodeTurkey(
  lat: number,
  lng: number
): Promise<{ city: string; district: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'SmartPharmacyTurkey/1.0',
          'Accept-Language': 'tr',
        },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return { city: 'Bursa', district: 'الكل' };
    const data = await res.json();
    const addr = data?.address || {};

    const rawCity = String(addr.province || addr.state || addr.city || 'Bursa').replace(
      /\s*İli$/i,
      ''
    );
    const rawDistrict = String(
      addr.town || addr.county || addr.city_district || addr.suburb || 'الكل'
    ).replace(/\s*İlçesi$/i, '');

    return { city: rawCity || 'Bursa', district: rawDistrict || 'الكل' };
  } catch {
    return { city: 'Bursa', district: 'الكل' };
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawCity = (searchParams.get('city') || '').trim();
  const rawDistrict = (searchParams.get('district') || 'الكل').trim();
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');

  const dutyContext = getTurkeyDutyContext();

  // 1) البحث عبر GPS
  if (latParam && lngParam) {
    const lat = Number(latParam);
    const lng = Number(lngParam);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: 'إحداثيات الموقع غير صالحة.' }, { status: 400 });
    }

    const nosyGps = await fetchFromNosyApi({ lat, lng, dutyContext });
    if (nosyGps && nosyGps.length > 0) {
      return NextResponse.json({
        pharmacies: nosyGps,
        center: { lat, lng },
        shift: dutyContext,
        source: 'nosyapi',
      });
    }

    const geoArea = await reverseGeocodeTurkey(lat, lng);

    const collectGps = await fetchFromCollectApi({
      city: geoArea.city,
      district: 'الكل',
      dutyContext,
    });
    if (collectGps && collectGps.length > 0) {
      const sorted = collectGps
        .map((ph) => ({ ...ph, distance: calculateDistanceKm(lat, lng, ph.lat, ph.lng) }))
        .sort((a, b) => a.distance - b.distance);
      return NextResponse.json({
        pharmacies: sorted,
        center: { lat, lng },
        detectedArea: geoArea,
        shift: dutyContext,
        source: 'collectapi',
      });
    }

    const liveGps = await fetchFromLiveTurkishDutyBoard({
      city: geoArea.city,
      district: 'الكل',
      dutyContext,
      userLat: lat,
      userLng: lng,
    });
    if (liveGps && liveGps.length > 0) {
      return NextResponse.json({
        pharmacies: liveGps,
        center: { lat, lng },
        detectedArea: geoArea,
        shift: dutyContext,
        source: 'live-board',
      });
    }

    return NextResponse.json(
      {
        error: `تعذر جلب الصيدليات المناوبة حالياً في نطاق (${geoArea.city}).`,
        pharmacies: [],
        center: { lat, lng },
      },
      { status: 502 }
    );
  }

  // 2) البحث بالولاية والمنطقة
  const city = resolveTurkishCityName(rawCity || 'Bursa');
  const district = rawDistrict || 'الكل';
  const center = getAreaCenter(city, district);

  const nosyList = await fetchFromNosyApi({ city, district, dutyContext });
  if (nosyList && nosyList.length > 0) {
    return NextResponse.json({
      pharmacies: nosyList,
      center,
      shift: dutyContext,
      source: 'nosyapi',
    });
  }

  const collectList = await fetchFromCollectApi({ city, district, dutyContext });
  if (collectList && collectList.length > 0) {
    return NextResponse.json({
      pharmacies: collectList,
      center,
      shift: dutyContext,
      source: 'collectapi',
    });
  }

  const liveList = await fetchFromLiveTurkishDutyBoard({ city, district, dutyContext });
  if (liveList && liveList.length > 0) {
    return NextResponse.json({
      pharmacies: liveList,
      center,
      shift: dutyContext,
      source: 'live-board',
    });
  }

  // توسيع البحث تلقائياً للولاية كاملة إذا لم توجد مناوبة في المنطقة الصغيرة
  if (district !== 'الكل') {
    const cityNosy = await fetchFromNosyApi({ city, district: 'الكل', dutyContext });
    if (cityNosy && cityNosy.length > 0) {
      return NextResponse.json({
        pharmacies: cityNosy,
        center,
        shift: dutyContext,
        source: 'nosyapi',
        expandedToCity: true,
      });
    }

    const cityCollect = await fetchFromCollectApi({ city, district: 'الكل', dutyContext });
    if (cityCollect && cityCollect.length > 0) {
      return NextResponse.json({
        pharmacies: cityCollect,
        center,
        shift: dutyContext,
        source: 'collectapi',
        expandedToCity: true,
      });
    }

    const cityLive = await fetchFromLiveTurkishDutyBoard({ city, district: 'الكل', dutyContext });
    if (cityLive && cityLive.length > 0) {
      return NextResponse.json({
        pharmacies: cityLive,
        center,
        shift: dutyContext,
        source: 'live-board',
        expandedToCity: true,
      });
    }
  }

  return NextResponse.json(
    {
      error: `لم يتم العثور على بيانات مناوبة متاحة حالياً لولاية (${city}).`,
      pharmacies: [],
      center,
    },
    { status: 404 }
  );
}