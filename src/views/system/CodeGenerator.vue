<template>
  <div class="codegen-page">
    <div class="table-panel">
      <div class="panel-header">
        <h3>数据表</h3>
        <span class="panel-tip">仅读取 information_schema</span>
      </div>
      <div class="table-search">
        <el-input
          v-model="keyword"
          placeholder="搜索表名或注释"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-button @click="handleSearch">搜索</el-button>
      </div>
      <el-table
        v-loading="tableLoading"
        :data="tables"
        highlight-current-row
        height="calc(100vh - 330px)"
        @current-change="handleTableSelect"
      >
        <el-table-column prop="tableName" label="表名" min-width="180" show-overflow-tooltip />
        <el-table-column prop="tableComment" label="注释" min-width="160" show-overflow-tooltip />
      </el-table>
      <el-pagination
        v-model:current-page="tablePage.current"
        v-model:page-size="tablePage.size"
        :total="tablePage.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        small
        class="table-pagination"
        @size-change="handleTableSizeChange"
        @current-change="handleTableCurrentChange"
      />
    </div>

    <div class="config-panel">
      <template v-if="config">
        <div class="panel-header">
          <h3>生成配置</h3>
          <span class="panel-tip">{{ config.tableName }}</span>
        </div>

        <el-form :model="config" label-width="100px" class="config-form">
          <div class="form-grid">
            <el-form-item label="数据模块">
              <el-input v-model="dataModule" placeholder="例如 data" />
            </el-form-item>
            <el-form-item label="业务模块">
              <el-input v-model="businessModule" placeholder="例如 member" />
            </el-form-item>
            <el-form-item label="基础包">
              <el-input v-model="basePackage" />
            </el-form-item>
            <el-form-item label="实体名">
              <el-input v-model="config.entityName" />
            </el-form-item>
            <el-form-item label="前端域">
              <el-input v-model="config.domainName" />
            </el-form-item>
            <el-form-item label="页面标题">
              <el-input v-model="config.pageTitle" />
            </el-form-item>
            <el-form-item label="路由路径">
              <el-input v-model="config.routePath" />
            </el-form-item>
            <el-form-item label="菜单图标">
              <el-input v-model="config.icon" />
            </el-form-item>
            <el-form-item label="生成前端">
              <el-switch v-model="generateFrontend" />
            </el-form-item>
            <el-form-item label="菜单父级">
              <el-tree-select
                v-model="menuParentId"
                :data="menuParentTree"
                :props="treeSelectProps"
                value-key="id"
                check-strictly
                default-expand-all
                filterable
                clearable
                placeholder="不选则置顶级"
                style="width: 100%"
                @change="handleMenuParentChange"
              />
            </el-form-item>
            <el-form-item label="菜单排序">
              <el-input-number v-model="menuSort" :min="1" :controls="false" style="width: 100%" />
            </el-form-item>
            <el-form-item label="接口分组">
              <el-tree-select
                v-model="apiGroupId"
                :data="apiGroupTree"
                :props="treeSelectProps"
                value-key="id"
                check-strictly
                default-expand-all
                filterable
                clearable
                placeholder="不选则自动创建 <业务模块>接口（顶级）"
                style="width: 100%"
                @change="handleApiGroupChange"
              />
            </el-form-item>
            <el-form-item label="授权角色">
              <el-select
                v-model="roleCodes"
                multiple
                filterable
                allow-create
                clearable
                collapse-tags
                collapse-tags-tooltip
                placeholder="默认 admin"
                style="width: 100%"
              >
                <el-option
                  v-for="item in roleOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
        </el-form>

        <div class="fqn-preview">
          <div class="fqn-title">生成类名</div>
          <div v-for="item in fqnPreview" :key="item.label" class="fqn-row">
            <span class="fqn-label">{{ item.label }}</span>
            <code class="fqn-value">{{ item.value }}</code>
          </div>
        </div>

        <div class="field-header">
          <h3>字段配置</h3>
          <span class="panel-tip">控制控件、列表、查询和唯一校验</span>
        </div>

        <el-table :data="config.fields" border size="small" height="calc(100vh - 590px)">
          <el-table-column prop="columnName" label="字段" width="140" show-overflow-tooltip />
          <el-table-column label="名称" min-width="130">
            <template #default="{ row }">
              <el-input v-model="row.label" size="small" />
            </template>
          </el-table-column>
          <el-table-column prop="javaType" label="Java 类型" width="110" />
          <el-table-column label="控件" width="150">
            <template #default="{ row }">
              <el-select v-model="row.component" size="small">
                <el-option
                  v-for="item in componentOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="必填" width="70" align="center">
            <template #default="{ row }">
              <el-switch v-model="row.required" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="列表" width="70" align="center">
            <template #default="{ row }">
              <el-switch v-model="row.listVisible" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="查询" width="70" align="center">
            <template #default="{ row }">
              <el-switch v-model="row.queryVisible" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="查询方式" width="130">
            <template #default="{ row }">
              <el-select v-model="row.queryType" size="small" :disabled="!row.queryVisible">
                <el-option label="等于" value="EQ" />
                <el-option label="模糊" value="LIKE" />
                <el-option label="右模糊" value="LIKE_RIGHT" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="唯一" width="70" align="center">
            <template #default="{ row }">
              <el-switch v-model="row.unique" size="small" />
            </template>
          </el-table-column>
        </el-table>

        <div class="actions">
          <el-button v-if="canPreview" :loading="previewLoading" @click="handlePreview">预览</el-button>
          <el-button
            v-if="canDownload"
            type="primary"
            :loading="downloadLoading"
            @click="handleDownload"
          >
            下载 ZIP
          </el-button>
        </div>
      </template>
      <el-empty v-else description="请选择左侧数据表" />
    </div>

    <el-dialog v-model="previewVisible" title="生成预览" width="90%" top="4vh">
      <div v-if="preview" class="preview-layout">
        <div class="file-panel">
          <div v-for="[group, files] in groupedFiles" :key="group" class="file-group">
            <div class="group-title">{{ groupLabel(group) }}</div>
            <div
              v-for="file in files"
              :key="file.path"
              class="file-item"
              :class="{ active: activeFile?.path === file.path }"
              :title="file.path"
              @click="handleFileSelect(file)"
            >
              {{ fileName(file.path) }}
            </div>
          </div>
        </div>
        <div class="code-panel">
          <div class="code-header">
            <span class="code-path">{{ activeFile?.path || '请选择文件' }}</span>
            <div class="code-theme">
              <el-radio-group v-model="codeTheme" size="small">
                <el-radio-button value="light">明亮</el-radio-button>
                <el-radio-button value="dark">黑暗</el-radio-button>
              </el-radio-group>
            </div>
          </div>
          <div class="code-body" :class="codeTheme">
            <div class="code-inner">
              <div class="line-numbers" aria-hidden="true">
                <div v-for="line in lineCount" :key="line">{{ line }}</div>
              </div>
              <pre class="code-content">{{ activeFile?.content || '' }}</pre>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import {
  downloadGeneration,
  getGenTableConfig,
  previewGeneration,
  queryGenTables,
} from '@/api/gen'
import { getResourceGroupTree, getViewResourceTree, queryRoles } from '@/api/upms'
import type {
  GeneratedFile,
  GenerationPreview,
  GenerationRequest,
  TableGenerationItem,
  TableMeta,
} from '@/types/gen'
import type { ResourceTreeNode, SysResGroupTreeNode } from '@/types/upms'

