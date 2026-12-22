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
};

export type Meta = {
  generatedAt: string;
  source: string;
  programCount: number;
  vehicleCount: number;
  coveredVehicleCount: number;
  makeCount: number;
  pdfResolved: number;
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
