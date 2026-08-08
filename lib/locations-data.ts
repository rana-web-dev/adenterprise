// lib/location-data.ts
import divisionsData from '@/data/divisions.json';
import districtsData from '@/data/districts.json';
import upazilasData from '@/data/upazilas.json';

// ===== TYPES =====
export interface Division {
  id: string;
  name: string;
  bn_name: string;
  lat: string;
  long: string;
}

export interface District {
  id: string;
  division_id: string;
  name: string;
  bn_name: string;
  lat: string;
  long: string;
}

export interface Upazila {
  id: string;
  district_id: string;
  name: string;
  bn_name: string;
}

// ===== EXTRACT ARRAYS FROM OBJECTS =====
const divisions: Division[] = (divisionsData as any).divisions || [];
const districts: District[] = (districtsData as any).districts || [];
const upazilas: Upazila[] = (upazilasData as any).upazilas || [];

// ===== EXPORT FUNCTIONS =====
export function getDivisions(): Division[] {
  return divisions;
}

export function getDistrictsByDivision(divisionId: string): District[] {
  return districts.filter((d) => d.division_id === divisionId);
}

export function getUpazilasByDistrict(districtId: string): Upazila[] {
  return upazilas.filter((u) => u.district_id === districtId);
}

export function getDivisionById(id: string): Division | undefined {
  return divisions.find((d) => d.id === id);
}

export function getDistrictById(id: string): District | undefined {
  return districts.find((d) => d.id === id);
}

export function getUpazilaById(id: string): Upazila | undefined {
  return upazilas.find((u) => u.id === id);
}

export function searchUpazilas(query: string): Upazila[] {
  const lowerQuery = query.toLowerCase();
  return upazilas.filter(
    (u) =>
      u.name.toLowerCase().includes(lowerQuery) ||
      u.bn_name.includes(query)
  );
}

export function getDistrictsWithDivision(): (District & { divisionName: string })[] {
  return districts.map((district) => {
    const division = divisions.find((d) => d.id === district.division_id);
    return {
      ...district,
      divisionName: division?.name || '',
    };
  });
}

export function isValidDivision(id: string): boolean {
  return divisions.some((d) => d.id === id);
}

export function isValidDistrict(id: string): boolean {
  return districts.some((d) => d.id === id);
}

export function isValidUpazila(id: string): boolean {
  return upazilas.some((u) => u.id === id);
}

export function getDistrictsByDivisionName(divisionName: string): District[] {
  const division = divisions.find(
    (d) => d.name.toLowerCase() === divisionName.toLowerCase()
  );
  return division ? getDistrictsByDivision(division.id) : [];
}

export function getUpazilasByDistrictName(districtName: string): Upazila[] {
  const district = districts.find(
    (d) => d.name.toLowerCase() === districtName.toLowerCase()
  );
  return district ? getUpazilasByDistrict(district.id) : [];
}

export function getFullLocationHierarchy() {
  return divisions.map((division) => ({
    ...division,
    districts: getDistrictsByDivision(division.id).map((district) => ({
      ...district,
      upazilas: getUpazilasByDistrict(district.id),
    })),
  }));
}