const componentOptions = [
  { label: '输入框', value: 'input' },
  { label: '文本域', value: 'textarea' },
  { label: '数字框', value: 'input-number' },
  { label: '下拉框', value: 'select' },
  { label: '开关', value: 'switch' },
  { label: '日期', value: 'date-picker' },
  { label: '日期时间', value: 'datetime-picker' },
  { label: '时间', value: 'time-picker' },
]

const authStore = useAuthStore()
const canPreview = computed(() => authStore.hasPermission('view:admin:gen:preview'))
const canDownload = computed(() => authStore.hasPermission('view:admin:gen:download'))

const keyword = ref('')
const tableLoading = ref(false)
const tables = ref<TableMeta[]>([])
const tablePage = reactive({ current: 1, size: 20, total: 0 })

const config = ref<TableGenerationItem | null>(null)
const dataModule = ref('data')
const businessModule = ref('')
const basePackage = ref('com.yeshimin.yeahboot')
const generateFrontend = ref(true)
const menuParentId = ref<number>()
const menuParentName = ref('')
const menuParentPath = ref('')
const menuSort = ref(100)
const apiGroupId = ref<number>()
const apiGroupName = ref('')
const roleCodes = ref<string[]>(['admin'])

const treeSelectProps = {
  value: 'id',
  label: 'name',
  children: 'children',
}

