import type { User, Vehicle, Valuation, Negotiation, RepairOrder, Expense, AuditLog, InspectionItem, ValuationFactor, RepairItem } from '@prisma/client';

export type UserRole = 'ADMIN' | 'REVIEWER' | 'PROCESSOR';

export type VehicleStatus =
  | 'PENDING_INSPECTION'
  | 'INSPECTION_COMPLETED'
  | 'VALUATION_IN_PROGRESS'
  | 'VALUATION_PENDING_REVIEW'
  | 'VALUATION_APPROVED'
  | 'NEGOTIATION_IN_PROGRESS'
  | 'NEGOTIATION_COMPLETED'
  | 'PURCHASED'
  | 'PREPARATION_IN_PROGRESS'
  | 'PREPARATION_COMPLETED'
  | 'FOR_SALE'
  | 'SOLD'
  | 'REJECTED';

export type InspectionCategory =
  | 'EXTERIOR'
  | 'INTERIOR'
  | 'ENGINE'
  | 'CHASSIS'
  | 'ELECTRICAL'
  | 'MECHANICAL'
  | 'TIRES'
  | 'DOCUMENTS'
  | 'OTHER';

export type ItemCondition = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'NEEDS_REPAIR' | 'CRITICAL';

export type ValuationStatus = 'PENDING' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';

export type NegotiationResult = 'AGREED' | 'REJECTED' | 'CONTINUING';

export type RepairStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type RepairCategory = 'MECHANICAL' | 'ELECTRICAL' | 'BODY' | 'INTERIOR' | 'CLEANING' | 'INSPECTION' | 'OTHER';

export type ExpenseType = 'REPAIR' | 'INSURANCE' | 'FUEL' | 'TRANSPORTATION' | 'DOCUMENTATION' | 'ADMIN' | 'OTHER';

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT' | 'REVIEW' | 'NEGOTIATE' | 'PURCHASE' | 'COMPLETE';

export interface VehicleWithDetails extends Vehicle {
  createdBy: User;
  inspections: InspectionItem[];
  valuations: (Valuation & { createdBy: User; factors: ValuationFactor[] })[];
  negotiations: (Negotiation & { createdBy: User })[];
  repairs: (RepairOrder & { createdBy: User; items: RepairItem[] })[];
  expenses: Expense[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
}

export interface CreateVehicleRequest {
  plateNumber: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  color?: string;
  fuelType: string;
  transmission: string;
  bodyType?: string;
  firstRegisterDate?: string;
}

export interface CreateValuationRequest {
  vehicleId: string;
  basePrice: number;
  inspectionDeduction: number;
  marketAdjustment: number;
  additionalNotes?: string;
  proposedPrice: number;
  factors: {
    factorType: string;
    factorName: string;
    description: string;
    impact: number;
    impactType: 'ADDITION' | 'DEDUCTION';
  }[];
}

export interface CreateNegotiationRequest {
  vehicleId: string;
  roundNumber: number;
  sellerAskingPrice: number;
  ourOfferPrice: number;
  counterPrice?: number;
  negotiationResult?: string;
  notes?: string;
  contactName?: string;
  contactPhone?: string;
}

export interface Statistics {
  totalVehicles: number;
  pendingInspection: number;
  pendingReview: number;
  inNegotiation: number;
  inPreparation: number;
  sold: number;
  totalPurchaseAmount: number;
  totalSaleAmount: number;
  totalProfit: number;
  abnormalCount: number;
}

export interface ProfitAnalysis {
  vehicleId: string;
  plateNumber: string;
  brand: string;
  model: string;
  purchasePrice: number;
  repairCosts: number;
  otherCosts: number;
  totalCost: number;
  salePrice: number;
  profit: number;
  profitMargin: number;
  soldAt?: Date;
}
