export interface ShareCode {
  code: string;
  issued: string;
  expires: string;
  status: 'active' | 'expiring' | 'expired';
}

export interface ShareCodeHistory {
  code: string;
  issued: string;
  expires: string;
}

export interface ProofId {
  type: string;
  number: string;
  issueDate: string;
  expiry: string;
  status: 'verified' | 'pending' | 'rejected';
  verifiedBy?: string;
  verifiedDate?: string;
}

export interface ComplianceItem {
  item: string;
  status: 'yes' | 'no' | 'pending';
  date?: string;
}

export interface Staff {
  id: string;
  name: string;
  role: string;
  department: string;
  property: string;
  employeeId: string;
  email: string;
  phone: string;
  dob: string;
  address: string;
  location: string;
  joinDate: string;
  status: 'active' | 'leave' | 'inactive';
  manager: string;
  niNumber: string;
  shareCode?: ShareCode;
  shareCodeHistory?: ShareCodeHistory[];
  emergencyPhone: string;
  emergencyRelation: string;
  proofIds: ProofId[];
  rightToWork: string;
  compliance: ComplianceItem[];
  training: ComplianceItem[];
  skills: string[];
  bio: string;
  photo: string;
}

export interface StaffDocument {
  id: string;
  staffId: string;
  category: 'id_doc' | 'payslip' | 'invoice' | 'attendance';
  name: string;
  size: number;
  type: string;
  data: string;
  date: string;
}