interface TreeOption {
  id: number
  name: string
  children: TreeOption[]
}

const viewResourceTree = ref<ResourceTreeNode[]>([])
const menuParentTree = ref<TreeOption[]>([])
const groupTree = ref<SysResGroupTreeNode[]>([])
const apiGroupTree = ref<TreeOption[]>([])
const roleOptions = ref<{ label: string; value: string }[]>([])

/**
 * 视图资源树转下拉树，排除按钮节点
 */
function toMenuParentTree(nodes: ResourceTreeNode[]): TreeOption[] {
  const result: TreeOption[] = []
  for (const node of nodes) {
    if (node.type === 3) {
      continue
    }
    result.push({
      id: node.id,
      name: node.name,
      children: toMenuParentTree(node.children ?? []),
    })
  }
  return result
}

function toApiGroupTree(nodes: SysResGroupTreeNode[]): TreeOption[] {
  return nodes.map((node) => ({
    id: node.id,
    name: node.name,
    children: toApiGroupTree(node.children ?? []),
  }))
}

function findViewResourceNode(nodes: ResourceTreeNode[], id: number): ResourceTreeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node
    }
    const found = findViewResourceNode(node.children ?? [], id)
    if (found) {
      return found
    }
  }
  return undefined
}

function findGroupNode(nodes: SysResGroupTreeNode[], id: number): SysResGroupTreeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node
    }
    const found = findGroupNode(node.children ?? [], id)
    if (found) {
      return found
    }
  }
  return undefined
}

function handleMenuParentChange(value: unknown) {
  if (typeof value !== 'number') {
    menuParentName.value = ''
    menuParentPath.value = ''
    return
  }
  const node = findViewResourceNode(viewResourceTree.value, value)
  menuParentName.value = node?.name ?? ''
  menuParentPath.value = node?.path ?? ''
}

function handleApiGroupChange(value: unknown) {
  apiGroupName.value = typeof value === 'number'
    ? findGroupNode(groupTree.value, value)?.name ?? ''
    : ''
}

const entityBaseName = computed(() => (config.value?.entityName || '').replace(/Entity$/, ''))
const dataPrefix = computed(() =>
  [basePackage.value.trim(), dataModule.value.trim()].filter(Boolean).join('.'),
)
const businessPrefix = computed(() =>
  [basePackage.value.trim(), businessModule.value.trim()].filter(Boolean).join('.'),
)
const fqnPreview = computed(() => {
  if (!config.value) {
    return []
  }
  const entityClass = config.value.entityName.trim()
  const base = entityBaseName.value
  const data = dataPrefix.value
  const business = businessPrefix.value
  return [
    { label: 'Entity', value: `${data}.domain.entity.${entityClass}` },
    { label: 'Mapper', value: `${data}.mapper.${base}Mapper` },
    { label: 'Repo', value: `${data}.repository.${base}Repo` },
    { label: 'Service', value: `${business}.service.${base}Service` },
    { label: 'Controller', value: `${business}.controller.${base}Controller` },
    { label: 'DTO', value: `${business}.domain.dto.${base}CreateDto / ${base}UpdateDto` },
  ]
})

const previewLoading = ref(false)
const downloadLoading = ref(false)
const previewVisible = ref(false)
const preview = ref<GenerationPreview | null>(null)
const activeFile = ref<GeneratedFile | null>(null)

type CodeTheme = 'light' | 'dark'

const CODE_THEME_STORAGE_KEY = 'yeah-boot-codegen-code-theme'

