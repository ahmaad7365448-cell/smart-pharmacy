export interface NormalizedRequest {
  id: string;
  userId: string | null;
  courierId: string | null;
  courierName: string;
  patientName: string;
  patientPhone: string;
  medicationName: string;
  prescriptionCode: string;
  prescriptionImageUrl: string;
  medicationImageUrl: string;
  pharmacyName: string;
  city: string;
  district: string;
  deliveryAddress: string;
  status: string;
  createdAt: string;
}

export interface AttachedPhoto {
  file: File;
  preview: string;
}