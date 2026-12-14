export type SecurityLevel = 'high' | 'medium' | 'low'

export interface Zone {
  zoneId: string
  name: string
  securityLevel: SecurityLevel
}

export interface Site {
  siteId: string
  name: string
  city: string
  country: string
  timezone: string
  zones: Zone[]
}

export interface RangeQuery {
  siteId: string
  fromUtc: number
  toUtc: number
}

export interface FootfallResponse extends RangeQuery {
  footfall: number
}

export interface DwellResponse extends RangeQuery {
  avgDwellMinutes: number
  dwellRecords: number
}

export interface OccupancyBucket {
  utc: number
  local: string
  /** Average people present during the hour. */
  avg: number
}

export interface OccupancyResponse extends RangeQuery {
  timezone: string
  buckets: OccupancyBucket[]
}

export interface DemographicsBucket {
  utc: number
  local: string
  /** Average males present during the hour (male + female ≈ occupancy). */
  male: number
  female: number
}

export interface DemographicsResponse extends RangeQuery {
  timezone: string
  buckets: DemographicsBucket[]
}

export interface EntryRecord {
  personId: string
  personName: string
  /** Not in the Swagger schema, but returned by the API. */
  gender?: 'male' | 'female' | string
  zoneId: string
  zoneName: string
  severity: SecurityLevel | string
  entryUtc: number
  /** Note: the API returns this in UTC, not site time. Format from entryUtc instead. */
  entryLocal: string
  exitUtc: number | null
  exitLocal: string | null
  dwellMinutes: number | null
}

export interface EntryExitResponse extends RangeQuery {
  totalRecords: number
  totalPages: number
  pageNumber: number
  pageSize: number
  records: EntryRecord[]
}