function resolveInitialCodeTheme(): CodeTheme {
  return localStorage.getItem(CODE_THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'
}

const codeTheme = ref<CodeTheme>(resolveInitialCodeTheme())

const lineCount = computed(() => {
  const content = activeFile.value?.content ?? ''
  return content ? content.split('\n').length : 0
})

watch(codeTheme, (value) => {
  localStorage.setItem(CODE_THEME_STORAGE_KEY, value)
})

const GROUP_ORDER = [
  'pom',
  'entity',
  'mapper',
  'repository',
  'service',
  'dto',
  'controller',
  'api',
  'types',
  'view',
  'sql',
  'doc',
  'other',
] as const

const GROUP_LABELS: Record<string, string> = {
  pom: '后端 · 构建 pom',
  entity: '后端 · 实体 Entity',
  mapper: '后端 · Mapper',
  repository: '后端 · Repo',
  service: '后端 · Service',
  dto: '后端 · DTO',
  controller: '后端 · Controller',
  api: '前端 · API',
  types: '前端 · 类型 Types',
  view: '前端 · 页面 View',
  sql: 'SQL 脚本',
  doc: '文档',
  other: '其他',
}

const GROUP_RULES: Array<[RegExp, string]> = [
  [/\/pom\.xml$/, 'pom'],
  [/\/entity\/[^/]+Entity\.java$/, 'entity'],
  [/\/mapper\/[^/]+Mapper\.(java|xml)$/, 'mapper'],
  [/\/repository\/[^/]+Repo\.java$/, 'repository'],
  [/\/service\/[^/]+Service\.java$/, 'service'],
  [/\/domain\/dto\/[^/]+Dto\.java$/, 'dto'],
  [/\/controller\/[^/]+Controller\.java$/, 'controller'],
  [/\/api\/[^/]+\.ts$/, 'api'],
  [/\/types\/[^/]+\.ts$/, 'types'],
  [/\/views\/[^/]+\/[^/]+\.vue$/, 'view'],
  [/\/sql\/[^/]+\.sql$/, 'sql'],
  [/INTEGRATION\.md$/, 'doc'],
]

/**
 * 兼容旧后端响应：缺少 group 时按文件路径推断分组
 */
function resolveGroup(file: GeneratedFile) {
  if (file.group && GROUP_LABELS[file.group]) {
    return file.group
  }
  const matched = GROUP_RULES.find(([pattern]) => pattern.test(file.path))
  return matched ? matched[1] : 'other'
}

const groupedFiles = computed(() => {
  const map = new Map<string, GeneratedFile[]>()
  for (const file of preview.value?.files ?? []) {
    const group = resolveGroup(file)
    const list = map.get(group) ?? []
    list.push(file)
    map.set(group, list)
  }
  return GROUP_ORDER.filter((group) => map.has(group)).map(
    (group) => [group, map.get(group) ?? []] as const,
  )
})

function groupLabel(group: string) {
  return GROUP_LABELS[group] ?? group
}

function fileName(path: string) {
  return path.split('/').pop() ?? path
}

async function loadTables() {
  tableLoading.value = true
  try {
    const response = await queryGenTables({
      keyword: keyword.value || undefined,
      current: tablePage.current,
      size: tablePage.size,
    })
    tables.value = response.data.records
    tablePage.total = response.data.total
  } finally {
    tableLoading.value = false
  }
}

/**
 * 加载菜单父级、接口分组、授权角色选项；权限不足时静默降级为手输
 */
function loadOptions() {
  void getViewResourceTree(undefined, { suppressErrorMessage: true })
    .then((response) => {
      viewResourceTree.value = response.data
      menuParentTree.value = toMenuParentTree(response.data)
    })
    .catch(() => undefined)

  void getResourceGroupTree({ suppressErrorMessage: true })
    .then((response) => {
      groupTree.value = response.data
      apiGroupTree.value = toApiGroupTree(response.data)
    })
    .catch(() => undefined)

  void queryRoles({ current: 1, size: 100 }, { suppressErrorMessage: true })
    .then((response) => {
      const options: { label: string; value: string }[] = []
      for (const role of response.data.records) {
        if (role.code) {
          options.push({ label: `${role.name}（${role.code}）`, value: role.code })
        }
      }
      roleOptions.value = options
    })
    .catch(() => undefined)
}

function handleSearch() {
  tablePage.current = 1
  void loadTables()
}

function handleTableSizeChange() {
  tablePage.current = 1
  void loadTables()
}

function handleTableCurrentChange() {
  void loadTables()
}

async function handleTableSelect(row: TableMeta | null) {
  if (!row) {
    return
  }
  const response = await getGenTableConfig(row.tableName)
  config.value = response.data
  businessModule.value = response.data.businessModule || toBusinessModule(row.tableName)
}

function toBusinessModule(tableName: string) {
  return tableName.split('_')[0]?.toLowerCase() || ''
}

const buildRequest = computed<GenerationRequest | null>(() => {
  if (!config.value) {
    return null
  }
  return {
    dataModule: dataModule.value.trim(),
    businessModule: businessModule.value.trim(),
    basePackage: basePackage.value.trim(),
    generateFrontend: generateFrontend.value,
    menuParentName: menuParentName.value.trim() || undefined,
    menuParentPath: menuParentPath.value.trim() || undefined,
    menuSort: menuSort.value,
    apiGroupName: apiGroupName.value.trim() || undefined,
    roleCodes: roleCodes.value.length ? roleCodes.value : undefined,
    tables: [config.value],
  }
})

async function handlePreview() {
  const request = buildRequest.value
  if (!request) {
    return
  }
  previewLoading.value = true
  try {
    const response = await previewGeneration(request)
    preview.value = response.data
    activeFile.value = response.data.files[0] || null
    previewVisible.value = true
  } finally {
    previewLoading.value = false
  }
}

async function handleDownload() {
  const request = buildRequest.value
  if (!request) {
    return
  }
  downloadLoading.value = true
  try {
    const result = await downloadGeneration(request)
    saveDownload(result.blob, result.fileName)
    ElMessage.success('代码包已开始下载')
  } finally {
    downloadLoading.value = false
  }
}

function handleFileSelect(file: GeneratedFile) {
  activeFile.value = file
}

function saveDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

onMounted(() => {
  void loadTables()
  loadOptions()
})
</script>

<style scoped>
.codegen-page {
  display: flex;
  gap: 16px;
  padding: 16px;
  height: calc(100vh - 130px);
}

.table-panel {
  flex: 0 0 380px;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #ffffff;
}

.config-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #ffffff;
}

