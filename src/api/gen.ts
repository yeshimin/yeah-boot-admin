import type { PageResponse } from '@/types/api'
import type {
  GenerationPreview,
  GenerationRequest,
  TableGenerationItem,
  TableMeta,
} from '@/types/gen'
import { downloadByPost } from '@/utils/download'
import { request } from '@/utils/request'

export function queryGenTables(params: Record<string, unknown>) {
  return request<PageResponse<TableMeta>>({
    url: '/admin/gen/tables',
    method: 'get',
    params,
  })
}

export function getGenTableConfig(tableName: string) {
  return request<TableGenerationItem>({
    url: '/admin/gen/tables/config',
    method: 'get',
    params: { tableName },
  })
}

export function previewGeneration(data: GenerationRequest) {
  return request<GenerationPreview>({
    url: '/admin/gen/preview',
    method: 'post',
    data,
  })
}

export function downloadGeneration(data: GenerationRequest) {
  return downloadByPost('/admin/gen/download', data, `${data.businessModule}-codegen.zip`)
}
