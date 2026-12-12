export interface TableMeta {
  tableName: string
  tableComment?: string
  engine?: string
  collation?: string
  createTime?: string
}

export interface EnumOption {
  value: string
  label: string
}

export interface FieldConfig {
  columnName: string
  propertyName: string
  label: string
  dataType?: string
  columnType?: string
  javaType: string
  tsType: string
  component: string
  required: boolean
  listVisible: boolean
  queryVisible: boolean
  queryType: string
  unique: boolean
  length?: number
  enumOptions?: EnumOption[]
}

export interface TableGenerationItem {
  tableName: string
  tableComment?: string
  businessModule: string
  entityName: string
  domainName: string
  pageTitle: string
  routePath: string
  icon: string
  fields: FieldConfig[]
}

export interface GenerationRequest {
  dataModule: string
  businessModule: string
  basePackage?: string
  author?: string
  generateFrontend: boolean
  menuParentName?: string
  menuParentPath?: string
  menuSort?: number
  apiGroupName?: string
  roleCodes?: string[]
  tables: TableGenerationItem[]
}

export interface GeneratedFile {
  path: string
  group: string
  content: string
  size: number
}

export interface GenerationPreview {
  businessModule: string
  artifactId: string
  files: GeneratedFile[]
}