.panel-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-header h3,
.field-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.panel-tip {
  color: #909399;
  font-size: 12px;
}

.table-search {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.table-pagination {
  margin-top: 12px;
  justify-content: flex-end;
}

.config-form {
  flex: 0 0 auto;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 16px;
}

.fqn-preview {
  margin: 4px 0 14px;
  padding: 10px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fafafa;
}

.fqn-title {
  margin-bottom: 6px;
  color: #606266;
  font-size: 12px;
  font-weight: 600;
}

.fqn-row {
  display: flex;
  gap: 10px;
  font-size: 12px;
  line-height: 1.9;
}

.fqn-label {
  flex: 0 0 76px;
  color: #909399;
}

.fqn-value {
  flex: 1;
  min-width: 0;
  color: #303133;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  word-break: break-all;
}

.field-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin: 4px 0 10px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.preview-layout {
  display: flex;
  gap: 12px;
  height: 68vh;
}

.file-panel {
  flex: 0 0 360px;
  overflow: auto;
  border-right: 1px solid #e5e7eb;
}

.file-group + .file-group {
  margin-top: 4px;
}

.group-title {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 8px 8px 4px;
  background: #ffffff;
  color: #909399;
  font-size: 11px;
  font-weight: 600;
}

.file-item {
  padding: 6px 8px 6px 16px;
  border-radius: 4px;
  color: #606266;
  font-size: 12px;
  line-height: 1.5;
  word-break: break-all;
  cursor: pointer;
}

.file-item:hover,
.file-item.active {
  background: #ecf5ff;
  color: #409eff;
}

.code-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 0 8px;
}

.code-path {
  flex: 1;
  min-width: 0;
  color: #606266;
  font-size: 12px;
  word-break: break-all;
}

.code-theme {
  flex: none;
}

.code-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border-radius: 6px;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
}

.code-body.dark {
  background: #0f172a;
  color: #e2e8f0;
}

.code-body.light {
  background: #f6f8fa;
  color: #24292f;
}

.code-inner {
  display: flex;
  min-width: max-content;
}

.line-numbers {
  position: sticky;
  left: 0;
  z-index: 1;
  flex: none;
  padding: 12px 10px;
  border-right: 1px solid transparent;
  text-align: right;
  user-select: none;
  font-size: 12px;
  line-height: 1.6;
  opacity: 0.65;
}

.code-body.dark .line-numbers {
  background: #0f172a;
  border-right-color: #1f2937;
}

.code-body.light .line-numbers {
  background: #f6f8fa;
  border-right-color: #d0d7de;
}

.code-content {
  margin: 0;
  padding: 12px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre;
}
</style>
