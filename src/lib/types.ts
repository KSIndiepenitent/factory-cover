export type Category = "warranty-extension" | "special-coverage" | "customer-satisfaction";

export type VehicleRef = {
  key: string;
  year: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
};

export type Program = {
  id: string;
  tsb: string;
  campaign: string;
  type: string;
  dateAdded: string;
  communicationDate: string;
  summary: string;
  title: string;
  reasons: string[];
  category: Category;
  components: string[];
  mfrSystems: string[];
  vehicles: VehicleRef[];
  vehicleCount: number;
  pdfUrl: string;
  pdfSource: string;
  pdfDocuments: { url: string; fileName: string; label: string }[];
};

export type VehicleRecord = {
  year: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  apiMake: string;
  apiModel: string;
  programCount: number;
  programIds: string[];
  recallCount?: number;
  recallIds?: string[];
  complaintCount?: number;
  complaintComponents?: string[];
};

export type Meta = {
  generatedAt: string;
  source: string;
  programCount: number;
  vehicleCount: number;
  coveredVehicleCount: number;
  makeCount: number;
  pdfResolved: number;
  recallCount?: number;
  complaintCount?: number;
  modelYears: [number, number];
};

export type Featured = {
  label: string;
  id: string;
  title: string;
  year: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  href: string;
  dateAdded: string;
  category: Category;
};

export type RecentItem = {
  id: string;
  title: string;
  category: Category;
  dateAdded: string;
  type: string;
  pdfUrl: string;
  vehicles: VehicleRef[];
  vehicleCount: number;
};

export type PickerData = {
  years: number[];
  makesByYear: Record<string, string[]>;
  modelsByYearMake: Record<string, { model: string; modelSlug: string; programCount: number }[]>;
};

export type VerticalId = "rv" | "powersports";

export type VerticalMeta = {
  generatedAt: string;
  vertical: VerticalId;
  source: string;
  bulletinCount: number;
  recallCount: number;
  cpscCount: number;
  vehicleCount: number;
  makeCount: number;
  pdfResolved: number;
  modelYears: [number, number];
};

export type VerticalVehicle = {
  year: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  bulletinCount: number;
  recallCount: number;
  cpscCount: number;
  bulletinIds: string[];
  recallIds: string[];
  cpscIds: string[];
};

export type VerticalBulletin = {
  id: string;
  tsb: string;
  campaign: string;
  type: string;
  dateAdded: string;
  communicationDate: string;
  summary: string;
  title: string;
  components: string[];
  vehicleCount: number;
  sampleVehicle?: {
    year: number;
    make: string;
    model: string;
    makeSlug: string;
    modelSlug: string;
  } | null;
  pdfUrl: string;
  pdfSource: string;
  pdfDocuments: { url: string; fileName: string; label: string }[];
};

export type VerticalRecall = {
  id: string;
  mfrCampaign: string;
  component: string;
  date: string;
  defect: string;
  consequence: string;
  remedy: string;
  notes: string;
  doNotDrive: boolean;
  parkOutside: boolean;
  url: string;
  vehicleCount: number;
};

export type CarRecall = VerticalRecall;

export type VerticalCpsc = {
  id: string;
  title: string;
  date: string;
  summary: string;
  url: string;
  vehicleCount: number;
  vehicles: {
    key: string;
    year: number;
    make: string;
    model: string;
    makeSlug: string;
    modelSlug: string;
  }[];
};
